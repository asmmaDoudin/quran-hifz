// Offline support: the app and its fonts are cached; recitation audio streams live.
const CACHE = 'quran-hifz-v2';
const CORE = ['./', './index.html', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Audio: always from the network (range requests), never cached here.
  if (/everyayah\.com|islamic\.network/.test(url.host)) return;
  const sameOrigin = url.origin === self.location.origin;
  const fonts = /fonts\.(googleapis|gstatic)\.com/.test(url.host);
  if (!sameOrigin && !fonts) return;
  // Urdu translation audio: straight from the network too (iPhone audio needs untouched range requests).
  if (sameOrigin && /\/urdu\/.*\.mp3$/.test(url.pathname)) return;
  // Network first for the app itself (so updates arrive), cache as fallback offline.
  e.respondWith(
    // no-cache: always check GitHub for a newer copy, so updates show on the next open
    fetch(e.request, sameOrigin ? { cache: 'no-cache' } : {}).then(res => {
      if (res && (res.status === 200 || res.type === 'opaque')) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
