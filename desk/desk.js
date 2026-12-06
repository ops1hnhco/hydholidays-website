// Live Desk: the private app where we see who is on hydholidays.com, get alerts and chat with visitors.
// Installed from https://hydholidays-website.vercel.app/desk/. Backend: api/desk.js.
(function () {
  // Vercel serves the app at /desk too, which is outside the service worker's scope.
  if (location.pathname === '/desk') { location.replace('/desk/' + location.hash); return; }

  const $ = id => document.getElementById(id);
  const SITE = 'https://www.hydholidays.com';
  const QUICK = [
    'Hello! Welcome to Hyderabad Holidays. Can I help you plan a trip?',
    'Which month are you planning to travel, and how many people?',
    'What is your budget per person?',
    'May I have your name and WhatsApp number so I can send you a quote?',
  ];
  const el = (tag, props, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids.filter(k => k !== null && k !== undefined));
    return n;
  };

  async function api(action, data) {
    let r, j;
    try {
      r = await fetch('/api/desk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ do: action, ...data }) });
      j = await r.json();
    } catch { return { ok: false, network: true, error: 'No connection' }; }
    if (r.status === 401 && action !== 'login') showLogin();
    return j;
  }

  // ---------- words ----------
  let skew = 0; // server clock minus this device's clock
  const now = () => Date.now() + skew;
  function ago(t) {
    const m = Math.floor((now() - t) / 60e3);
    if (!t) return '';
    if (m < 1) return 'now';
    if (m < 60) return `${m} min`;
    if (m < 1440) return `${Math.floor(m / 60)} h`;
    return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
  const clock = t => new Date(t).toLocaleString('en-IN', now() - t < 72e6 ? { hour: 'numeric', minute: '2-digit' } : { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const nameOf = v => v.name || (v.place ? `Visitor from ${v.place}` : 'Visitor');
  const pageOf = v => v.title || v.page || '';

  // ---------- visitors ----------
  let visitors = [], current = null;

  function row(v) {
    const b = el('button', { type: 'button', className: `v${v.online ? ' on' : ''}` },
      el('span', { className: 'dot' }), el('b', { textContent: nameOf(v) }), el('time', { textContent: ago(v.seen) }),
      el('span', { className: 'page', textContent: v.last ? `${v.last.f === 's' ? 'You: ' : ''}${v.last.x}` : pageOf(v) }),
      el('span', { className: 'meta', textContent: [v.last ? pageOf(v) : '', v.visits > 1 ? `Visit ${v.visits}` : '', v.source, v.device].filter(Boolean).join(' · ') }),
      v.unread ? el('span', { className: 'n', textContent: v.unread, ariaLabel: `${v.unread} unread` }) : null);
    b.setAttribute('aria-current', String(v.id === current));
    b.dataset.id = v.id;
    return b;
  }
  function drawList() {
    const groups = [
      ['Waiting for a reply', visitors.filter(v => v.unread)],
      ['On the site now', visitors.filter(v => !v.unread && v.online)],
      ['Earlier', visitors.filter(v => !v.unread && !v.online)],
    ];
    const box = $('list'), focused = document.activeElement && document.activeElement.dataset.id, top = box.scrollTop;
    const out = [];
    for (const [title, list] of groups) {
      if (!list.length && title !== 'On the site now') continue;
      out.push(el('h2', {}, title, el('span', { textContent: list.length || '' })));
      if (list.length) out.push(...list.map(row));
      else out.push(el('p', { className: 'none', textContent: 'Nobody right now.' }));
    }
    box.replaceChildren(...out);
    box.scrollTop = top;
    if (focused) { const f = box.querySelector(`[data-id="${CSS.escape(focused)}"]`); if (f) f.focus({ preventScroll: true }); }
    const unread = visitors.reduce((n, v) => n + v.unread, 0);
    document.title = `${unread ? `(${unread}) ` : ''}Live Desk · Hyderabad Holidays Co.`;
    if (navigator.setAppBadge) (unread ? navigator.setAppBadge(unread) : navigator.clearAppBadge()).catch(() => {});
  }
  async function loadList() {
    const r = await api('list');
    if (r.ok) { skew = r.now - Date.now(); visitors = r.visitors; drawList(); }
    offline(r);
    return r.ok;
  }
  function offline(r) {
    for (const id of ['offline', 'chat-offline']) {
      $(id).hidden = !!r.ok;
      $(id).textContent = r.ok ? '' : r.network ? 'No connection. Trying again…' : r.error;
    }
  }
  $('list').addEventListener('click', e => { const b = e.target.closest('.v'); if (b) openChat(b.dataset.id); });

  // ---------- chat ----------
  let next = 0, shown = new Set(), info = {};

  function openChat(id, fromHistory) {
    if (!/^[a-f0-9]{32}$/.test(id)) return;
    if (current !== id) {
      current = id;
      next = 0; shown = new Set(); info = visitors.find(v => v.id === id) || {};
      $('log').replaceChildren();
      $('info').hidden = true;
      $('info-open').setAttribute('aria-expanded', 'false');
      $('text').value = drafts.get(id) || '';
      drawHead();
    }
    $('app').classList.add('chatting');
    $('chat').hidden = false;
    grow();
    if (!fromHistory) history[location.hash ? 'replaceState' : 'pushState'](null, '', `#${id}`);
    drawList();
    loadChat();
    if (matchMedia('(min-width:900px)').matches) $('text').focus();
  }
  function closeChat() {
    current = null;
    $('app').classList.remove('chatting');
    $('chat').hidden = true;
    drawList();
    loadList();
  }
  const fromHash = () => { const id = location.hash.slice(1); if (id) openChat(id, true); else if (current) closeChat(); };
  addEventListener('popstate', fromHash);
  $('back').addEventListener('click', () => { history.replaceState(null, '', '/desk/'); closeChat(); });

  function drawHead() {
    $('who').textContent = nameOf(info);
    $('where').className = info.online ? 'on' : '';
    $('where').textContent = info.online ? `On the site now: ${pageOf(info)}` : info.seen ? `Left the site, last seen ${clock(info.seen)}` : '';
    $('call').hidden = !info.phone;
    if (info.phone) $('call').href = `tel:${info.phone.replace(/[^\d+]/g, '')}`;
    if (!$('info').hidden && infoKey() !== infoDrawn) drawInfo();
  }
  function drawInfo() {
    const dl = el('dl');
    const add = (k, v) => { if (v) dl.append(el('dt', { textContent: k }), el('dd', {}, v)); };
    add('Name', info.name);
    if (info.phone) {
      const d = info.phone.replace(/\D/g, '');
      add('Phone', el('span', {}, `${info.phone} · `, el('a', { href: `https://wa.me/${d.length === 10 ? '91' + d : d}`, target: '_blank', rel: 'noopener', textContent: 'WhatsApp' })));
    }
    add('Place', info.place);
    add('Came from', info.source);
    add('Device', info.device);
    add('Visits', String(info.visits || 1));
    add('Arrived', info.visit ? clock(info.visit) : '');
    const ol = el('ol');
    for (const p of info.trail || []) {
      ol.append(el('li', {}, el('a', { href: SITE + (/^\/[^/]/.test(p.p) ? p.p : '/'), target: '_blank', rel: 'noopener', textContent: p.n || p.p }), ` ${clock(p.t)}`));
    }
    const del = el('button', { type: 'button', textContent: 'Delete this visitor and chat' });
    del.addEventListener('click', async () => {
      if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Tap again to delete for good'; return; }
      const r = await api('forget', { id: current });
      if (r.ok) $('back').click(); else del.textContent = r.error;
    });
    $('info').replaceChildren(dl, el('strong', { textContent: 'Pages this visit' }), ol, el('div', { className: 'row' }, del));
    infoDrawn = infoKey();
  }
  let infoDrawn = '';
  const infoKey = () => JSON.stringify([info.id, info.name, info.phone, info.trail]);
  $('info-open').addEventListener('click', () => {
    const on = $('info').hidden;
    if (on) drawInfo();
    $('info').hidden = !on;
    $('info-open').setAttribute('aria-expanded', String(on));
  });

  function fill(node, text) {
    String(text).split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])/).forEach((part, i) => {
      if (i % 2) node.append(el('a', { href: part, target: '_blank', rel: 'noopener', textContent: part }));
      else node.append(part);
    });
    return node;
  }
  const atEnd = () => { const l = $('log'); return l.scrollHeight - l.scrollTop - l.clientHeight < 80; };
  function bubble(from, text, t) {
    const stick = atEnd();
    const d = fill(el('div', { className: `m ${from}-msg` }), text);
    d.append(el('time', { textContent: clock(t) }));
    $('log').append(d);
    if (stick || from === 's') $('log').scrollTop = $('log').scrollHeight;
    return d;
  }
  async function loadChat() {
    const id = current;
    const r = await api('chat', { id, after: next, read: !document.hidden });
    if (id !== current) return; // another chat was opened meanwhile
    offline(r);
    if (!r.ok) return;
    skew = r.now - Date.now();
    info = r.visitor;
    for (const m of r.messages) {
      next = Math.max(next, m.n + 1);
      if (shown.has(m.i)) continue;
      shown.add(m.i);
      bubble(m.f === 's' ? 's' : 'v', m.x, m.t);
    }
    drawHead();
    const v = visitors.find(x => x.id === id);
    if (v && v.unread && !document.hidden) { v.unread = 0; drawList(); }
    const hint = $('log').querySelector('.sys');
    const text = info.online
      ? (shown.size ? '' : 'Your message will pop up on the page they are looking at.')
      : 'This visitor has left. They will see your message if they open the website again in the next 30 days.';
    if (hint && hint.textContent !== text) hint.remove();
    if (text && !$('log').querySelector('.sys')) {
      const stick = atEnd();
      $('log').append(el('p', { className: 'sys', textContent: text }));
      if (stick) $('log').scrollTop = $('log').scrollHeight;
    }
  }

  const drafts = new Map();
  const grow = () => { const t = $('text'); t.style.height = ''; t.style.height = `${Math.min(t.scrollHeight + 2, 140)}px`; };
  $('text').addEventListener('input', () => { grow(); drafts.set(current, $('text').value); });
  $('text').addEventListener('keydown', e => {
    // On a phone, Enter makes a new line; the Send button sends.
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); $('reply').requestSubmit(); }
  });
  $('reply').addEventListener('submit', e => {
    e.preventDefault();
    const text = $('text').value.trim();
    if (!text || !current) return;
    $('text').value = '';
    drafts.delete(current);
    grow();
    const mid = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
    shown.add(mid);
    const hint = $('log').querySelector('.sys');
    if (hint) hint.remove();
    deliver(current, bubble('s', text, now()), text, mid);
    $('text').focus();
  });
  async function deliver(id, node, text, mid) {
    node.classList.add('wait');
    const r = await api('send', { id, text, mid });
    node.classList.remove('wait');
    if (r.ok) { schedule(500); return; }
    const again = el('button', { className: 'retry', type: 'button', textContent: `Not sent: ${r.error}. Try again` });
    again.addEventListener('click', () => { again.remove(); deliver(id, node, text, mid); });
    node.after(again);
  }
  $('quick').append(...QUICK.map(q => {
    const b = el('button', { type: 'button', textContent: q });
    b.addEventListener('click', () => { $('text').value = q; drafts.set(current, q); grow(); $('text').focus(); });
    return b;
  }));

  // ---------- refreshing ----------
  // Push alerts refresh the app at once, so polling can be slow; it slows further when nobody is using the app.
  let timer = 0, lastActive = Date.now(), ticks = 0, loading = false, signedIn = false;
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(refresh, ms); }
  async function refresh() {
    if (!signedIn || document.hidden || loading) return;
    loading = true;
    if (current) await loadChat();
    if (!current || ticks++ % 3 === 0) await loadList();
    loading = false;
    const idle = Date.now() - lastActive > 120e3;
    schedule(idle ? 30e3 : current ? 4e3 : 8e3);
  }
  ['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => {
    const idle = Date.now() - lastActive > 120e3;
    lastActive = Date.now();
    if (idle && signedIn) schedule(0);
  }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && signedIn) { lastActive = Date.now(); schedule(0); } });
  addEventListener('online', () => { if (signedIn) schedule(0); });

  // ---------- alerts ----------
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  let reg = null, sub = null;
  const wantArrivals = () => { try { return localStorage.getItem('desk-arrivals') !== '0'; } catch { return true; } };

  const toBytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const sameKey = (a, b) => { const x = new Uint8Array(a || []); return x.length === b.length && x.every((v, i) => v === b[i]); };

  /** Registers this device for alerts (again on every start, in case the server lost or replaced it). */
  async function register() {
    const k = await api('key');
    if (!k.ok) throw new Error(k.error);
    const key = toBytes(k.key);
    sub = await reg.pushManager.getSubscription();
    if (sub && !sameKey(sub.options.applicationServerKey, key)) { await sub.unsubscribe(); sub = null; }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const r = await api('subscribe', { sub: sub.toJSON(), arrivals: wantArrivals() });
    if (!r.ok) throw new Error(r.error);
  }
  async function startAlerts() {
    if (!canPush) return drawAlerts();
    try {
      reg = await navigator.serviceWorker.register('/desk/sw.js', { scope: '/desk/' });
      await navigator.serviceWorker.ready;
      sub = await reg.pushManager.getSubscription();
      if (sub && Notification.permission === 'granted') await register();
    } catch (e) { status(`Alerts could not be checked: ${e.message}`); }
    drawAlerts();
  }
  async function turnOn() {
    status('');
    try {
      if (await Notification.requestPermission() !== 'granted') return drawAlerts();
      reg = reg || await navigator.serviceWorker.ready;
      await register();
      status('Alerts are on.');
    } catch (e) { sub = null; status(`Alerts could not be turned on: ${e.message}`); }
    drawAlerts();
  }
  async function turnOff() {
    if (sub) { await api('unsubscribe', { endpoint: sub.endpoint }); await sub.unsubscribe().catch(() => {}); sub = null; }
    status('Alerts are off on this device.');
    drawAlerts();
  }
  const status = t => { $('settings-status').textContent = t; };

  function drawAlerts() {
    const on = !!sub && Notification.permission === 'granted';
    const denied = canPush && Notification.permission === 'denied';
    const why = !canPush
      ? (ios && !standalone ? 'To get alerts on this iPhone or iPad: tap Share, then Add to Home Screen, and open Live Desk from the home screen.' : 'This browser cannot show alerts. Use Chrome on Android, or the home screen app on iPhone.')
      : denied ? 'Alerts are blocked for this app. Allow notifications in your browser or phone settings, then open it again.'
        : on ? 'Alerts are on.' : 'Alerts are off.';
    $('alert-state').textContent = why;
    $('alerts-on').hidden = !canPush || on || denied;
    for (const id of ['alerts-off', 'alerts-test', 'arrivals-row', 'arrivals-hint']) $(id).hidden = !on;
    $('arrivals').checked = wantArrivals();
    const n = $('alert-notice');
    n.hidden = on;
    if (!on) {
      const kids = [el('span', { textContent: canPush && !denied ? 'Turn on alerts to hear from this device when a visitor arrives.' : why })];
      if (canPush && !denied) {
        const b = el('button', { type: 'button', className: 'primary', textContent: 'Turn on alerts' });
        b.addEventListener('click', turnOn);
        kids.push(b);
      }
      n.replaceChildren(...kids);
    }
  }
  $('alerts-on').addEventListener('click', turnOn);
  $('alerts-off').addEventListener('click', turnOff);
  $('alerts-test').addEventListener('click', async () => {
    const r = await api('test', { endpoint: sub.endpoint });
    status(r.ok ? 'Test alert sent.' : r.error);
  });
  $('arrivals').addEventListener('change', async () => {
    try { localStorage.setItem('desk-arrivals', $('arrivals').checked ? '1' : '0'); } catch { /* private mode */ }
    const r = await api('subscribe', { sub: sub.toJSON(), arrivals: $('arrivals').checked });
    status(r.ok ? ($('arrivals').checked ? 'You will be alerted when a visitor arrives.' : 'Arrival alerts are off. Messages still send an alert.') : r.error);
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => {
    if (!signedIn) return;
    if (e.data.open) openChat(e.data.open);
    if (e.data.refresh) { ticks = 0; schedule(0); }
  });

  // ---------- settings, install, sign-in ----------
  $('settings-open').addEventListener('click', () => { status(''); $('settings').showModal(); });
  $('settings-close').addEventListener('click', () => $('settings').close());
  $('settings').addEventListener('click', e => { if (e.target === $('settings')) $('settings').close(); });
  let installEvent = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; $('install').hidden = false; });
  addEventListener('appinstalled', () => { $('install').hidden = true; });
  $('install').addEventListener('click', () => { if (installEvent) installEvent.prompt(); $('install').hidden = true; });
  $('logout').addEventListener('click', async () => {
    const r = await api('logout', { endpoint: sub ? sub.endpoint : '' });
    if (!r.ok) return status(r.error);
    if (sub) { await sub.unsubscribe().catch(() => {}); sub = null; }
    $('settings').close();
    showLogin();
  });

  function showLogin() {
    signedIn = false;
    clearTimeout(timer);
    if ($('settings').open) $('settings').close();
    $('app').hidden = true;
    $('login').hidden = false;
    $('password').focus();
  }
  function showApp() {
    signedIn = true;
    $('login').hidden = true;
    $('app').hidden = false;
    fromHash();
    schedule(current ? 4e3 : 8e3);
    startAlerts();
  }
  $('login').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('login').querySelector('button');
    btn.disabled = true;
    const r = await api('login', { password: $('password').value });
    btn.disabled = false;
    $('login-error').hidden = !!r.ok;
    if (!r.ok) { $('login-error').textContent = r.error; return; }
    $('password').value = '';
    await loadList();
    showApp();
  });

  (async () => {
    const r = await api('list');
    if (r.ok) { skew = r.now - Date.now(); visitors = r.visitors; drawList(); showApp(); return; }
    if (!$('login').hidden) return; // 401: the sign-in form is already showing
    if (r.network) { showApp(); offline(r); return; }
    showLogin();
    $('login-error').textContent = r.error;
    $('login-error').hidden = false;
  })();
})();
