// Offline support. Each build gets its own cache name, so a new version reaches phones on the next visit.
// Mushaf pages never change: cache first. Page and data files: network first, saved copy when offline.
// Recitation audio is streamed and is not cached.
const V = '{{BUILD}}';
const SHELL = ['./', 'index.html', 'manifest.webmanifest?v={{V}}', 'icon-192.png?v={{V}}', 'icon-512.png?v={{V}}',
  'apple-touch-icon.png?v={{V}}', 'logo.png?v={{V}}', 'qr.png?v={{V}}', 'video.js?v={{BUILD}}', 'daily.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open('shell-' + V).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => (k.startsWith('shell-') && k !== 'shell-' + V) || k === 'pages' || k === 'mushaf604').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// network first; on a weak signal give up after 3 s and use the saved copy
function netFirst(r, cacheName, key) {
  return caches.open(cacheName).then(async c => {
    const saved = await c.match(key || r);
    const net = fetch(r).then(res => { if (res.ok) c.put(key || r, res.clone()); return res; });
    if (!saved) return net;
    const slow = new Promise(ok => setTimeout(() => ok(saved), 3000));
    return Promise.race([net.catch(() => saved), slow]);
  });
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const same = u.origin === location.origin;
  // audio (adhan): leave to the browser, it asks for byte ranges that a cached copy cannot answer
  if (same && /\.(m4a|mp3)$/.test(u.pathname)) return;
  // the version check must always ask the server
  if (same && u.pathname.endsWith('/version.txt')) return;

  if (same && u.pathname.includes('/img/')) {
    e.respondWith(caches.open('mushaf604b').then(async c =>
      (await c.match(r)) || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; })));
    return;
  }
  // tafsir and search files: "حفظ المصحف" keeps them in the pages cache
  if (same && u.pathname.includes('/q/')) { e.respondWith(netFirst(r, 'mushaf604b')); return; }
  if (r.mode === 'navigate') { e.respondWith(netFirst(r, 'shell-' + V, 'index.html')); return; }
  if (same) { e.respondWith(netFirst(r, 'shell-' + V)); return; }

  // Google fonts: saved copy first
  if (u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com') {
    e.respondWith(caches.open('fonts').then(async c => (await c.match(r)) ||
      fetch(r).then(res => { c.put(r, res.clone()); return res; })));
  }
});

// tapping a notification opens the site on the right page
self.addEventListener('notificationclick', e => {
  e.notification.close();
  // the link is made full against the site's address (a bare '#/prayer' would open this worker's own file)
  const url = new URL((e.notification.data && e.notification.data.url) || '#/', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) { if (c.navigate) c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});

// a push from the server: shows the notification even when the site is closed
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'تنبيه', {
    body: d.body || '', icon: 'icon-192.png?v={{V}}', badge: 'icon-192.png?v={{V}}', tag: d.tag || 'push', data: { url: d.url || '#/' }
  }));
});
