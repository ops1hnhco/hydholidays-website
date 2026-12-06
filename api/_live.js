// Shared by api/visitor.js (the website's visitors) and api/desk.js (our private Live Desk app).
// Not an endpoint itself: Vercel ignores files in api/ whose name starts with "_".
//
// Data lives in an Upstash Redis database, reached over HTTPS:
//   seen        sorted set  visitor id -> time last seen
//   v           hash        visitor id -> JSON about the visitor and the current visit
//   last        hash        visitor id -> JSON of the last chat message
//   unread      hash        visitor id -> messages we haven't opened yet
//   m:<id>      list        chat messages, oldest first
//   subs        hash        devices that get push alerts
//   vapid       string      key pair that signs push alerts (created on first use)
// Everything about a visitor is removed KEEP_DAYS after their last visit or message.
const crypto = require('crypto');
const webpush = require('web-push');

const env = (k, d) => (process.env[k] ?? d);
const KEEP_DAYS = 30;
const DAY = 86400e3;
const ONLINE_MS = 80e3;       // a visitor seen this recently counts as on the site now
const MAX_MESSAGES = 400;     // per chat
const MAX_VISITORS = 5000;    // oldest are dropped beyond this
const ID = /^[a-f0-9]{32}$/;

// ---------- database ----------
const dbUrl = () => env('KV_REST_API_URL') || env('UPSTASH_REDIS_REST_URL') || '';
const dbToken = () => env('KV_REST_API_TOKEN') || env('UPSTASH_REDIS_REST_TOKEN') || '';
const configured = () => !!(dbUrl() && dbToken() && env('DESK_PASSWORD'));

