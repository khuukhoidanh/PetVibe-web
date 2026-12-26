// Lets the app open without a network. Pages come from the network first, so
// a new release shows up at once. Built files have a hash in their name.
const name='mi-oi-1';
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(name),page=await fetch('./',{cache:'reload'});
  const files=[...(await page.clone().text()).matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(m=>m[1]);
  await cache.put('./',page);
  await cache.addAll([...new Set(files)]);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('mi-oi-') && key!==name)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const {request}=event;
  if(request.method!=='GET' || new URL(request.url).origin!==location.origin)return;
  event.respondWith((async()=>{
    const cache=await caches.open(name);
    if(request.mode==='navigate'){
      try{
        const page=await fetch(request);
        if(page.ok)await cache.put('./',page.clone());
        return page;
      }catch{return await cache.match('./',{ignoreVary:true})||Response.error()}
    }
    // Some hosts vary by Origin, which module scripts send and the install didn't.
    const saved=await cache.match(request,{ignoreVary:true});
    if(saved)return saved;
    const response=await fetch(request);
    if(response.ok)await cache.put(request,response.clone());
    return response;
  })());
});
