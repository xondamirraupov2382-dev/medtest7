const CACHE='medtest-shell-v2';
const CORE=['./index.html','./manifest.json','./icon.svg'];
const REMOTE=[
 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js'
];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(CORE);
 // Cache optional document readers as opaque resources too, so PDF/DOCX import
 // can continue to work after the first successful online installation.
 await Promise.allSettled(REMOTE.map(async url=>{
   const req=new Request(url,{mode:'no-cors',cache:'reload'});
   const res=await fetch(req);
   if(res&& (res.ok||res.type==='opaque')) await cache.put(req,res);
 }));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith('medtest-')&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin===self.location.origin){
  event.respondWith((async()=>{
   const cached=await caches.match(req);
   if(cached)return cached;
   try{const res=await fetch(req);if(res.ok){const c=await caches.open(CACHE);c.put(req,res.clone())}return res}
   catch(e){if(req.mode==='navigate')return (await caches.match('./index.html'))||Response.error();return Response.error()}
  })());
 } else if(url.hostname==='cdnjs.cloudflare.com'){
  event.respondWith((async()=>{
   const cached=await caches.match(req);
   if(cached)return cached;
   try{const res=await fetch(req);if(res&&(res.ok||res.type==='opaque')){const c=await caches.open(CACHE);await c.put(req,res.clone())}return res}
   catch(e){return (await caches.match(req))||Response.error()}
  })());
 }
});
