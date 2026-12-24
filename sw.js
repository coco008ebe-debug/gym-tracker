const CACHE='gym-v335-11.0.0.12',IMAGE_CACHE=CACHE+'-images',MAX_IMAGES=96;
const CORE=['./motion-install.css?v=1','./motion-install.js?v=1','./help.html','./motion-help-data.js?v=2','./motion-help.js?v=2','./motion-help.css?v=1','./motion-next.js?v=3','./motion-next.css?v=2','./motion-nutrition.js?v=1','./motion-intelligence.js?v=1','./readability-54.css?v=37','./readability-54.js?v=1','./legal/index.html','./legal/mentions-legales.html','./legal/confidentialite.html','./legal/cgu.html','./legal/contact.html','./privacy.js?v=11','./monetisation.js?v=49','./monetisation.css?v=18','./','./index.html','./style.css?v=154','./app.js?v=308','./avatar-lab.js?v=7','./gym-913-data.js?v=153','./gym-913.js?v=212','./gym-913.css?v=153','./gym-914.js?v=154','./gym-914.css?v=153','./gym-915.js?v=217','./gym-915.css?v=153','./gym-920.css?v=207','./gym-desktop-v3.css?v=217','./gym-desktop-v3.js?v=224','./motion.css?v=256','./boot.js?v=314','./motion-1097.js?v=210','./manifest.webmanifest','./manifest.webmanifest?v=187','./motion-icon.svg','./motion-icon-180.png','./motion-icon-192.png','./motion-icon-512.png','./images/nutrition/foods.svg'];
const coreURLs=new Set(CORE.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(async c=>{await c.addAll(CORE.map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'})));await self.skipWaiting()})));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gym-')&&x!==CACHE&&x!==IMAGE_CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
let imageWrite=Promise.resolve();
function storeImage(req,res){const copy=res.clone();imageWrite=imageWrite.catch(()=>{}).then(async()=>{let c=await caches.open(IMAGE_CACHE);let keys=await c.keys();if(!await c.match(req))await Promise.all(keys.slice(0,Math.max(0,keys.length-MAX_IMAGES+1)).map(k=>c.delete(k)));await c.put(req,copy)});return imageWrite.catch(()=>{})}
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url),image=u.hostname==='exercise-dataset.com'&&u.pathname.startsWith('/images/'),local=u.origin===location.origin&&u.href.startsWith(self.registration.scope);
 if(req.method!=='GET'||(!image&&!local)||req.headers.has('Authorization')||req.headers.has('Range'))return;
 if(image&&(u.origin!=='https://exercise-dataset.com'||req.destination!=='image'))return;
 if(local&&(/\/(?:auth(?:\.html)?\/?|auth-return\.js)$/i.test(u.pathname)||/\/(?:api|functions)\//.test(u.pathname)||
    ['token_hash','access_token','refresh_token','code','error_code','token'].some(k=>u.searchParams.has(k))))return;
 if(local&&(/\/auth\.html$|\/auth-return\.js$/.test(u.pathname)))return;
 if(image){e.respondWith((async()=>{try{let c=await caches.open(IMAGE_CACHE),old=await c.match(req);if(old)return old}catch{}let r=await fetch(req);if(r.type==='opaque'||(r.ok&&!/private|no-store/i.test(r.headers.get('cache-control')||'')))await storeImage(req,r);return r})());return}
 if(local&&!u.search&&/\/motion-film-v5\/part-\d{2}\.bin$/.test(u.pathname)){e.respondWith((async()=>{let c=await caches.open(CACHE),old=await c.match(req);if(old)return old;let r=await fetch(req);if(r.status===200&&!r.redirected&&!/private|no-store/i.test(r.headers.get('cache-control')||''))try{await c.put(req,r.clone())}catch{}return r})());return}
 if(req.mode==='navigate'&&u.pathname.endsWith('/help.html')){e.respondWith((async()=>{try{return await fetch(req,{cache:'no-store'})}catch{return (await caches.match(new URL('./help.html',self.registration.scope).href,{cacheName:CACHE}))||Response.error()}})());return}
 if(req.mode==='navigate'){e.respondWith((async()=>{try{let r=await fetch(req,{cache:'no-store'});return r}catch{if(u.pathname.startsWith('/legal/'))return await caches.match(new URL(u.pathname,location.origin).href,{cacheName:CACHE})||Response.error();return (await caches.match(new URL('./index.html',self.registration.scope).href,{cacheName:CACHE}))||Response.error()}})());return}
 if(coreURLs.has(u.href)){e.respondWith((async()=>{try{let c=await caches.open(CACHE),old=await c.match(req);if(old)return old}catch{}return fetch(req)})())}
});

/* Local notifications: only allow known internal destinations. */
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 const allowed=['home','program','nutrition','messages','sportCoach','stats','settings','ranks','friends','missions','updates'];
 const page=allowed.includes(e.notification.data?.page)?e.notification.data.page:'home';
 const url=new URL('./',self.registration.scope);url.searchParams.set('notification',page);const release=e.notification.data?.release;if(page==='updates'&&/^\d+\.\d+\.\d+(?:\.\d+)?$/.test(release||''))url.searchParams.set('release',release);
 e.waitUntil((async()=>{const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});const client=clients.find(c=>c.url.startsWith(self.registration.scope)&&typeof c.focus==='function');if(client){await client.focus();client.postMessage({type:'gym-notification-open',page,release:url.searchParams.get('release')});return}await self.clients.openWindow(url.href)})());
});

/* Incoming encrypted Web Push. No arbitrary URLs or HTML from the payload. */
self.addEventListener('push',e=>{
 const types={test:['MOTION fonctionne.','Notification Web Push distante.','settings'],t0:['Ta séance t’attend.','Ton entraînement commence bientôt.','program'],t1:['Ton entraînement.','Consulte ton programme du jour.','program'],n0:['Petit-déjeuner','Consulte ton journal si tu le souhaites.','nutrition'],n1:['Déjeuner','Consulte ton journal si tu le souhaites.','nutrition'],n2:['Dîner','Consulte ton journal si tu le souhaites.','nutrition'],n3:['Hydratation','Pense à boire régulièrement selon tes besoins.','nutrition']};
 let p={};try{p=e.data?.json()||{}}catch{}const type=Object.hasOwn(types,p.id)?p.id:'',entry=types[type]||['Gym Tracker','Ouvre Gym Tracker pour consulter les détails.','home'];const hide=p.privacy!==false&&type!=='test';
 const u=new URL('./',self.registration.scope);u.searchParams.set('notification',entry[2]);
 e.waitUntil(self.registration.showNotification(hide?'Gym Tracker':entry[0],{body:hide?'Ouvre Gym Tracker pour consulter les détails.':entry[1],icon:new URL('./motion-icon-192.png',self.registration.scope).href,tag:'gym-remote-'+String(p.job||type||Date.now()).slice(0,80),silent:p.sound===false,data:{page:entry[2],url:u.href}}));
});
