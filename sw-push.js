const cacheName='bk-VERSION'
const assets=/*FILES*/[]
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith('bk-')&&n!==cacheName).map(n=>caches.delete(n)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/api/'))return
 if(req.mode==='navigate')event.respondWith(fetch(req).catch(()=>caches.match('/index.html')))
 else if(assets.includes(url.pathname))event.respondWith(caches.match(url.pathname).then(r=>r||fetch(req)))
})
self.addEventListener('push',event=>{
 const {title,body}=event.data.json()
 event.waitUntil(self.registration.showNotification(title,{body,icon:'/icon-192.png',badge:'/icon-192.png'}))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>list[0]?.focus()||self.clients.openWindow('/')))
})
