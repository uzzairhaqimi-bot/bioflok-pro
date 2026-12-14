/* Bioflok Pro — service worker app telefon (P3)
   1. Simpan fail app dalam telefon supaya app terbuka laju.
   2. Terima notifikasi (Firebase Cloud Messaging) dan paparkan di telefon — termasuk ketika app sedang dibuka.
   3. Tekan notifikasi → buka app. */
const VERSI = 'bioflok-p3-1';
const ASET = ['./', './index.html', './config.js', './manifest.webmanifest', './ikon-192.png', './ikon-512.png', './apple-touch-icon.png', './ikon-lencana.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(ASET)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n !== VERSI).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Halaman & config.js: internet dahulu (supaya perubahan terus digunakan), simpanan jika tiada internet.
// Ikon & manifest: simpanan dahulu.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const statik = /\.(png|webmanifest)$/.test(url.pathname);
  if (statik) {
    e.respondWith(caches.match(req).then(r => r || fetch(req)));
    return;
  }
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const salin = res.clone(); caches.open(VERSI).then(c => c.put(req, salin)); }
    return res;
  }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
});

self.addEventListener('push', e => {
  let d = {};
  try {
    const p = e.data ? e.data.json() : {};
    d = Object.assign({}, p.notification ? { tajuk: p.notification.title, isi: p.notification.body } : {}, p.data || {});
  } catch (x) {
    d = { tajuk: 'Bioflok Pro', isi: e.data ? e.data.text() : '' };
  }
  const wajib = d.wajib === '1';
  e.waitUntil(self.registration.showNotification(d.tajuk || 'Bioflok Pro', {
    body: d.isi || '',
    icon: d.ikon || './ikon-192.png',
    badge: d.lencana || './ikon-lencana.png',
    tag: d.tag || undefined,
    renotify: Boolean(d.tag),
    requireInteraction: wajib,
    vibrate: wajib ? [200, 100, 200, 100, 300] : [120],
    data: { pautan: d.pautan || self.registration.scope }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const pautan = (e.notification.data && e.notification.data.pautan) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(senarai => {
    const ada = senarai.find(c => c.url.startsWith(self.registration.scope));
    if (ada) return ada.focus();
    return self.clients.openWindow(pautan);
  }));
});
