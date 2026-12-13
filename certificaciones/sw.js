'use strict';
const CACHE='rns-shell-1.2-label';
const SHELL=['index.html','actualizar.html','style.css?v=6','core.js?v=9','pdf.js?v=10','pdf-lib.min.js?v=6','luma.js?v=10','campos-cert.js?v=6','certificacion.js?v=10','app.js?v=9','certificacion-01-22.pdf?v=6','luma-4375.011.pdf?v=6','luma-4375.012.pdf?v=6','manifest.webmanifest','icon-192.png','icon-512.png'];
const scope=self.registration.scope;
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(
   SHELL.map(path=>new Request(new URL(path,scope),{cache:'reload'}))
 )).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(
   keys.filter(key=>key.startsWith('rns-shell-')&&key!==CACHE).map(key=>caches.delete(key))
 )).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 const url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==location.origin)return;
 if(request.mode==='navigate'&&['./','index.html','actualizar','actualizar.html'].some(path=>new URL(path,scope).pathname===url.pathname)){
   event.respondWith(fetch(request,{cache:'no-cache'}).catch(async()=>{
     const cache=await caches.open(CACHE);
     return (await cache.match(new URL('index.html',scope)))||Response.error();
   }));
   return;
 }
 if(SHELL.some(path=>new URL(path,scope).href===url.href)){
   event.respondWith(caches.open(CACHE).then(cache=>cache.match(request)).then(hit=>hit||fetch(request)));
 }
});
