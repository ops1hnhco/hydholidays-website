// Vercel serverless function: POST /api/desk
// Backend of the Live Desk app (desk/): sign-in, visitor list, chat replies and alert settings.
// Same-site only: the app is served from the same Vercel domain and signs in with an HttpOnly cookie.
const crypto = require('crypto');
const L = require('./_live');

const COOKIE = 'hh_desk';
const SHOW = 60; // visitors on the list

const readCookie = req => {
  const m = String(req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(`${COOKIE}=`));
  return m ? m.slice(COOKIE.length + 1) : '';
};
const setCookie = (req, res, value, age) => {
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host || '');
  res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Strict${local ? '' : '; Secure'}`);
};
const hash = (s, n) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, n);
const deviceKey = endpoint => hash(endpoint, 24);

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  let host = '';
  try { host = new URL(req.headers.origin).host; } catch { /* no origin */ }
  if (!host || host !== req.headers.host) return res.status(403).json({ ok: false, error: 'Origin not allowed' });
  if (!L.configured()) {
    return res.status(503).json({ ok: false, error: 'Not set up yet: add the Redis database and DESK_PASSWORD in Vercel, then redeploy.' });
  }
  const b = L.readBody(req);
  try {
    if (b.do === 'login') return await login(req, res, b);
    if (!L.validSession(readCookie(req))) return res.status(401).json({ ok: false, error: 'Please sign in' });
    if (!Object.hasOwn(ACTIONS, String(b.do))) return res.status(400).json({ ok: false, error: 'Bad request' });
    return res.status(200).json({ ok: true, ...await ACTIONS[b.do](b, req, res) });
  } catch (e) {
    console.error('Live desk:', e.message);
    return res.status(502).json({ ok: false, error: 'Could not reach the database' });
  }
};

async function login(req, res, b) {
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!(await L.within(`login:${hash(ip, 16)}`, 8, 900)) || !(await L.within('login', 100, 3600))) {
    return res.status(429).json({ ok: false, error: 'Too many attempts. Try again in 15 minutes.' });
  }
  if (!L.same(b.password || '', L.env('DESK_PASSWORD'))) return res.status(401).json({ ok: false, error: 'Wrong password' });
  setCookie(req, res, L.newSession(), L.SESSION_DAYS * 86400);
  return res.status(200).json({ ok: true });
}

const bad = error => ({ ok: false, error });

const ACTIONS = {
  async list() {
    const now = Date.now();
    const [flat, unreadFlat] = await L.db(['ZRANGE', 'seen', 0, SHOW - 1, 'REV', 'WITHSCORES'], ['HGETALL', 'unread']);
    const seen = L.pairs(flat), unread = L.pairs(unreadFlat);
    // Unread chats stay on the list however many newer visitors have come since.
    const missing = Object.keys(unread).filter(id => !(id in seen));
    const ids = [...Object.keys(seen), ...missing];
    if (!ids.length) return { now, visitors: [] };
    const [infos, lasts, ...scores] = await L.db(['HMGET', 'v', ...ids], ['HMGET', 'last', ...ids],
      ...missing.map(id => ['ZSCORE', 'seen', id]));
    missing.forEach((id, i) => { seen[id] = scores[i]; });
    const visitors = ids.map((id, i) => {
      const v = L.parse(infos[i]) || {}, at = Number(seen[id]) || 0;
      return {
        id, seen: at, online: now - at < L.ONLINE_MS, visit: v.visit, visits: v.visits || 1, place: v.place, device: v.device,
        source: v.source, page: v.page, title: v.title, name: v.name, phone: v.phone,
        last: L.parse(lasts[i]), unread: Number(unread[id]) || 0,
      };
    });
    return { now, visitors };
  },

  // With read set, the chat is open on screen, so its messages count as read.
  async chat(b) {
    if (!L.ID.test(b.id || '')) return bad('Bad request');
    const after = Math.max(0, Math.min(1000, Number(b.after) || 0)) | 0;
    const [list, raw, seen, unread] = await L.db(['LRANGE', `m:${b.id}`, after, -1], ['HGET', 'v', b.id],
      ['ZSCORE', 'seen', b.id], ['HGET', 'unread', b.id]);
    if (b.read && Number(unread)) await L.db(['HDEL', 'unread', b.id]);
    const now = Date.now(), at = Number(seen) || 0;
    return {
      now, messages: L.readMessages(list, after),
      visitor: { ...L.parse(raw), id: b.id, seen: at, online: now - at < L.ONLINE_MS },
    };
  },

  async send(b) {
    const text = L.block(b.text, 2000);
    if (!L.ID.test(b.id || '') || !text || !/^[a-z0-9]{8,24}$/.test(b.mid || '')) return bad('Type a message first');
    const r = await L.addMessage(b.id, 's', text, b.mid);
    return r.full ? bad('This chat is full. Continue by phone or WhatsApp.') : {};
  },

  async forget(b) {
    if (!L.ID.test(b.id || '')) return bad('Bad request');
    await L.forget([b.id]);
    return {};
  },

  async key() { return { key: (await L.vapid()).publicKey }; },

  async subscribe(b) {
    const s = b.sub || {};
    if (!/^https:\/\//.test(s.endpoint || '') || !s.keys || !s.keys.p256dh || !s.keys.auth) return bad('This browser did not give an alert address');
    await L.db(['HSET', 'subs', deviceKey(s.endpoint), JSON.stringify({
      sub: { endpoint: String(s.endpoint).slice(0, 1000), keys: { p256dh: String(s.keys.p256dh), auth: String(s.keys.auth) } },
      arrivals: b.arrivals !== false, tag: L.deviceTag(), t: Date.now(),
    })]);
    return {};
  },

  async unsubscribe(b) {
    if (b.endpoint) await L.db(['HDEL', 'subs', deviceKey(b.endpoint)]);
    return {};
  },

  async test(b) {
    const sent = await L.alertDevices('test', {
      kind: 'test', tag: 'test', title: 'Alerts are working',
      body: 'You will be alerted here when a visitor arrives or sends a message.',
    }, deviceKey(b.endpoint || ''));
    return sent ? {} : bad('The alert could not be sent. Turn alerts off and on again.');
  },

  async logout(b, req, res) {
    if (b.endpoint) await L.db(['HDEL', 'subs', deviceKey(b.endpoint)]);
    setCookie(req, res, '', 0);
    return {};
  },
};
