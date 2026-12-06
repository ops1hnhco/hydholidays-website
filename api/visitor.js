// Vercel serverless function: POST /api/visitor
// Called by live-chat.js on every page of the website. Records the visit, alerts our phones (the Live Desk
// app in desk/) when somebody new arrives, and carries the visitor's side of the live chat.
// The body is JSON sent as text/plain, so browsers don't make an extra preflight request on every poll.
const L = require('./_live');

const NEW_VISIT_MS = 30 * 60e3; // away this long = a new visit, with a new alert
const BOT = new RegExp('(?<!cu)bot\\b|crawl|spider|slurp|mediapartners|google-inspectiontool|googleother|lighthouse|pagespeed|' +
  'headless|phantomjs|puppeteer|playwright|selenium|facebookexternalhit|meta-external|whatsapp/|preview|yandex\\.com|baidu|ahrefs|' +
  'semrush|perplexity|bytespider|curl/|wget|python|axios|node-fetch|go-http|java/|uptime|pingdom|monitor', 'i');

const hits = new Map(); // best-effort limit per warm instance
function tooMany(ip) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const h = hits.get(ip);
  if (!h || now - h.t > 60e3) { hits.set(ip, { t: now, n: 1 }); return false; }
  return ++h.n > 120; // per minute; mobile networks share an address between many visitors
}

// Browsers always send Origin on these requests, so a missing one is refused too.
function allowedOrigin(origin) {
  const list = L.env('ALLOWED_ORIGINS', '').split(',').map(s => s.trim()).filter(Boolean);
  return list.length === 0 || list.includes(origin);
}

