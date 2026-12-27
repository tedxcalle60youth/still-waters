// Restore (formerly Still Waters) offline cache. It stores the app's own files on the phone so it works with no signal.
// Only the app's own files are handled here; the optional weather request is never cached or logged.
const CACHE="still-waters-v23";
const FILES=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./apple-touch-icon.png",
  ...["march","one_leg","plank","burpee","pushup","squat","lunge_twist","superman","lateral_lunge"].map(m=>`./clips/${m}.mp4`)];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const req=e.request;if(req.method!=="GET"||new URL(req.url).origin!==location.origin)return;
  // The guide/ page is a separate Home Screen link: leave it to the network, or it would be saved as this app's own page.
  if(new URL(req.url).pathname.startsWith(new URL("./guide/",self.registration.scope).pathname))return;
  if(req.mode==="navigate"){
    // Try for a fresh copy (so updates arrive), but never wait more than 3 seconds: then use the saved copy.
    e.respondWith(new Promise(done=>{
      let settled=false;const fallback=()=>{if(!settled){settled=true;caches.match("./index.html").then(r=>done(r||fetch(req)))}};
      const t=setTimeout(fallback,3000);
      fetch(req).then(res=>{clearTimeout(t);if(res.ok){const c=res.clone();caches.open(CACHE).then(ca=>ca.put("./index.html",c))}if(!settled){settled=true;done(res)}}).catch(()=>{clearTimeout(t);fallback()});
    }));return;
  }
  // Videos: iPhones ask for parts of the file (a Range request), so answer from the saved copy with just that part.
  if(req.headers.get("range")&&new URL(req.url).pathname.includes("/clips/")){e.respondWith(caches.match(req,{ignoreSearch:true}).then(r=>r?rangeOf(r,req.headers.get("range")):fetch(req)));return}
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(r=>r||fetch(req).then(res=>{if(res.ok){const c=res.clone();caches.open(CACHE).then(ca=>ca.put(req,c))}return res})));
});
async function rangeOf(res,range){const buf=await res.arrayBuffer(),n=buf.byteLength,m=/bytes=(\d*)-(\d*)/.exec(range)||[];
  let a=m[1]===""||m[1]===undefined?NaN:+m[1],b=m[2]===""||m[2]===undefined?NaN:+m[2];
  if(isNaN(a)){a=Math.max(0,n-(isNaN(b)?n:b));b=n-1}else if(isNaN(b)||b>=n)b=n-1;
  if(a>=n)return new Response(null,{status:416,headers:{"Content-Range":`bytes */${n}`}});
  return new Response(buf.slice(a,b+1),{status:206,headers:{"Content-Type":"video/mp4","Content-Range":`bytes ${a}-${b}/${n}`,"Content-Length":String(b-a+1),"Accept-Ranges":"bytes"}})}
