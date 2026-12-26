// Hors ligne : on sert la copie gardée sur le téléphone, puis on la met à jour en arrière-plan.
const C='mybeercave-v1',F=['./','index.html','style.css','app.js','beers.js','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','fonts/passion-one-latin-400-normal.woff2','fonts/passion-one-latin-ext-400-normal.woff2','fonts/instrument-sans-latin-wght-normal.woff2','fonts/instrument-sans-latin-ext-wght-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('mybeercave-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(caches.open(C).then(async c=>{const g=await c.match(e.request,{ignoreSearch:true});const r=fetch(e.request).then(x=>{if(x.ok)c.put(e.request,x.clone());return x});if(g){e.waitUntil(r.catch(()=>{}));return g}return r}))});
