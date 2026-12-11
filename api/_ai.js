// Multi-provider AI router for the travel assistant (api/agent.js). The leading underscore keeps Vercel from publishing
// this file as an endpoint. Order is strict and configured on the server only: free providers 1, 2, 3 by priority, then
// paid OpenAI as the last resort (off unless AI_PAID_FALLBACK_ENABLED=true and the budget allows). One provider at a
// time: the first usable answer is returned and nothing else is called.
//
// Provider state (cooldowns, used-up quotas, bad keys, circuit breaker) and the paid budget are kept in the Upstash
// Redis store when UPSTASH_REDIS_REST_URL / _TOKEN are set (shared by every server instance); otherwise in memory, per
// instance, which is fine for one instance but not a hard cap across many (see the report).
const crypto = require('crypto');

const env = (k, d) => (process.env[k] ?? d);
const num = (k, d) => { const n = Number(env(k, '')); return Number.isFinite(n) && n >= 0 && env(k, '') !== '' ? n : d; };
const on = (k, d) => /^(1|true|yes)$/i.test(env(k, d));

// ---------- approved providers: only these addresses are ever called ----------
const TYPES = {
  openrouter: { base: 'https://openrouter.ai/api/v1', retainsData: true, timeout: 20000,
    // only ":free" models cost nothing on OpenRouter; anything else would be billed
    freeModel: m => /:free$/.test(m) },
  gemini: { base: 'https://generativelanguage.googleapis.com/v1beta/openai', retainsData: true, timeout: 15000, freeModel: () => true },
  groq: { base: 'https://api.groq.com/openai/v1', retainsData: false, timeout: 15000, freeModel: () => true },
  openai: { base: 'https://api.openai.com/v1', retainsData: false, timeout: 25000, paid: true },
};

function loadProviders() {
  const list = [];
  for (let n = 1; n <= 3; n++) {
    const p = `AI_PROVIDER_${n}_`;
    const type = String(env(p + 'TYPE', '')).toLowerCase(), key = env(p + 'API_KEY', ''), model = env(p + 'MODEL', '');
    if (!on(p + 'ENABLED', 'false')) continue;
    const t = TYPES[type];
    const base = String(env(p + 'BASE_URL', '') || (t && t.base) || '').replace(/\/+$/, '');
    const problem = !t || t.paid ? 'unknown type' : !key ? 'no API key' : !model ? 'no model' : base !== t.base ? 'base URL not approved'
      : !t.freeModel(model) ? 'model is not a free model' : '';
    list.push({ id: `free${n}`, n, type, key, model, base, free: true, priority: num(p + 'PRIORITY', n), retainsData: t ? t.retainsData : true,
      timeout: num(p + 'TIMEOUT_MS', num('AI_PROVIDER_TIMEOUT_MS', t ? t.timeout : 15000)), maxOut: num(p + 'MAX_OUTPUT_TOKENS', num('AI_MAX_OUTPUT_TOKENS', 1200)),
      cooldown: num(p + 'COOLDOWN_SECONDS', num('AI_PROVIDER_COOLDOWN_SECONDS', 60)),
      // thinking models can spend the whole output allowance on hidden reasoning and return nothing; 'off' omits the setting
      effort: String(env(p + 'REASONING_EFFORT', 'low')).toLowerCase(),
      group: env(p + 'QUOTA_GROUP', '') || `${type}:${crypto.createHash('sha256').update(key).digest('hex').slice(0, 10)}`, problem });
  }
  list.sort((a, b) => a.priority - b.priority || a.n - b.n);
  if (on('OPENAI_ENABLED', 'true') && env('OPENAI_API_KEY', '') && env('OPENAI_MODEL', '')) {
    list.push({ id: 'openai', type: 'openai', key: env('OPENAI_API_KEY'), model: env('OPENAI_MODEL'), base: TYPES.openai.base, free: false, paid: true,
      priority: 99, retainsData: false, timeout: num('OPENAI_TIMEOUT_MS', TYPES.openai.timeout), maxOut: num('AI_MAX_OUTPUT_TOKENS', 1200),
      cooldown: num('AI_PROVIDER_COOLDOWN_SECONDS', 60), group: 'openai:paid', problem: '' });
  }
  return list;
}