/** Runs the commands in order and returns their results. */
async function db(...commands) {
  const r = await fetch(`${dbUrl().replace(/\/$/, '')}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${dbToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands.map(c => c.map(String))),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`Database answered ${r.status}`);
  return (await r.json()).map(x => {
    if (x.error) throw new Error(`Database: ${x.error}`);
    return x.result;
  });
}
const parse = s => { try { return JSON.parse(s); } catch { return null; } };
/** Redis hashes come back as [field, value, field, value…]. */
const pairs = flat => {
  const o = {};
  for (let i = 0; i < (flat || []).length; i += 2) o[flat[i]] = flat[i + 1];
  return o;
};

// ---------- text ----------
const line = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim().slice(0, n);
const block = (s, n) => String(s ?? '').replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, n);

function readBody(req) {
  let b = req.body;
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') b = parse(b);
  return b && typeof b === 'object' ? b : {};
}

// ---------- chat ----------
/** Adds a message to a visitor's chat. `from` is 'v' (visitor) or 's' (us). */
async function addMessage(id, from, text, clientId) {
  const key = `m:${id}`;
  const [list] = await db(['LRANGE', key, 0, -1]);
  // A retry after a dropped connection carries the same id, so it isn't added twice.
  if (list.some(s => parse(s)?.i === clientId)) return { duplicate: true };
  if (list.length >= MAX_MESSAGES) return { full: true };
  const now = Date.now();
  await db(
    ['RPUSH', key, JSON.stringify({ i: clientId, f: from, t: now, x: text })],
    ['EXPIRE', key, KEEP_DAYS * 86400],
    ['HSET', 'last', id, JSON.stringify({ f: from, t: now, x: text.slice(0, 140) })],
    from === 'v' ? ['HINCRBY', 'unread', id, 1] : ['HDEL', 'unread', id],
    ...(from === 'v' ? [['ZADD', 'seen', now, id]] : []),
  );
  return {};
}
const readMessages = (list, from) => list.map(parse).map((m, i) => m && { ...m, n: from + i }).filter(Boolean);

const forget = ids => db(
  ['ZREM', 'seen', ...ids], ['HDEL', 'v', ...ids], ['HDEL', 'last', ...ids], ['HDEL', 'unread', ...ids],
  ['DEL', ...ids.map(id => `m:${id}`)],
);
/** Forgets visitors not seen for KEEP_DAYS, and the oldest beyond MAX_VISITORS. */
async function cleanup() {
  const [old, extra] = await db(
    ['ZRANGE', 'seen', '-inf', Date.now() - KEEP_DAYS * DAY, 'BYSCORE', 'LIMIT', 0, 200],
    ['ZRANGE', 'seen', 0, -MAX_VISITORS - 1],
  );
  const ids = [...new Set([...old, ...extra.slice(0, 200)])];
  if (ids.length) await forget(ids);
}

// ---------- sign-in to the desk ----------
const secret = () => crypto.createHash('sha256').update(`live-desk:${env('DESK_PASSWORD', '')}`).digest();
const sign = s => crypto.createHmac('sha256', secret()).update(s).digest('base64url');
const same = (a, b) => {
  const h = s => crypto.createHash('sha256').update(String(s)).digest();
  return crypto.timingSafeEqual(h(a), h(b));
};
const SESSION_DAYS = 90;
const newSession = () => { const exp = String(Date.now() + SESSION_DAYS * DAY); return `${exp}.${sign(`session:${exp}`)}`; };
const validSession = s => {
  const [exp, sig] = String(s || '').split('.');
  return !!sig && Number(exp) > Date.now() && same(sig, sign(`session:${exp}`));
};
// Devices registered under an older password stop getting alerts when it is changed.
const deviceTag = () => sign('device').slice(0, 12);

// ---------- push alerts ----------
async function vapid() {
  let [saved] = await db(['GET', 'vapid']);
  if (!saved) {
    await db(['SET', 'vapid', JSON.stringify(webpush.generateVAPIDKeys()), 'NX']);
    [saved] = await db(['GET', 'vapid']);
  }
  return parse(saved);
}

/** Counts an event in a fixed time window, shared by all function instances; false once over the limit. */
async function within(name, limit, seconds) {
  const key = `rl:${name}:${Math.floor(Date.now() / 1000 / seconds)}`;
  const [n] = await db(['INCR', key], ['EXPIRE', key, seconds * 2]);
  return Number(n) <= limit;
}

/**
 * Sends an alert to every registered device and returns how many took it. kind: 'arrival' (a device can
 * turn these off), 'message' or 'test'. Never throws: a failed alert must not fail the visitor's request.
 */
async function alertDevices(kind, payload, only) {
  try {
    const [raw] = await db(['HGETALL', 'subs']);
    const tag = deviceTag();
    const list = Object.entries(pairs(raw)).map(([key, s]) => ({ key, ...parse(s) }))
      .filter(d => d.sub && d.tag === tag && (!only || d.key === only) && (kind !== 'arrival' || d.arrivals !== false));
    if (!list.length) return 0;
    const keys = await vapid();
    const gone = [];
    let sent = 0;
    await Promise.all(list.map(async d => {
      try {
        await webpush.sendNotification(d.sub, JSON.stringify(payload), {
          TTL: kind === 'arrival' ? 300 : 86400, // an arrival is old news after 5 minutes
          urgency: 'high',
          timeout: 8000,
          vapidDetails: {
            subject: `mailto:${env('MAIL_FROM', 'contact@hydholidays.com')}`,
            publicKey: keys.publicKey, privateKey: keys.privateKey,
          },
        });
        sent++;
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) gone.push(d.key); // the app was removed from that device
        else console.error('Push failed:', e.statusCode || '', e.body || e.message);
      }
    }));
    if (gone.length) await db(['HDEL', 'subs', ...gone]);
    return sent;
  } catch (e) {
    console.error('Alert failed:', e.message);
    return 0;
  }
}

module.exports = {
  env, db, parse, pairs, line, block, readBody, configured, ID, ONLINE_MS,
  addMessage, readMessages, cleanup, forget, same, newSession, validSession, SESSION_DAYS, deviceTag,
  vapid, within, alertDevices,
};
