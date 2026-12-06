// Live chat with our team, on every page (loaded by app.js). Tells /api/visitor on Vercel that a visitor has
// arrived, which alerts our phones, and shows a chat box that we answer from the Live Desk app (desk/).
// Nothing is shown until the server confirms that live chat is set up.
(function () {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const API = local ? '/api/visitor' : 'https://hydholidays-website.vercel.app/api/visitor';
  const WA = 'https://wa.me/917075040406?text=' + encodeURIComponent('Hello Hyderabad Holidays Co., I was chatting with you on hydholidays.com.');
  const MIN = 60e3;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };

  // Our own staff open any page with ?hh_staff=1 once, so their visits don't raise alerts (?hh_staff=0 undoes it).
  const staff = new URLSearchParams(location.search).get('hh_staff');
  if (staff !== null) {
    store.set('hh-staff', staff === '0' ? '' : '1');
    const note = document.createElement('div');
    note.setAttribute('role', 'status');
    note.textContent = staff === '0' ? 'Visits from this browser are counted again.' : 'Staff browser: visits from here no longer send alerts.';
    note.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:30;background:#151a1c;color:#fff;padding:12px 16px;border-radius:12px;font:600 14px sans-serif;max-width:calc(100vw - 32px)';
    document.body.appendChild(note);
    setTimeout(() => note.remove(), 6000);
  }
  if (store.get('hh-staff') || navigator.webdriver) return;

  const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
  let id = store.get('hh-live-id');
  if (!/^[a-f0-9]{32}$/.test(id || '')) { id = hex(16); store.set('hh-live-id', id); }

  const call = (action, data) => fetch(API, {
    method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ do: action, id, ...data }),
  }).then(r => r.json());

  function source() {
    const q = new URLSearchParams(location.search), utm = q.get('utm_source');
    if (q.has('gclid') || q.has('gbraid') || q.has('wbraid')) return 'Google Ads';
    if (q.has('fbclid') && !utm) return 'Facebook or Instagram';
    if (utm) return utm;
    let host = '';
    try { host = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch { /* no referrer */ }
    if (!host || /hydholidays/.test(host)) return 'Direct';
    return /(^|\.)google\./.test(host) ? 'Google search' : /bing\.com$/.test(host) ? 'Bing search' : host;
  }

  // ---------- chat box ----------
  let ui = null;            // built once live chat is confirmed to be on
  let next = 0;             // number of chat messages already shown
  let chatted = false, hasContact = false, offered = false;
  const shown = new Set();  // message ids on screen
  const unread = new Set(); // our messages the visitor hasn't opened yet
  const readN = () => Number(store.get('hh-live-read')) || 0;

  const CSS = `
    :host{all:initial}
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    .root{font:400 15px/1.5 var(--body,system-ui,sans-serif);color:var(--ink,#151a1c)}
    button,input,textarea{font:inherit;color:inherit;margin:0}
    button{cursor:pointer}
    :focus-visible{outline:2px solid var(--accent,#0f6b6b);outline-offset:2px}
    .open{position:fixed;left:calc(18px + env(safe-area-inset-left,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:8;display:flex;align-items:center;gap:9px;height:48px;padding:0 18px 0 15px;border:2px solid #fff;border-radius:999px;background:var(--accent,#0f6b6b);color:#fff;font-weight:600;box-shadow:0 12px 30px -12px rgba(0,0,0,.5);transition:transform .15s}
    @media (prefers-color-scheme:dark){.open{background:#0f6b6b}}
    .open:hover{transform:translateY(-2px)}
    .badge{min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:#c9962b;color:#151a1c;font-size:13px;line-height:22px;text-align:center;font-weight:700}
    .peek{position:fixed;left:calc(18px + env(safe-area-inset-left,0px));bottom:calc(78px + env(safe-area-inset-bottom,0px));z-index:8;width:min(300px,calc(100vw - 110px));padding:14px 40px 14px 16px;border:1px solid var(--line,#dfe4e3);border-radius:16px 16px 16px 4px;background:var(--surface,#fff);box-shadow:0 24px 50px -24px rgba(0,0,0,.5)}
    .peek button.text{display:block;width:100%;padding:0;border:0;background:none;text-align:left}
    .peek b{display:block;font-size:13px;color:var(--muted,#5b6468);font-weight:600}
    .peek span{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
    .x{display:grid;place-items:center;width:36px;height:36px;border:0;border-radius:50%;background:none;font-size:15px}
    .peek .x{position:absolute;top:4px;right:4px;color:var(--muted,#5b6468)}
    .panel{position:fixed;left:calc(18px + env(safe-area-inset-left,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:20;width:370px;height:min(560px,calc(100dvh - 36px));display:flex;flex-direction:column;border:1px solid var(--line,#dfe4e3);border-radius:18px;background:var(--surface,#fff);box-shadow:0 40px 80px -30px rgba(0,0,0,.55);overflow:hidden}
    .head{display:flex;align-items:center;gap:8px;padding:14px 10px 14px 18px;background:var(--band,#151a1c);color:#fff}
    .head div{flex:1;min-width:0}
    .head b{display:block;font:400 19px/1.2 var(--display,Georgia,serif)}
    .head small{display:block;font-size:13px;opacity:.8}
    .log{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:16px;display:flex;flex-direction:column;gap:8px}
    .m{max-width:85%;padding:9px 13px;border-radius:15px;white-space:pre-wrap;overflow-wrap:anywhere}
    .m.s{align-self:flex-start;background:var(--bg,#f7f8f7);border:1px solid var(--line,#dfe4e3);border-bottom-left-radius:4px}
    .m.v{align-self:flex-end;background:#0f6b6b;color:#fff;border-bottom-right-radius:4px}
    .m.wait{opacity:.6}
    .m a{color:inherit;font-weight:600}
    .retry{align-self:flex-end;border:0;background:none;padding:0;color:#b3261e;font-size:13px;text-decoration:underline}
    @media (prefers-color-scheme:dark){.retry,.err{color:#ffb4ab!important}}
    .say{display:flex;gap:8px;align-items:flex-end;padding:10px 12px;border-top:1px solid var(--line,#dfe4e3)}
    textarea,input{width:100%;padding:10px 12px;border:1px solid var(--line,#dfe4e3);border-radius:12px;background:var(--bg,#f7f8f7);font-size:16px;line-height:1.4}
    textarea{resize:none;max-height:120px}
    .go{flex:none;height:44px;padding:0 16px;border:0;border-radius:12px;background:#0f6b6b;color:#fff;font-weight:600}
    .go:disabled{opacity:.5}
    .contact{display:grid;gap:8px;padding:12px;border-radius:15px;border:1px solid var(--line,#dfe4e3);background:var(--accent-soft,#e2f0ee)}
    .contact p{margin:0;font-size:14px}
    .err{color:#b3261e}
    .foot{padding:0 16px 12px;font-size:13px;color:var(--muted,#5b6468)}
    .foot a{color:inherit}
    .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
    @media (max-width:520px){.panel{left:0;right:0;bottom:0;width:auto;height:min(620px,88dvh);border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom,0px)}}
    @media (prefers-reduced-motion:reduce){.open{transition:none}}
    @media print{.root{display:none}}`;

  const el = (tag, props, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };

  function build() {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CSS}</style><div class="root">
      <button class="open" type="button" aria-haspopup="dialog" hidden><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4v-4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/></svg><span>Chat with us</span><span class="badge" hidden></span></button>
      <div class="peek" hidden><button class="text" type="button"><b>Hyderabad Holidays Co.</b><span></span></button><button class="x" type="button" aria-label="Dismiss message">✕</button></div>
      <div class="panel" role="dialog" aria-label="Chat with Hyderabad Holidays Co." hidden>
        <div class="head"><div><b>Chat with us</b><small>Hyderabad Holidays Co.</small></div><button class="x" type="button" aria-label="Close chat">✕</button></div>
        <div class="log" aria-live="polite"><div class="m s">Hello! Planning a holiday? Send us a message and our team will reply here.</div></div>
        <div class="say"><label class="sr" for="t">Your message</label><textarea id="t" rows="1" maxlength="1500" placeholder="Type your message"></textarea><button class="go" type="button">Send</button></div>
        <div class="foot">In a hurry? <a href="${WA}" target="_blank" rel="noopener">WhatsApp us</a> or call <a href="tel:+917075040406">+91 70750 40406</a></div>
      </div></div>`;
    const $ = s => root.querySelector(s);
    ui = { open: $('.open'), badge: $('.badge'), peek: $('.peek'), peekText: $('.peek span'), panel: $('.panel'), log: $('.log'), text: $('#t'), go: $('.go'), contact: null };
    ui.open.addEventListener('click', () => toggle(true));
    $('.peek .text').addEventListener('click', () => toggle(true));
    $('.peek .x').addEventListener('click', () => { ui.peek.hidden = true; });
    $('.head .x').addEventListener('click', () => toggle(false));
    ui.panel.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
    ui.go.addEventListener('click', submit);
    ui.text.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); } });
    ui.text.addEventListener('input', () => { ui.text.style.height = ''; ui.text.style.height = Math.min(ui.text.scrollHeight + 2, 120) + 'px'; });
    document.body.appendChild(host);
    // The travel assistant page already has a chat; ours appears there only once a conversation has begun.
    ui.quiet = /travel-assistant/.test(location.pathname);
    ui.open.hidden = ui.quiet;
  }

  const isOpen = () => !!ui && !ui.panel.hidden;
  function toggle(on) {
    ui.panel.hidden = !on;
    ui.open.hidden = on || (ui.quiet && !chatted);
    ui.peek.hidden = true;
    if (on) { markRead(); ui.log.scrollTop = ui.log.scrollHeight; ui.text.focus(); tick(0); } else ui.open.focus();
  }
  function markRead() { unread.clear(); store.set('hh-live-read', next); ui.badge.hidden = true; }

  /** Text with web addresses made clickable. */
  function fill(node, text) {
    String(text).split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])/).forEach((part, i) => {
      if (i % 2) node.append(el('a', { href: part, target: '_blank', rel: 'noopener', textContent: part }));
      else node.append(part);
    });
    return node;
  }
  function bubble(from, text) {
    const d = fill(el('div', { className: `m ${from}` }), text);
    ui.log.insertBefore(d, ui.contact);
    ui.log.scrollTop = ui.log.scrollHeight;
    return d;
  }

  function receive(messages) {
    const read = readN();
    let latest = null;
    for (const m of messages) {
      next = Math.max(next, m.n + 1);
      chatted = true;
      if (!shown.has(m.i)) { shown.add(m.i); bubble(m.f === 's' ? 's' : 'v', m.x); }
      if (m.f === 's' && m.n >= read) { unread.add(m.i); latest = m; }
    }
    if (messages.some(m => m.f === 'v')) offerContact();
    if (!latest) return;
    if (isOpen() && !document.hidden) return markRead();
    ui.open.hidden = isOpen();
    ui.badge.textContent = unread.size;
    ui.badge.hidden = false;
    ui.peekText.textContent = latest.x;
    ui.peek.hidden = isOpen();
  }

  /** After the visitor's first message, offer to take a number in case they leave before we answer. */
  function offerContact() {
    if (offered || hasContact) return;
    offered = true;
    const name = el('input', { placeholder: 'Your name', autocomplete: 'name', maxLength: 60, ariaLabel: 'Your name' });
    const phone = el('input', { placeholder: 'Phone / WhatsApp', autocomplete: 'tel', inputMode: 'tel', maxLength: 30, ariaLabel: 'Phone or WhatsApp number' });
    const err = el('p', { className: 'err', hidden: true });
    const go = el('button', { className: 'go', type: 'button', textContent: 'Save my number' });
    const box = el('div', { className: 'contact' },
      el('p', { textContent: 'Leave your number and we can call or WhatsApp you if you have to go.' }), name, phone, err, go);
    go.addEventListener('click', async () => {
      go.disabled = true;
      const r = await call('contact', { name: name.value, phone: phone.value }).catch(() => ({ error: 'Could not save it. Check your connection and try again.' }));
      go.disabled = false;
      if (!r.ok) { err.textContent = r.error; err.hidden = false; return; }
      hasContact = true;
      box.replaceChildren(el('p', { textContent: `Thank you, ${name.value.trim()}. We have your number.` }));
      if (window.gtag) gtag('event', 'generate_lead', { form_name: 'live_chat', page_path: location.pathname });
    });
    ui.log.append(box);
    ui.contact = box;
    ui.log.scrollTop = ui.log.scrollHeight;
  }

  function submit() {
    const text = ui.text.value.trim();
    if (!text) return;
    ui.text.value = '';
    ui.text.style.height = '';
    if (!chatted && window.gtag) gtag('event', 'live_chat_start', { page_path: location.pathname });
    chatted = true;
    const mid = hex(8);
    shown.add(mid);
    deliver(bubble('v', text), text, mid);
    ui.text.focus();
  }
  async function deliver(node, text, mid) {
    node.classList.add('wait');
    const r = await call('send', { text, mid }).catch(() => ({}));
    node.classList.remove('wait');
    if (r.ok) { offerContact(); tick(1500); return; }
    const again = el('button', { className: 'retry', type: 'button', textContent: `${r.error || 'Not sent.'} Try again` });
    again.addEventListener('click', () => { again.remove(); deliver(node, text, mid); });
    node.after(again);
  }

  // ---------- presence and new messages ----------
  let timer = 0, busy = false, started = 0, lastActive = Date.now(), lastBeat = 0, fails = 0;
  function wait() {
    const idle = Date.now() - lastActive;
    if (idle > 15 * MIN) return 0;                       // gone quiet: stop until they come back
    if (document.hidden) return chatted ? 20e3 : 0;
    if (fails) return Math.min(15e3 * 2 ** fails, 120e3);
    if (isOpen()) return idle > 2 * MIN ? 10e3 : 4e3;
    if (chatted) return 10e3;
    const here = Date.now() - started;
    return here < MIN ? 8e3 : here < 3 * MIN ? 15e3 : 30e3;
  }
  function tick(ms) {
    if (!ui) return;
    clearTimeout(timer);
    timer = ms === 0 ? 0 : setTimeout(poll, ms);
    if (ms === 0) poll();
  }
  async function poll() {
    if (busy) return;
    busy = true;
    const beat = !document.hidden && Date.now() - lastBeat > 25e3;
    try {
      const r = beat && Date.now() - lastBeat > 30 * MIN ? await arriveCall() : await call('poll', { after: next, beat });
      if (!r.ok) throw new Error(r.error);
      if (beat) lastBeat = Date.now();
      fails = 0;
      receive(r.messages);
    } catch { fails = Math.min(fails + 1, 4); }
    busy = false;
    const w = wait();
    if (w) tick(w); else timer = 0;
  }

  const arriveCall = () => call('arrive', {
    page: location.pathname, title: document.title.split(/ [·|] /)[0], source: source(),
  });
  async function arrive() {
    const r = await arriveCall().catch(() => null);
    if (!r || !r.ok) return;                             // not set up, or unreachable: show nothing
    if (!ui) build();
    started = lastBeat = Date.now();
    hasContact = hasContact || r.contact;
    receive(r.messages);
    tick(wait() || 15e3);
  }

  const active = () => { lastActive = Date.now(); if (ui && !timer && !busy && !document.hidden) tick(0); };
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(t => addEventListener(t, active, { passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !ui) return;
    if (isOpen()) markRead();
    active();
    if (timer) tick(0);
  });
  addEventListener('pageshow', e => { if (e.persisted) arrive(); });

  // Count a visit once the page has really been looked at for a moment (not preloads or background tabs).
  const whenSeen = () => {
    if (document.prerendering) return document.addEventListener('prerenderingchange', whenSeen, { once: true });
    if (document.hidden) return document.addEventListener('visibilitychange', whenSeen, { once: true });
    setTimeout(() => { if (document.hidden) whenSeen(); else arrive(); }, 1200);
  };
  whenSeen();
})();
