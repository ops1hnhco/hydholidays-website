// Shared request checks for the Vercel functions (api/enquiry.js, api/agent.js). The leading underscore keeps
// Vercel from publishing this file as an endpoint.
//
// Origin: browsers send it with every cross-site POST, so a request without one comes from a script, not our pages.
// Rate limits: counted in Upstash Redis when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set, so every
// server instance shares one count. Without them (or if Upstash is down) each warm instance counts on its own.
const env = (k, d) => (process.env[k] ?? d);
const DEFAULT_ORIGINS = ['https://www.hydholidays.com', 'https://hydholidays.com'];

const origins = () => {
  const list = env('ALLOWED_ORIGINS', '').split(',').map(s => s.trim()).filter(Boolean);
  return list.length ? list : DEFAULT_ORIGINS;
};
const allowedOrigin = origin => !!origin && origins().includes(origin);

/** Sets CORS headers for our own pages and answers the preflight. Returns true when the request is fully handled. */
function cors(req, res) {
  const origin = req.headers.origin || '';
  if (allowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') { res.status(204).end(); return true; }
  if (req.method !== 'POST') { res.status(405).json({ ok: false, error: 'Method not allowed' }); return true; }
  if (!allowedOrigin(origin)) { res.status(403).json({ ok: false, error: 'Origin not allowed' }); return true; }
  return false;
}

const clientIp = req => (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.headers['x-real-ip'] || 'unknown';

const mem = new Map();
/** Counts one request against key; true when more than max fall in the current window of windowSec seconds. */
async function overLimit(key, max, windowSec) {
  const url = env('UPSTASH_REDIS_REST_URL'), token = env('UPSTASH_REDIS_REST_TOKEN');
  if (url && token) {
    try {
      const r = await fetch(url.replace(/\/$/, '') + '/pipeline', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify([['INCR', key], ['EXPIRE', key, String(windowSec), 'NX']]),
        signal: AbortSignal.timeout(1500),
      });
      const n = Number((await r.json())?.[0]?.result);
      if (r.ok && Number.isFinite(n)) return n > max;
      console.error('rate limit store: unexpected reply', r.status);
    } catch (e) { console.error('rate limit store unavailable:', e.message); }
  }
  const now = Date.now(), e = mem.get(key);
  if (!e || now - e.t > windowSec * 1000) { mem.set(key, { t: now, n: 1 }); return max < 1; }
  e.n++;
  return e.n > max;
}

module.exports = { cors, allowedOrigin, clientIp, overLimit };
