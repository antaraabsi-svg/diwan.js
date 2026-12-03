const V='ref-3.5.0';
const FILES=['./','./index.html','./manifest.webmanifest','./icon.webp','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png','./favicon.ico','./intro.mp4','./status.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>fetch(f,{cache:'reload'}).then(r=>{if(r.ok)return c.put(f,r)}).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  if(self.registration.navigationPreload)try{await self.registration.navigationPreload.disable()}catch(_){}
  const ks=await caches.keys();await Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)));
  await self.clients.claim()})())});
async function ranged(req,res){
  const m=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||'');
  const buf=await res.arrayBuffer(),n=buf.byteLength;
  let s=m&&m[1]?+m[1]:0,t=m&&m[2]?+m[2]:n-1;if(t>=n)t=n-1;
  return new Response(buf.slice(s,t+1),{status:206,statusText:'Partial Content',headers:{'Content-Type':res.headers.get('Content-Type')||'video/mp4','Content-Range':'bytes '+s+'-'+t+'/'+n,'Content-Length':String(t-s+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const rq=e.request,u=new URL(rq.url);
  if(rq.method!=='GET'||u.origin!==location.origin||/version\.json$/.test(u.pathname))return;
  e.respondWith((async()=>{
    const c=await caches.open(V);
    const key=rq.mode==='navigate'?'./index.html':rq;
    const hit=await c.match(key,{ignoreSearch:rq.mode==='navigate'});
    if(/\.mp4$/.test(u.pathname)){
      if(hit)return rq.headers.get('range')?ranged(rq,hit):hit;
      try{return await fetch(rq)}catch(_){return Response.error()}
    }
    const net=fetch(rq).then(r=>{if(r&&r.ok){c.put(rq.mode==='navigate'?'./index.html':rq,r.clone())}return r}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}
    const r=await net;
    if(r)return r;
    if(rq.mode==='navigate')return (await c.match('./index.html'))||Response.error();
    return Response.error();
  })());
});
