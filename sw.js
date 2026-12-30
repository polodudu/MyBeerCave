// En ligne : dernière version. Hors ligne ou réseau trop lent (4 s) : copie gardée sur le téléphone.
const C='mybeercave-v17',F=['./','index.html','style.css','app.js','beers.js','bars.js','manifest.webmanifest','icons/beer2-180.png','icons/beer2-192.png','icons/beer2-512.png','img/logo.webp','img/grain.webp','img/papier.webp','img/e-cave.webp','img/e-bars.webp','img/e-catalogue.webp','img/arche.webp','img/montant-g.webp','img/montant-d.webp','img/quimper.webp','img/benodet.webp','img/fouesnant.webp','img/penmarch.webp','img/ville.webp','fonts/risque-latin-400-normal.woff2','fonts/metamorphous-latin-400-normal.woff2','fonts/uncial-antiqua-latin-400-normal.woff2','fonts/metamorphous-latin-ext-400-normal.woff2','fonts/alegreya-latin-wght-normal.woff2','fonts/alegreya-latin-ext-wght-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('mybeercave-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const cle=u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname;
 e.respondWith(caches.open(C).then(async c=>{
  const reseau=fetch(u.href,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(cle,r.clone());return r});
  const copie=await c.match(cle);if(!copie)return reseau;
  e.waitUntil(reseau.catch(()=>{}));
  return Promise.race([reseau.then(r=>r.ok?r:copie),new Promise(r=>setTimeout(r,4000,copie))]).catch(()=>copie)}))});
