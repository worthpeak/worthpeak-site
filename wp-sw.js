const cache='wp-portal-offline-v4'
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['./offline.html','./inter.woff2','./favicon-wp-192.png?v=cervo'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=='GET')return
 if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.match('./offline.html')))
 else if(/\/(inter\.woff2|favicon-wp-192\.png)$/.test(u.pathname))e.respondWith(caches.match(e.request).then(v=>v||fetch(e.request)))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const u=new URL(e.notification.data,self.registration.scope)
 if(u.origin===location.origin)e.waitUntil(self.clients.openWindow(u.href))
})
