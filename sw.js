const C='pera-v5',A=['./','index.html','app.css','core.js','app.js','scan.js','manifest.json','icon-180.png','icon-512.png',...['figtree-latin-400','figtree-latin-500','figtree-latin-600','ibm-plex-mono-latin-400','ibm-plex-mono-latin-500'].map(f=>'vendor/fonts/'+f+'-normal.woff2')];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
// Network first, cache fallback; same-origin GETs only (vendor/ OCR files get cached the first time they load).
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin||e.request.method!=='GET')return;
e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))))});
