// While the free server is waking up, show our own loading screen instead of the host's page.
const C='lucky-boot-1',KEEP=['/loading.html','/icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(KEEP)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  if(u.pathname==='/icon-192.png')return e.respondWith(caches.match('/icon-192.png').then(r=>r||fetch(e.request)));
  if(e.request.mode!=='navigate'||u.pathname!=='/')return;
  e.respondWith((async()=>{
    const net=fetch(e.request).then(r=>r.headers.get('x-lucky')?r:null).catch(()=>null);
    const r=await Promise.race([net,new Promise(ok=>setTimeout(()=>ok(null),3500))]);
    return r||await caches.match('/loading.html')||fetch(e.request);
  })());
});
