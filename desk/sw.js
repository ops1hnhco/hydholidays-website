// Service worker of the Live Desk app: shows push alerts and opens the right chat when one is tapped.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });

self.addEventListener('push', e => {
  let p = {};
  try { p = e.data.json(); } catch { /* show the default text */ }
  e.waitUntil((async () => {
    for (const c of await windows()) c.postMessage({ refresh: true });
    await self.registration.showNotification(p.title || 'Live Desk', {
      body: p.body || '', tag: p.tag || 'desk', renotify: true, icon: '/desk/icon-192.png', badge: '/desk/badge.png',
      data: { id: p.id || '' }, vibrate: p.kind === 'message' ? [200, 100, 200] : [120],
      actions: p.id ? [{ action: 'chat', title: p.kind === 'message' ? 'Reply' : 'Start chat' }] : [],
    });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const id = (e.notification.data || {}).id || '';
  e.waitUntil((async () => {
    const open = (await windows()).find(c => new URL(c.url).pathname.startsWith('/desk'));
    if (!open) return self.clients.openWindow(`/desk/${id ? `#${id}` : ''}`);
    await open.focus();
    if (id) open.postMessage({ open: id });
  })());
});
