// Śmieci przeniosły się do folderu smieci/ (ma własny sw.js).
// Ten plik zastępuje stary service worker z głównego adresu: usuwa jego pamięć
// podręczną (smieci-v1…v4) i wyrejestrowuje się. Nie obsługuje żadnych żądań.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>{e.waitUntil(
  caches.keys()
    .then(k=>Promise.all(k.filter(x=>/^smieci-v\d+$/.test(x)).map(x=>caches.delete(x))))
    .then(()=>self.registration.unregister())
)});
