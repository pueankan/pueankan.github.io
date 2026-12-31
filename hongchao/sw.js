const V='hc-4a400f572f',S=["/","/app.85218a8f81.css","/app.aab2122079.js","/bill.8894cfce79.js","/icon.svg","/icon-180.png","/manifest.webmanifest"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>Promise.all(S.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
if(e.request.mode==='navigate'){e.respondWith(new Promise(r=>{let d=0;const f=x=>{if(!d&&x){d=1;r(x)}};const t=setTimeout(()=>caches.match('/').then(f),3500);fetch(e.request).then(x=>{clearTimeout(t);if(x.ok){f(x)}else caches.match('/').then(c=>f(c||x))}).catch(()=>caches.match('/').then(c=>f(c||Response.error())))}));return}
e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request)))});