// ---------- small shared store (Upstash REST if configured, else memory) ----------
const mem = new Map();
const memGet = k => { const e = mem.get(k); if (!e) return null; if (e.x && e.x < Date.now()) { mem.delete(k); return null } return e.v };
const memSet = (k, v, ttl) => mem.set(k, { v, x: ttl ? Date.now() + ttl * 1000 : 0 });
const redisUrl = () => env('UPSTASH_REDIS_REST_URL', '') || env('KV_REST_API_URL', ''), redisToken = () => env('UPSTASH_REDIS_REST_TOKEN', '') || env('KV_REST_API_TOKEN', '');
async function redis(cmds) {
  if (!redisUrl() || !redisToken()) return null;
  try {
    const r = await fetch(redisUrl().replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { Authorization: `Bearer ${redisToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(cmds), signal: AbortSignal.timeout(1500) });
    if (!r.ok) return null;
    return (await r.json()).map(x => x.result);
  } catch { return null; }
}
const store = {
  async get(k) { const r = await redis([['GET', k]]); if (r) { try { return JSON.parse(r[0]) } catch { return r[0] ?? null } } return memGet(k); },
  async set(k, v, ttl) { const s = JSON.stringify(v); const r = await redis([['SET', k, s, 'EX', String(Math.max(1, Math.ceil(ttl)))]]); if (!r) memSet(k, v, ttl); },
  async setNX(k, ttl) { const r = await redis([['SET', k, '1', 'NX', 'EX', String(Math.ceil(ttl))]]); if (r) return r[0] === 'OK'; if (memGet(k)) return false; memSet(k, 1, ttl); return true; },
  async del(k) { if (!await redis([['DEL', k]])) mem.delete(k); },
  async incr(k, by, ttl) {
    const r = await redis([['INCRBYFLOAT', k, String(by)], ['EXPIRE', k, String(ttl), 'NX']]);
    if (r) return Number(r[0]);
    const v = Number(memGet(k) || 0) + by; const e = mem.get(k); mem.set(k, { v, x: e && e.x ? e.x : Date.now() + ttl * 1000 }); return v;
  },
};

// ---------- logging (no keys, no conversation text) ----------
const log = (event, o) => console.log(JSON.stringify({ event, ...o }));
// alerts are logged once per state change, never on every request
const alert = (kind, o) => log('ai_alert', { kind, ...o });

// ---------- provider state ----------
// AVAILABLE, TEMPORARILY_RATE_LIMITED, QUOTA_EXHAUSTED, COOLDOWN, AUTHENTICATION_FAILED, KEY_EXPIRED,
// SERVICE_UNAVAILABLE, CIRCUIT_OPEN, DISABLED, CONFIGURATION_ERROR
const stateKey = p => `ai:state:${p.group}`;
async function getState(p) { return (await store.get(stateKey(p))) || { status: 'AVAILABLE', failures: 0 }; }
async function putState(p, s) { await store.set(stateKey(p), s, Math.max(60, Math.ceil(((s.until || Date.now()) - Date.now()) / 1000) + 86400)); }

/** Can this provider take the request now? After a wait has passed, one request at a time may probe (half-open). */
async function eligible(p, now = Date.now()) {
  if (p.problem) return { ok: false, status: 'CONFIGURATION_ERROR', reason: p.problem };
  if (on(`AI_PROVIDER_${p.n}_MAINTENANCE`, 'false') || (p.paid && on('OPENAI_MAINTENANCE', 'false'))) return { ok: false, status: 'DISABLED', reason: 'maintenance' };
  const s = await getState(p);
  if (s.status === 'AVAILABLE') return { ok: true, state: s };
  if (s.until && s.until > now) return { ok: false, status: s.status, reason: 'waiting', until: s.until };
  // wait is over: allow exactly one recovery attempt at a time (others go on to the next provider)
  if (await store.setNX(`ai:probe:${p.group}`, 30)) return { ok: true, state: s, probe: true };
  return { ok: false, status: s.status, reason: 'recovery probe in progress' };
}

async function markSuccess(p, prev, probe) {
  if (probe) await store.del(`ai:probe:${p.group}`);
  if (prev && prev.status !== 'AVAILABLE') alert('provider_recovered', { provider: p.id, type: p.type, after: prev.status });
  if (!prev || prev.status !== 'AVAILABLE' || prev.failures) await putState(p, { status: 'AVAILABLE', failures: 0, lastOk: Date.now() });
}
async function markFailure(p, prev, probe, c) {
  if (probe) await store.del(`ai:probe:${p.group}`);
  if (!c.state) return; // nothing to remember (e.g. this request was too large for this provider)
  const failures = (prev && prev.failures || 0) + 1;
  let status = c.state, wait = c.wait;
  // repeated outages open the circuit, with growing waits (1, 2, 4 … up to 15 minutes)
  if (c.transient && failures >= 3) { status = 'CIRCUIT_OPEN'; wait = Math.min(60 * 2 ** (failures - 3), 900) * 1000; }
  const until = Date.now() + (wait || p.cooldown * 1000);
  await putState(p, { status, failures, until, lastError: c.kind, lastFail: Date.now() });
  if (!prev || prev.status !== status) {
    const kind = { QUOTA_EXHAUSTED: 'quota_exhausted', AUTHENTICATION_FAILED: 'key_invalid', KEY_EXPIRED: 'key_expired', CONFIGURATION_ERROR: 'misconfigured', CIRCUIT_OPEN: 'repeatedly_failing' }[status];
    if (kind) alert(kind, { provider: p.id, type: p.type, until: new Date(until).toISOString(), reason: c.kind });
  }
}

// ---------- error classification (from each provider's documented behaviour) ----------
class ProviderError extends Error {
  constructor(status, headers, body, kind) { super(kind || `HTTP ${status}`); this.status = status; this.headers = headers; this.body = body; this.kind = kind; }
}
const header = (h, k) => (h && (typeof h.get === 'function' ? h.get(k) : h[k])) || '';
// "2m59.56s", "7.66s", "120ms" (Groq) → milliseconds
const durationMs = s => { if (!s) return 0; let ms = 0; const re = /(\d+(?:\.\d+)?)(ms|h|m|s)/g; let m; while ((m = re.exec(String(s)))) ms += Number(m[1]) * { ms: 1, s: 1e3, m: 6e4, h: 36e5 }[m[2]]; return ms; };
const nextUtcMidnight = () => { const d = new Date(); d.setUTCHours(24, 0, 0, 0); return d.getTime(); };
const nextPacificMidnight = () => { // Gemini daily quotas reset at midnight Pacific time
  const now = Date.now(), pt = new Date(new Date(now).toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  const toMidnight = (24 * 3600e3) - ((pt.getHours() * 3600 + pt.getMinutes() * 60 + pt.getSeconds()) * 1e3); return now + toMidnight; };

/** → { kind, state, wait(ms), transient, safety, skipOnly } */
function classify(p, e) {
  if (e && e.safety) return { kind: 'safety_refusal', safety: true };
  if (e && e.empty) return { kind: 'empty_response' };                                  // try the next provider, no penalty
  if (e && (e.name === 'AbortError' || e.name === 'TimeoutError' || /timeout|timed out/i.test(e.message || ''))) return { kind: 'timeout', state: 'SERVICE_UNAVAILABLE', wait: 15000, transient: true };
  if (!(e instanceof ProviderError)) return { kind: 'network', state: 'SERVICE_UNAVAILABLE', wait: 15000, transient: true };
  const st = e.status, b = e.body || {}, msg = JSON.stringify(b).toLowerCase(), h = e.headers;
  const retryAfter = (Number(header(h, 'retry-after')) || 0) * 1000;
  if (st === 401) return { kind: 'auth_failed', state: 'AUTHENTICATION_FAILED', wait: 6 * 3600e3 };
  if (/expired/.test(msg) && /key/.test(msg)) return { kind: 'key_expired', state: 'KEY_EXPIRED', wait: 6 * 3600e3 };
  if (st === 403) return /api key|permission|unauthori|forbidden/.test(msg) ? { kind: 'auth_failed', state: 'AUTHENTICATION_FAILED', wait: 6 * 3600e3 } : { kind: 'forbidden', state: 'CONFIGURATION_ERROR', wait: 3600e3 };
  if (st === 404) return { kind: 'model_not_found', state: 'CONFIGURATION_ERROR', wait: 3600e3 };
  if (st === 402) return { kind: 'no_credit', state: 'QUOTA_EXHAUSTED', wait: 3600e3 };
  if (st === 413 || (st === 400 && /too large|context length|maximum context|too many tokens|reduce the length/.test(msg))) return { kind: 'request_too_large', skipOnly: true };
  if (st === 429) {
    if (p.type === 'openai') return /quota|credit|billing/.test(msg) ? { kind: 'paid_quota', state: 'QUOTA_EXHAUSTED', wait: 3600e3 } : { kind: 'rate_limited', state: 'TEMPORARILY_RATE_LIMITED', wait: retryAfter || 60e3 };
    if (p.type === 'groq') {
      if (header(h, 'x-ratelimit-remaining-requests') === '0' || /per day|\(rpd\)|\(tpd\)/.test(msg)) return { kind: 'daily_quota', state: 'QUOTA_EXHAUSTED', wait: retryAfter || durationMs(header(h, 'x-ratelimit-reset-requests')) || 3600e3 };
      return { kind: 'rate_limited', state: 'TEMPORARILY_RATE_LIMITED', wait: retryAfter || durationMs(header(h, 'x-ratelimit-reset-tokens')) || 60e3 };
    }
    if (p.type === 'gemini') {
      const details = JSON.stringify((Array.isArray(b) ? b[0] : b)?.error?.details || []);
      const delay = durationMs(((/"retryDelay":"([\d.]+s)"/.exec(details)) || [])[1]);
      if (/perday|per_day|requests_per_day|daily/i.test(details)) return { kind: 'daily_quota', state: 'QUOTA_EXHAUSTED', wait: Math.max(delay, nextPacificMidnight() - Date.now()) };
      return { kind: 'rate_limited', state: 'TEMPORARILY_RATE_LIMITED', wait: delay || retryAfter || 60e3 };
    }
    if (p.type === 'openrouter') {
      // the free daily limit (per UTC day) vs. a free model's shared upstream pool being busy
      if (/free-models-per-day|per day|daily/.test(msg) || (header(h, 'x-ratelimit-remaining') === '0' && Number(header(h, 'x-ratelimit-reset')) - Date.now() > 120e3)) {
        const reset = Number(header(h, 'x-ratelimit-reset')); return { kind: 'daily_quota', state: 'QUOTA_EXHAUSTED', wait: (reset > Date.now() ? reset : nextUtcMidnight()) - Date.now() };
      }
      return { kind: /upstream/.test(msg) ? 'upstream_busy' : 'rate_limited', state: 'TEMPORARILY_RATE_LIMITED', wait: retryAfter || 60e3 };
    }
  }
  if (st >= 500) return { kind: `server_${st}`, state: 'SERVICE_UNAVAILABLE', wait: 15000, transient: true };
  return { kind: `bad_request_${st}`, state: 'CONFIGURATION_ERROR', wait: 600e3 };
}

// ---------- privacy: providers that may keep or train on data see placeholders, not phone numbers or emails ----------
function redactor() {
  const map = new Map(), n = {};
  const hide = (s, re, label) => s.replace(re, m => { for (const [k, v] of map) if (v === m) return k; const k = `[${label} ${n[label] = (n[label] || 0) + 1}]`; map.set(k, m); return k; });
  return {
    text: s => hide(hide(String(s), /[\w.+-]+@[\w-]+\.[\w.-]+/g, 'email'), /\+?\d[\d\s-]{7,}\d/g, 'phone'),
    restore: v => typeof v === 'string' ? v.replace(/\[(?:email|phone) \d+\]/g, k => map.get(k) || k) : v,
  };
}

// ---------- adapters: one request turn (with tool round trips) → { text, usage } ----------
async function chatTurn(p, ctx, signal, onCall) {
  const red = p.retainsData ? redactor() : null, R = s => red ? red.text(s) : s;
  const messages = [{ role: 'system', content: ctx.instructions }, ...ctx.messages.map(m => ({ role: m.role, content: R(m.content) }))];
  const tools = ctx.tools.map(t => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.input_schema } }));
  const usage = { input: 0, output: 0, cached: 0 };
  for (let step = 0; step < 4; step++) {
    await onCall(step);
    const body = { model: p.model, messages, tools, max_tokens: p.maxOut, ...(p.effort && p.effort !== 'off' ? { reasoning_effort: p.effort } : {}) };
    const r = await fetch(p.base + '/chat/completions', { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.key}`,
      ...(p.type === 'openrouter' ? { 'HTTP-Referer': 'https://www.hydholidays.com', 'X-Title': 'Hyderabad Holidays Co. travel assistant' } : {}) }, body: JSON.stringify(body) });
    const text = await r.text(); let j; try { j = JSON.parse(text) } catch { j = { raw: text.slice(0, 300) } }
    if (!r.ok || (j && j.error && !j.choices)) throw new ProviderError(r.ok ? (j.error.code || 500) : r.status, r.headers, j);
    usage.input += j.usage?.prompt_tokens || 0; usage.output += j.usage?.completion_tokens || 0; usage.cached += j.usage?.prompt_tokens_details?.cached_tokens || 0;
    const c = j.choices && j.choices[0];
    if (!c) throw Object.assign(new Error('empty'), { empty: true });
    if (c.finish_reason === 'content_filter' || c.native_finish_reason === 'SAFETY') throw Object.assign(new Error('safety'), { safety: true });
    const calls = c.message?.tool_calls || [];
    if (calls.length) {
      messages.push({ role: 'assistant', content: c.message.content || null, tool_calls: calls });
      for (const tc of calls) {
        let args = {}; try { args = JSON.parse(tc.function?.arguments || '{}') } catch { /* missing details */ }
        if (red) for (const k of Object.keys(args)) args[k] = red.restore(args[k]);
        const out = await ctx.tool(tc.function?.name, args);
        messages.push({ role: 'tool', tool_call_id: tc.id, content: JSON.stringify(out) });
      }
      continue;
    }
    const content = Array.isArray(c.message?.content) ? c.message.content.map(x => x.text || '').join('') : String(c.message?.content || '');
    const out = red ? red.restore(content) : content;
    if (!out.trim()) throw Object.assign(new Error('empty'), { empty: true });
    return { text: out, usage };
  }
  throw Object.assign(new Error('empty'), { empty: true });
}

