// Przepisy: działanie bez zasięgu. Lista przepisów jest w IndexedDB, tu są pliki aplikacji i obejrzane zdjęcia.
const C = 'przepisy-v12', FOTO = 'przepisy-foto';
const ASSETS = ['./', 'index.html', 'app.js', 'ilosci.js', 'produkty.js', 'obrazki.js', 'pdf.js', 'tlo.svg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png',
  'vendor/figtree-latin.woff2', 'vendor/figtree-latin-ext.woff2', 'vendor/jspdf.js', 'vendor/figtree-pdf.ttf', 'vendor/figtree-pdf-bold.ttf'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(ASSETS.map(x => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// remove only this app's old caches
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('przepisy-') && x !== C && x !== FOTO).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (u.pathname.endsWith('/api.php')) {
    if (u.searchParams.get('a') !== 'photo') return; // recipes always come from the NAS
    // a photo never changes: once seen, it stays on the phone
    e.respondWith(caches.open(FOTO).then(c => c.match(r).then(m => m || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()).catch(() => {}); return res; }))));
    return;
  }
  // newest version when the NAS answers, the saved copy when it does not
  // no-cache: always ask the NAS, because the browser keeps files without an expiry date for days
  e.respondWith(fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache', credentials: 'same-origin' }).then(res => { if (res.ok && !u.search) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
