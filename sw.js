// Gastos hormiga - service worker
// index.html: "network-first" -> con internet trae siempre la versión nueva; sin internet usa la guardada.
// Los demás archivos (íconos, manifest): se sirven desde caché y se refrescan en segundo plano.
// Ya NO hace falta cambiar la versión al editar index.html. Solo cámbiala si agregas/quitas archivos de la lista.
const V='hormiga-1.3';
const ARCHIVOS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./fb.js'];
const ESPERA_MS=3000; // si la red tarda más que esto, abre la versión guardada (y actualiza por detrás)

self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(ARCHIVOS)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});

self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);if(url.origin!==location.origin)return;
  const esPagina=req.mode==='navigate'||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/');
  if(esPagina){
    const red=fetch(url.pathname.endsWith('/')?url.href+'index.html':url.href,{cache:'no-cache'}).then(res=>{
      if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put('./index.html',c))}return res});
    e.waitUntil(red.catch(()=>{}));
    e.respondWith(new Promise(resolve=>{
      let listo=false;const fin=r=>{if(!listo&&r){listo=true;resolve(r)}};
      const deCache=()=>caches.match('./index.html');
      const t=setTimeout(()=>deCache().then(fin),ESPERA_MS);
      red.then(res=>{clearTimeout(t);fin(res)}).catch(()=>{clearTimeout(t);deCache().then(r=>fin(r||Response.error()))});
    }));
    return;
  }
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(cacheada=>{
    const red=fetch(req).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(req,c))}return res}).catch(()=>cacheada);
    return cacheada||red;
  }));
});