async function openaiTurn(p, ctx, signal, onCall) {
  const input = ctx.messages.map(m => ({ role: m.role, content: m.content }));
  const tools = ctx.tools.map(t => ({ type: 'function', name: t.name, description: t.description, parameters: t.input_schema, strict: false }));
  const usage = { input: 0, output: 0, cached: 0 };
  for (let step = 0; step < 4; step++) {
    await onCall(step);
    const r = await fetch(p.base + '/responses', { method: 'POST', signal, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.key}` },
      body: JSON.stringify({ model: p.model, instructions: ctx.instructions, input, tools, max_output_tokens: p.maxOut, store: false, include: ['reasoning.encrypted_content'],
        ...(env('TRAVEL_ASSISTANT_REASONING_EFFORT', 'low') ? { reasoning: { effort: env('TRAVEL_ASSISTANT_REASONING_EFFORT', 'low') } } : {}) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new ProviderError(r.status, r.headers, j);
    usage.input += j.usage?.input_tokens || 0; usage.output += j.usage?.output_tokens || 0; usage.cached += j.usage?.input_tokens_details?.cached_tokens || 0;
    const calls = (j.output || []).filter(o => o.type === 'function_call');
    if (calls.length) {
      input.push(...j.output);
      for (const c of calls) { let args = {}; try { args = JSON.parse(c.arguments || '{}') } catch { /* */ } input.push({ type: 'function_call_output', call_id: c.call_id, output: JSON.stringify(await ctx.tool(c.name, args)) }); }
      continue;
    }
    const text = (j.output || []).filter(o => o.type === 'message').flatMap(o => o.content || []).filter(c => c.type === 'output_text').map(c => c.text).join('');
    if ((j.output || []).some(o => (o.content || []).some(c => c.type === 'refusal'))) throw Object.assign(new Error('safety'), { safety: true });
    if (!text.trim()) throw Object.assign(new Error('empty'), { empty: true });
    return { text, usage };
  }
  throw Object.assign(new Error('empty'), { empty: true });
}

// ---------- paid budget (application-level; reserve before each paid call, settle after) ----------
const PRICE = () => ({ input: num('OPENAI_PRICE_INPUT_PER_1M', NaN), cached: num('OPENAI_PRICE_CACHED_INPUT_PER_1M', NaN), output: num('OPENAI_PRICE_OUTPUT_PER_1M', NaN) });
const day = () => new Date().toISOString().slice(0, 10), month = () => new Date().toISOString().slice(0, 7);
const estimateTokens = s => Math.ceil(Buffer.byteLength(String(s), 'utf8') / 3); // generous: Telugu and Hindi use more bytes per token
async function reservePaid(p, ctx) {
  const pr = PRICE();
  if (!Number.isFinite(pr.input) || !Number.isFinite(pr.output)) { log('ai_paid_blocked', { reason: 'prices not configured' }); return null; }
  const inTok = estimateTokens(ctx.instructions + ctx.messages.map(m => m.content).join(''));
  const usd = (inTok * pr.input + p.maxOut * pr.output) / 1e6;
  const dayLimit = num('AI_PAID_DAILY_BUDGET_USD', 0), monthLimit = num('AI_PAID_MONTHLY_BUDGET_USD', 0), reqLimit = num('AI_PAID_MAX_REQUESTS_PER_DAY', 0);
  if (!(dayLimit > 0 && monthLimit > 0 && reqLimit > 0)) { log('ai_paid_blocked', { reason: 'budget not configured' }); return null; }
  const kd = `ai:paid:usd:${day()}`, km = `ai:paid:usd:${month()}`, kr = `ai:paid:req:${day()}`;
  const [d, m, r] = [await store.incr(kd, usd, 172800), await store.incr(km, usd, 3024000), await store.incr(kr, 1, 172800)];
  if (d > dayLimit || m > monthLimit || r > reqLimit) {
    await store.incr(kd, -usd, 172800); await store.incr(km, -usd, 3024000); await store.incr(kr, -1, 172800);
    log('ai_paid_blocked', { reason: d > dayLimit ? 'daily budget' : m > monthLimit ? 'monthly budget' : 'daily request cap' });
    if (await store.setNX(`ai:alert:budget-hit:${day()}`, 86400)) alert('paid_budget_reached', { which: d > dayLimit ? 'daily' : m > monthLimit ? 'monthly' : 'requests' });
    return null;
  }
  if ((d / dayLimit > 0.8 || m / monthLimit > 0.8) && await store.setNX(`ai:alert:budget80:${day()}`, 86400)) alert('paid_budget_80_percent', { day_usd: +d.toFixed(4), month_usd: +m.toFixed(4) });
  return { usd, kd, km, kr };
}
async function settlePaid(res, usage) {
  if (!res) return 0;
  const pr = PRICE(), cached = usage.cached || 0;
  const actual = ((usage.input - cached) * pr.input + cached * (Number.isFinite(pr.cached) ? pr.cached : pr.input) + usage.output * pr.output) / 1e6;
  const diff = actual - res.usd; await store.incr(res.kd, diff, 172800); await store.incr(res.km, diff, 3024000);
  return actual;
}

/**
 * Answer one visitor turn. ctx = { instructions, messages (provider-neutral history), tools, tool(name,args) }.
 * Returns { ok:true, text, provider, model, usage } or { ok:false, safety? }.
 */
async function route(ctx, { signal } = {}) {
  const started = Date.now(), deadline = started + num('AI_TOTAL_REQUEST_TIMEOUT_MS', 30000);
  const policy = env('AI_ROUTING_STRATEGY', 'free_first');                 // free_first | free_only
  const paidOK = policy !== 'free_only' && on('AI_PAID_FALLBACK_ENABLED', 'false');
  const providers = loadProviders(), attempts = [];
  let freeTried = 0, freeFailed = 0;
  for (const p of providers) {
    if (signal && signal.aborted) break;
    if (p.paid && !paidOK) { attempts.push({ p: p.id, skip: 'paid fallback off' }); continue; }
    const left = deadline - Date.now(); if (left < 1500) { attempts.push({ p: p.id, skip: 'deadline' }); break; }
    const el = await eligible(p);
    if (!el.ok) { attempts.push({ p: p.id, skip: el.status }); if (p.free) freeFailed++; continue; }
    let reservation = null, extra = [];
    if (p.paid) {
      reservation = await reservePaid(p, ctx);
      if (!reservation) { attempts.push({ p: p.id, skip: 'budget' }); continue; }
      alert('paid_fallback_used', { free_skipped: attempts.map(a => `${a.p}:${a.skip || a.error}`).join(',') });
    } else freeTried++;
    // this provider gets what is left of the overall deadline, never more than its own timeout
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), Math.min(p.timeout, left));
    const onAbort = () => ac.abort(); if (signal) signal.addEventListener('abort', onAbort, { once: true });
    const t0 = Date.now();
    try {
      // extra paid tool round trips are each reserved like the first
      const onCall = async step => { if (p.paid && step > 0) { const r2 = await reservePaid(p, ctx); if (!r2) throw Object.assign(new Error('budget'), { budget: true }); extra.push(r2); } };
      const r = await (p.paid ? openaiTurn : chatTurn)(p, ctx, ac.signal, onCall);
      // the first reservation is settled against the turn's real usage (all round trips); the extra ones are released
      let cost = 0;
      if (p.paid) { cost = await settlePaid(reservation, r.usage); for (const x of extra) await settlePaid(x, { input: 0, output: 0, cached: 0 }); }
      await markSuccess(p, el.state, el.probe);
      log('ai_route', { provider: p.id, type: p.type, model: p.model, ok: true, ms: Date.now() - t0, total_ms: Date.now() - started, tokens_in: r.usage.input, tokens_out: r.usage.output,
        tokens_cached: r.usage.cached, paid: !!p.paid, est_cost_usd: p.paid ? +cost.toFixed(6) : 0, failover: attempts.map(a => `${a.p}:${a.skip || a.error}`) });
      return { ok: true, text: r.text, provider: p.id, model: p.model, usage: r.usage };
    } catch (e) {
      if (p.paid) { await settlePaid(reservation, { input: 0, output: 0 }); for (const x of extra) await settlePaid(x, { input: 0, output: 0 }); }
      if (e.budget) { attempts.push({ p: p.id, skip: 'budget' }); continue; }
      const c = classify(p, e);
      attempts.push({ p: p.id, error: c.kind });
      log('ai_provider_error', { provider: p.id, type: p.type, status: e.status || null, kind: c.kind, ms: Date.now() - t0 });
      if (c.safety) { await markSuccess(p, el.state, el.probe); return { ok: false, safety: true, provider: p.id }; } // never ask another provider to get round a refusal
      if (c.skipOnly || !c.state) { if (el.probe) await store.del(`ai:probe:${p.group}`); }
      else await markFailure(p, el.state, el.probe, c);
      if (p.free) freeFailed++;
    } finally { clearTimeout(t); if (signal) signal.removeEventListener('abort', onAbort); }
  }
  const frees = providers.filter(p => p.free).length;
  if (frees && freeFailed >= frees && await store.setNX('ai:alert:all-free-down', 600)) alert('all_free_providers_unavailable', { attempts: attempts.map(a => `${a.p}:${a.skip || a.error}`) });
  log('ai_route', { ok: false, total_ms: Date.now() - started, failover: attempts.map(a => `${a.p}:${a.skip || a.error}`) });
  return { ok: false };
}

/** Read-only view for the owner (no keys): provider order, model, state and today's paid spend. */
async function status() {
  const out = [];
  for (const p of loadProviders()) { const s = await getState(p); out.push({ id: p.id, type: p.type, model: p.model, free: p.free, problem: p.problem || undefined, status: s.status, until: s.until ? new Date(s.until).toISOString() : undefined, lastError: s.lastError }); }
  return { providers: out, paid: { enabled: on('AI_PAID_FALLBACK_ENABLED', 'false'), today_usd: Number(await store.get(`ai:paid:usd:${day()}`) || 0), month_usd: Number(await store.get(`ai:paid:usd:${month()}`) || 0), requests_today: Number(await store.get(`ai:paid:req:${day()}`) || 0) } };
}

module.exports = { route, status, classify, loadProviders, ProviderError, _store: store, _mem: mem, TYPES };
