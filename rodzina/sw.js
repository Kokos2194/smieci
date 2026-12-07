// Rodzina: działanie offline, powiadomienia push i plakietka na ikonie.
const C='rodzina-v1',FILES='rodzina-files';
const ASSETS=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png','badge-72.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
// remove only this app's old caches (smieci-*, usterki-* … belong to the other apps)
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('rodzina-')&&x!==C&&x!==FILES).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(u.pathname.endsWith('/api.php')){
    // attachments never change under the same id: keep them for offline viewing
    if(u.searchParams.get('a')==='file')e.respondWith(caches.open(FILES).then(c=>c.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));
    return;
  }
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})
    .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))));
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(x){d={title:'Rodzina',body:e.data?e.data.text():''}}
  const jobs=[self.registration.showNotification(d.title||'Rodzina',{body:d.body||'',tag:d.tag||undefined,renotify:!!d.tag,icon:'icon-192.png',badge:'badge-72.png',data:{url:d.url||'./'}})];
  if(typeof d.badge==='number'&&self.navigator.setAppBadge)jobs.push((d.badge?self.navigator.setAppBadge(d.badge):self.navigator.clearAppBadge()).catch(()=>{}));
  jobs.push(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>cs.forEach(c=>c.postMessage({type:'push'}))));
  e.waitUntil(Promise.all(jobs));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope);
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    const c=cs.find(x=>x.url.startsWith(self.registration.scope));
    if(c){c.postMessage({type:'open',hash:url.hash.slice(1)});return c.focus()}
    return self.clients.openWindow(url.href);
  }));
});