const first = (ua, list) => (list.find(([re]) => re.test(ua)) || [, ''])[1];
function device(ua) {
  const os = first(ua, [[/iphone/i, 'iPhone'], [/ipad/i, 'iPad'], [/android.*mobile/i, 'Android phone'], [/android/i, 'Android tablet'],
    [/windows/i, 'Windows'], [/mac os/i, 'Mac'], [/linux|cros/i, 'Linux']]);
  const browser = first(ua, [[/instagram/i, 'Instagram'], [/fban|fbav/i, 'Facebook'], [/edg/i, 'Edge'], [/samsungbrowser/i, 'Samsung Internet'],
    [/opr\//i, 'Opera'], [/firefox|fxios/i, 'Firefox'], [/chrome|crios/i, 'Chrome'], [/safari/i, 'Safari']]);
  return [os, browser].filter(Boolean).join(', ');
}

/** "Hyderabad", or "Dubai, United Arab Emirates" outside India. From Vercel's location headers. */
function place(h) {
  let city = h['x-vercel-ip-city'] || '';
  try { city = decodeURIComponent(city); } catch { /* as sent */ }
  const code = L.line(h['x-vercel-ip-country'], 2);
  let country = code;
  try { if (code) country = new Intl.DisplayNames(['en'], { type: 'region' }).of(code); } catch { /* keep the code */ }
  return [L.line(city, 60), code === 'IN' ? '' : country].filter(Boolean).join(', ') || country;
}

module.exports = async (req, res) => {
  const origin = req.headers.origin || '';
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store');
  if (origin && allowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  if (!allowedOrigin(origin)) return res.status(403).json({ ok: false, error: 'Origin not allowed' });
  if (!L.configured()) return res.status(503).json({ ok: false, off: true, error: 'Live chat is not set up yet' });

  const ua = String(req.headers['user-agent'] || '');
  if (!ua || BOT.test(ua)) return res.status(200).json({ ok: false, off: true });

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (tooMany(ip)) return res.status(429).json({ ok: false, error: 'Too many requests, please wait a minute' });

  const b = L.readBody(req);
  const id = String(b.id || '');
  const actions = { arrive, poll, send, contact };
  const run = Object.hasOwn(actions, String(b.do)) && actions[b.do];
  if (!L.ID.test(id) || !run) return res.status(400).json({ ok: false, error: 'Bad request' });
  try {
    const out = await run(id, b, req, ua);
    return res.status(200).json({ ok: true, ...out });
  } catch (e) {
    console.error('Live chat:', e.message);
    return res.status(502).json({ ok: false, error: 'Live chat is unavailable right now' });
  }
};

async function arrive(id, b, req, ua) {
  const now = Date.now();
  const page = L.line(b.page, 160), title = L.line(b.title, 120);
  const [seen, raw, messages] = await L.db(['ZSCORE', 'seen', id], ['HGET', 'v', id], ['LRANGE', `m:${id}`, 0, -1]);
  const before = L.parse(raw) || {};
  const fresh = !before.visit || !seen || now - Number(seen) > NEW_VISIT_MS;
  const trail = fresh ? [] : (before.trail || []);
  if (!trail.length || trail[trail.length - 1].p !== page) trail.push({ p: page, n: title, t: now });
  const v = {
    visit: fresh ? now : before.visit,
    visits: (before.visits || 0) + (fresh ? 1 : 0),
    place: place(req.headers) || before.place || '',
    device: device(ua),
    source: fresh ? L.line(b.source, 60) : before.source,
    page, title,
    trail: trail.slice(-15),
    name: before.name || '', phone: before.phone || '',
  };
  await L.db(['ZADD', 'seen', now, id], ['HSET', 'v', id, JSON.stringify(v)]);
  if (fresh) {
    if (Math.random() < 0.04) await L.cleanup().catch(e => console.error('Cleanup:', e.message));
    // At most 60 arrival alerts in 10 minutes, so a flood of fake visits can't flood our phones.
    if (await L.within('arrivals', 60, 600)) {
      const who = v.name || (v.visits > 1 ? 'Returning visitor' : 'New visitor');
      await L.alertDevices('arrival', {
        kind: 'arrival', id, tag: `a-${id}`,
        title: who + (v.place ? ` from ${v.place}` : ''),
        body: [title || page, [v.source, v.device].filter(Boolean).join(' · ')].filter(Boolean).join('\n'),
      });
    }
  }
  return { messages: L.readMessages(messages, 0), contact: !!v.phone };
}

async function poll(id, b) {
  const after = Math.max(0, Math.min(1000, Number(b.after) || 0)) | 0;
  const commands = [['LRANGE', `m:${id}`, after, -1]];
  if (b.beat) commands.push(['ZADD', 'seen', 'XX', Date.now(), id]);
  const [list] = await L.db(...commands);
  return { messages: L.readMessages(list, after) };
}

async function send(id, b) {
  const text = L.block(b.text, 1500);
  if (!text || !/^[a-z0-9]{8,24}$/.test(b.mid || '')) return { ok: false, error: 'Type a message first' };
  if (!(await L.within(`say:${id}`, 15, 60))) return { ok: false, error: 'Too many messages, please wait a minute' };
  const r = await L.addMessage(id, 'v', text, b.mid);
  if (r.full) return { ok: false, error: 'This chat has reached its limit. Please continue on WhatsApp.' };
  if (!r.duplicate && await L.within('messages', 150, 600)) {
    const v = L.parse((await L.db(['HGET', 'v', id]))[0]) || {};
    await L.alertDevices('message', {
      kind: 'message', id, tag: `m-${id}`,
      title: `Message from ${v.name || (v.place ? `visitor in ${v.place}` : 'a visitor')}`,
      body: text.slice(0, 300),
    });
  }
  return {};
}

async function contact(id, b) {
  const name = L.line(b.name, 60), phone = L.line(b.phone, 30);
  if (name.length < 2 || phone.replace(/\D/g, '').length < 10) {
    return { ok: false, error: 'Enter your name and a phone number with at least 10 digits.' };
  }
  if (!(await L.within(`contact:${id}`, 5, 3600))) return { ok: false, error: 'Please try again later.' };
  const [raw] = await L.db(['HGET', 'v', id]);
  await L.db(['HSET', 'v', id, JSON.stringify({ ...L.parse(raw), name, phone })], ['ZADD', 'seen', Date.now(), id]);
  if (await L.within('messages', 150, 600)) {
    await L.alertDevices('message', { kind: 'message', id, tag: `m-${id}`, title: `${name} left a phone number`, body: phone });
  }
  return {};
}
