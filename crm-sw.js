/* Decorique CRM app shell. Only the CRM's own files are cached so the app opens fast and installs on
   phones; orders and everything else always come live from Supabase and are never stored here. */
var CACHE='decorique-crm-v4';
var SHELL=['admin.html','css/crm.css?v=4','js/crm/core.js?v=4','js/crm/v3.js?v=4','js/crm/catalogue.js?v=1','js/vendor/qrcode.js?v=1.4.4','img/seal.svg','img/crm-192.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL)}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n!==CACHE}).map(function(n){return caches.delete(n)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  var path=u.pathname.split('/').pop()+u.search;
  if(SHELL.indexOf(path)<0&&!/admin\.html$/.test(u.pathname))return;
  /* network first, so a new version shows at once; the cache is only for offline */
  e.respondWith(fetch(e.request).then(function(r){var c=r.clone();caches.open(CACHE).then(function(x){x.put(e.request,c)});return r}).catch(function(){return caches.match(e.request,{ignoreSearch:false}).then(function(m){return m||caches.match('admin.html')})}));
});
