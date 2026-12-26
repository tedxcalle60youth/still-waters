// Restore (formerly Still Waters) offline cache. It stores the app's own files on the phone so it works with no signal.
// Only the app's own files are handled here; the optional weather request is never cached or logged.
const CACHE="still-waters-v7";
const FILES=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const req=e.request;if(req.method!=="GET"||new URL(req.url).origin!==location.origin)return;
  if(req.mode==="navigate"){
    // Try for a fresh copy (so updates arrive), but never wait more than 3 seconds: then use the saved copy.
    e.respondWith(new Promise(done=>{
      let settled=false;const fallback=()=>{if(!settled){settled=true;caches.match("./index.html").then(r=>done(r||fetch(req)))}};
      const t=setTimeout(fallback,3000);
      fetch(req).then(res=>{clearTimeout(t);if(res.ok){const c=res.clone();caches.open(CACHE).then(ca=>ca.put("./index.html",c))}if(!settled){settled=true;done(res)}}).catch(()=>{clearTimeout(t);fallback()});
    }));return;
  }
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(r=>r||fetch(req).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(ca=>ca.put(req,c))}return res})));
});
