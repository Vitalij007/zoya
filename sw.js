// Тримає копію файлів сайту, щоб ZOYA відкривалася без інтернету. Задач тут немає.
const CACHE='zoya-v14',FILES=['./','index.html','app.js','cloud.js','config.js','firebase.js','daisy.css','fonts.css','manifest.webmanifest','logo-192.png','favicon.ico'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('zoya-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(async()=>await caches.match(e.request,{ignoreSearch:true})||Response.error()))});
