// Network first for the app's own files (so updates show up right away),
// falling back to the saved copy when offline. Fonts: saved copy first.
const C='leertimer-v14';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const own=new URL(req.url).origin===location.origin;
  if(own){
    e.respondWith((async()=>{
      const c=await caches.open(C);
      try{
        const net=fetch(new Request(req.url,{cache:'no-cache'}));
        const r=await Promise.race([net,new Promise((_,no)=>setTimeout(()=>no('timeout'),5000))]);
        if(r.ok)c.put(req,r.clone());
        return r;
      }catch(err){
        return (await c.match(req,{ignoreSearch:true}))||(await c.match('index.html'))||Response.error();
      }
    })());
  }else{
    e.respondWith(caches.open(C).then(async c=>{
      const hit=await c.match(req);
      if(hit)return hit;
      const r=await fetch(req);
      if(r.ok||r.type==='opaque')c.put(req,r.clone());
      return r;
    }));
  }
});
