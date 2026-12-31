/* Felix Kids Club Service Worker: Offline-Cache + Push-Anzeige.
   Push-Versand braucht einen Server mit VAPID-Privatschluessel. */
var CACHE="felix-club-v100";
var ASSETS=["./","index.html","styles.css?v=100","app.js?v=100","config.js?v=100","manifest.webmanifest","felix-logo.png","icon-v10-192.png","icon-v10-512.png","icon-v10-maskable-512.png","apple-touch-icon-v10.png","favicon-v10.png"];
self.addEventListener("install",function(e){
 e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(ASSETS);}).then(function(){return self.skipWaiting();}));
});
self.addEventListener("activate",function(e){
 e.waitUntil(caches.keys().then(function(keys){
  return Promise.all(keys.map(function(k){return k===CACHE?null:caches.delete(k);}));
 }).then(function(){return self.clients.claim();}));
});
self.addEventListener("fetch",function(e){
 if(e.request.method!=="GET")return;
 var url=new URL(e.request.url);
 if(url.origin!==self.location.origin)return;
 /* Offline: App-Shell aus Cache sofort anzeigen, im Hintergrund aktualisieren.
    Supabase-Daten (andere Domain) werden NICHT lokal gespeichert (Datenschutz). */
 /* App-Dateien: erst Netzwerk (neue Version sofort, kein Neustart),
    Cache nur als Offline-Ersatz. Bilder: Cache zuerst. */
 var isAppFile=e.request.mode==="navigate"||/\/(index\.html|app\.js|styles\.css|config\.js|sw\.js|manifest\.webmanifest)(\?|$)/.test(url.pathname+url.search)||url.pathname.endsWith("/");
 if(isAppFile){
  e.respondWith(fetch(e.request).then(function(res){
   if(res&&res.ok){var copy=res.clone();
    caches.open(CACHE).then(function(c){c.put(e.request,copy);});}
   return res;
  }).catch(function(){
   return caches.match(e.request,{ignoreSearch:true}).then(function(cached){
    return cached||caches.match("index.html");
   });
  }));
  return;
 }
 e.respondWith(
  caches.match(e.request,{ignoreSearch:true}).then(function(cached){
   var network=fetch(e.request).then(function(res){
    if(res&&res.ok){var copy=res.clone();
     caches.open(CACHE).then(function(c){c.put(e.request,copy);});}
    return res;
   }).catch(function(){
    return cached||caches.match("index.html");
   });
   return cached||network;
  })
 );
});
self.addEventListener("push",function(e){
 var data={title:"Felix Kids Club",body:"Neue Nachricht im Felix Kids Club."};
 try{if(e.data)data=Object.assign(data,e.data.json());}catch(err){if(e.data)data.body=e.data.text();}
 e.waitUntil(self.registration.showNotification(data.title,{
  body:data.body,icon:"icon-v10-192.png",badge:"icon-v10-192.png",tag:data.tag||"felix-push",
  data:{url:data.url||"./"}
 }));
});
self.addEventListener("notificationclick",function(e){
 e.notification.close();
 var target=(e.notification.data&&e.notification.data.url)||"./";
 e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(function(list){
  for(var i=0;i<list.length;i++){if("focus" in list[i])return list[i].focus();}
  return clients.openWindow(target);
 }));
});
