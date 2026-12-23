/* PompierNote : garde le site sur l’appareil pour l’ouvrir sans réseau (horaire et présences sur le terrain).
   Les fichiers passent par le réseau quand il est là (toujours la dernière version) ; sans réseau, la copie gardée sert.
   La base elle-même garde ses données sur l’appareil (site/firebase.js) et envoie les modifications au retour du réseau. */
const COPIE='pompiernote-v7';
const FICHIERS=['./','./index.html','./demo.html','./config.js','./site/connexion.js','./site/firebase.js','./demo/connexion-demo.js','./demo/donnees.js','./site/logo.svg','./site/embleme.svg','./site/embleme-blanc.svg','./site/icone-180.png',
  './site/app.css','./site/app.js','./site/lib/qrcode.min.js','./site/lib/jsQR.min.js','./site/en.js','./site/manifest.webmanifest','./site/icone-192.png','./site/icone-512.png','./site/icone-maskable-512.png','./site/polices/polices.css',
  './site/polices/inter-latin.woff2','./site/polices/inter-latin-ext.woff2','./site/polices/barlow-400-latin.woff2','./site/polices/barlow-400-latin-ext.woff2',
  './site/polices/barlow-500-latin.woff2','./site/polices/barlow-500-latin-ext.woff2','./site/polices/barlow-600-latin.woff2','./site/polices/barlow-600-latin-ext.woff2',
  './site/polices/barlow-700-latin.woff2','./site/polices/barlow-700-latin-ext.woff2','./site/polices/barlow-condensed-600-latin.woff2','./site/polices/barlow-condensed-600-latin-ext.woff2',
  './site/polices/barlow-condensed-700-latin.woff2','./site/polices/barlow-condensed-700-latin-ext.woff2'];
const EXTERNES=/^https:\/\/www\.gstatic\.com\/firebasejs\//;
/* Les modules présents (rempli par outils/construire.js) : un fichier peut manquer, le reste est gardé quand même */
const OPTIONS=[];
self.addEventListener('install',e=>{e.waitUntil(caches.open(COPIE).then(c=>Promise.all([c.addAll(FICHIERS),...OPTIONS.map(f=>c.add(f).catch(()=>{}))])).catch(()=>{}).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==COPIE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
/* site/app.js?v=… : une seule version gardée par fichier ; sans réseau, la version exacte que la page
   demande, sinon la dernière gardée (ou celle de l’installation) */
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET') return;
  const u=new URL(r.url);
  if(u.origin!==self.location.origin&&!EXTERNES.test(r.url)) return;
  e.respondWith(fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const c=res.clone();caches.open(COPIE).then(x=>Promise.resolve(u.searchParams.has('v')&&x.delete(r,{ignoreSearch:true})).then(()=>x.put(r,c)));}return res;})
    .catch(()=>caches.match(r).then(m=>m||caches.match(r,{ignoreSearch:true})).then(m=>m||(r.mode==='navigate'?caches.match('./index.html'):null)).then(m=>m||Response.error())));
});
