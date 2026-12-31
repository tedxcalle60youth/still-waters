// Restore (formerly Still Waters) offline cache. It stores the app's own files on the phone so it works with no signal.
// Only the app's own files are handled here; the optional weather request is never cached or logged.
const CACHE="still-waters-v30";
const FILES=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./apple-touch-icon.png",
  ...["10-minutes.mp3", "20-minutes.mp3", "30-minutes.mp3", "40-minutes.mp3", "50-minutes.mp3", "60-minutes.mp3", "air-squats.mp3", "backward-lunges.mp3", "bird-dog.mp3", "brisk-walk.mp3", "burpees-no-push-up.mp3", "burpees-with-a-push-up.mp3", "chair-sit-to-stand.mp3", "counter-push-ups.mp3", "deep-squat-press.mp3", "dip-and-press.mp3", "easy-pace-talk-but-not-sing.mp3", "get-ready-next.mp3", "go.mp3", "halfway-turn-around-and-head-back.mp3", "hamstring-stretch.mp3", "hang-snatch-pull-through.mp3", "hard.mp3", "high-knees.mp3", "hip-hinge-romanian-deadlift.mp3", "jog-in-place.mp3", "jumping-jacks.mp3", "lunge-reach-and-twist.mp3", "march-in-place.mp3", "mountain-climbers.mp3", "one-leg-stand.mp3", "over-and-under.mp3", "overhead-backward-lunge-and-twist.mp3", "overhead-side-lunges.mp3", "overhead-squats.mp3", "pike-push-ups.mp3", "plank-reach-under-and-twist.mp3", "plank.mp3", "pulse-check.mp3", "push-press.mp3", "push-up-with-a-twist.mp3", "push-ups.mp3", "rest-next.mp3", "side-lunge-and-reach.mp3", "side-plank.mp3", "sit-to-the-floor-and-stand.mp3", "slow-breathing.mp3", "squat-clean.mp3", "squat-jumps.mp3", "squat-to-reach.mp3", "step-back-burpees.mp3", "step-jacks.mp3", "superman.mp3", "well-done.mp3"].map(m=>`./clips/${m}.mp4`),
  "./voice/manifest.json",...["10-minutes.mp3", "20-minutes.mp3", "30-minutes.mp3", "40-minutes.mp3", "50-minutes.mp3", "60-minutes.mp3", "air-squats.mp3", "backward-lunges.mp3", "bird-dog.mp3", "brisk-walk.mp3", "burpees-no-push-up.mp3", "burpees-with-a-push-up.mp3", "chair-sit-to-stand.mp3", "counter-push-ups.mp3", "deep-squat-press.mp3", "dip-and-press.mp3", "easy-pace-talk-but-not-sing.mp3", "get-ready-next.mp3", "go.mp3", "halfway-turn-around-and-head-back.mp3", "hamstring-stretch.mp3", "hard.mp3", "high-knees.mp3", "hip-hinge-romanian-deadlift.mp3", "jog-in-place.mp3", "jumping-jacks.mp3", "lunge-reach-and-twist.mp3", "march-in-place.mp3", "mountain-climbers.mp3", "one-leg-stand.mp3", "over-and-under.mp3", "overhead-backward-lunge-and-twist.mp3", "overhead-side-lunges.mp3", "overhead-squats.mp3", "pike-push-ups.mp3", "plank-reach-under-and-twist.mp3", "plank.mp3", "pulse-check.mp3", "push-up-with-a-twist.mp3", "push-ups.mp3", "rest-next.mp3", "side-lunge-and-reach.mp3", "side-plank.mp3", "sit-to-the-floor-and-stand.mp3", "slow-breathing.mp3", "squat-jumps.mp3", "squat-to-reach.mp3", "step-back-burpees.mp3", "step-jacks.mp3", "superman.mp3", "well-done.mp3"].map(f=>`./voice/${f}`)];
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
