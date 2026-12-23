/* ---------- Historique : qui a fait quoi, et quand ----------
   journal/<AAAA-MM-JJ>_<uid> : un document par personne et par jour ; chaque action est une entrée de « ev ».
   { jour, uid, ev:{ <clé>: { le, par, role, cat, txt, obj, ch?, nch?, col?, doc?, op?, ech?, seance?, date?, groupe? } } }
   Les règles (firestore.rules) n’acceptent que le document de la personne connectée (l’uid est dans son nom), et
   seulement des ajouts : personne, administration comprise, ne modifie ni n’efface une entrée. Seule l’administration lit.
   Les anciens documents AAAA-MM-JJ et AAAA-MM (un par jour ou par mois, partagés) se lisent encore.

   Ce qui s’y inscrit, pour tous les comptes (administration, enseignants, élèves, services incendie, candidats) :
   - les actions nommées (logEv) : séance annulée, candidature approuvée, sauvegarde restaurée… ;
   - toute écriture dans la base, toute seule (jrWrapDb) : création, modification (champ par champ, avant → après),
     suppression ; un résultat « échec » est marqué Échec ;
   - les échecs : écriture refusée ou impossible, lecture refusée, erreur dans la page, tentatives de connexion ratées
     (comptées sur l’appareil et inscrites à la connexion suivante) ;
   - les connexions et déconnexions (avec l’appareil), les exports de fichiers et les impressions.
   Une longue série d’écritures (restauration, exemples) devient une seule entrée qui les compte.
   Les écritures se regroupent : une seule écriture du journal par paquet d’actions ; les modifications successives d’un
   même document en quelques secondes n’en font qu’une. L’écriture du journal ne bloque ni ne fait échouer l’action.
   Limite : le journal est écrit par le navigateur ; quelqu’un qui contourne le site pourrait l’éviter (un journal
   impossible à contourner demanderait une fonction sur le serveur, Firebase Blaze). */
const JR={q:0,qn:0,qc:{},sys:0,out:{},idx:{},t:0,seen:new Map(),fail:new Map(),errs:new Set(),n:0,day:'',sub:null,subFor:'',hello:0};
const JR_MAX_JOUR=3000;
/* les écritures de ces collections arrivent souvent (réponses à un examen, scans) : on attend plus avant d’envoyer */
const JR_LENT=new Set(['ex-tentatives','presences-qr','presences-eleves']);
/* la messagerie est privée : l’historique note qu’un message est envoyé ou retiré, jamais son texte ni à qui (22-messagerie.js) */
/* sondages anonymes (22-sondages.js) : ni « a répondu » ni la réponse ne s’inscrivent, pour ne jamais les relier */
const JR_PRIVE=new Set(['sondages-repondu','sondages-reponses','conversations','messages','sst-evenements']);
const JR_ROLE={admin:'Administration',teacher:'Enseignant',student:'Élève','':'Sans compte'};
const JR_CAT={horaire:['info','Horaire'],aff:['warn','Affectations'],module:['k5','Modules'],formation:['k2','Formation'],
  notes:['exam','Notes et examens'],presences:['today','Présences'],eleves:['ok','Élèves et admissions'],comptes:['k6','Comptes et accès'],
  connexion:['info','Connexions'],params:['k4','Paramètres'],stock:['k3','Stock'],compta:['k1','Compta'],donnees:['bad','Données'],
  echec:['bad','Échecs et erreurs'],autre:['off','Autre']};
const JR_COL={cours:'horaire','profs-absents':'horaire',presences:'presences','presences-eleves':'presences','presences-personnel':'presences',
  'presences-qr':'presences',examens:'notes',evaluations:'notes','ex-tentatives':'notes',
  grilles:'formation',certificats:'formation','dossiers-enpq':'formation',questions:'formation','questions-cles':'formation','ex-blancs':'formation',
  'eval-photos':'formation',qualifs:'formation',condition:'formation',conversations:'autre',messages:'autre',stages:'formation','stage-heures':'formation',diplomes:'eleves',offres:'eleves',sondages:'formation','sondages-repondu':'formation','sondages-reponses':'formation','sondages-resultats':'formation','sst-evenements':'formation','sst-expositions':'formation',candidatures:'aff',remplacements:'aff',
  disponibilites:'aff',eleves:'eleves',groupes:'eleves',admissions:'eleves',consentements:'eleves','documents-signer':'eleves',signatures:'eleves',enseignants:'comptes','dossiers-personnel':'comptes',
  comptes:'comptes',profils:'comptes',demandes:'comptes','incidents-confidentialite':'comptes',config:'params',annonces:'params',
  archives:'donnees','archives-parts':'donnees'};
const jrColCat=c=>JR_COL[c]||(/^stock/.test(c)?'stock':/^compta/.test(c)?'compta':'autre');
const jrColLbl=c=>typeof sgLbl==='function'?sgLbl(c):c;
const sObj=s=>`${s.c.code?s.c.code+' ':''}${s.c.titre} · ${gName(s.grp)}, ${dayLabel(parse(s.date)).toLowerCase()}`;

/* ---- écrire ---- */
const jrUid=()=>(S.me&&S.me.id)||'anonyme';
function jrPush(ev,lent){
  if(!DB||S.archive) return;
  const now=new Date(), key=now.getTime().toString(36)+Math.random().toString(36).slice(2,5);
  JR.out[key]=Object.assign({le:now.toISOString(),par:whoAmI()||'Quelqu’un',role:S.role||''},ev);
  if(ev.col&&ev.doc&&ev.op==='update') JR.idx[ev.col+'/'+ev.doc]=key;
  clearTimeout(JR.t);JR.t=setTimeout(jrFlush,lent?8000:120);
  return key;
}
async function jrFlush(){
  clearTimeout(JR.t);JR.t=0;
  const out=JR.out, keys=Object.keys(out);JR.out={};JR.idx={};
  if(!keys.length||!DB) return;
  const jour=iso(new Date()), uid=jrUid(), ref=col('journal').doc(jour+'_'+uid);
  if(JR.day!==jour){JR.day=jour;JR.n=0;}
  if(JR.n>=JR_MAX_JOUR) return;
  JR.n+=keys.length;
  try{
    try{await ref.update({ev:out});}
    catch(e){
      /* le document du jour n’existe pas encore : on le crée (jamais d’écrasement d’un jour existant) */
      if(!e||(e.code!=='invalid_argument'&&e.code!=='not-found')) return;
      /* un enseignant ou un élève ne relit pas son journal (firestore.rules) : on tente la création, que les règles refusent si
         elle effaçait une entrée d’un jour existant */
      let deja=false;try{deja=(await ref.get()).exists;}catch(x){if(!x||x.code!=='invalid_argument') return;}
      if(!deja) await ref.set({jour,uid,ev:out});else await ref.update({ev:out});
    }
  }catch(e){}
}
/* une action nommée ; cat : une clé de JR_CAT ; s : la séance concernée (la ligne de l’historique l’ouvre) */
function logEv(cat,txt,obj,s,extra){
  const ev=Object.assign({cat,txt,obj:obj||''},extra||{});
  if(s){ev.seance=s.key;ev.date=s.date;ev.groupe=s.grp||'';}
  jrPush(ev);
  return Promise.resolve();
}
/* Écritures en série (restauration, exemples) : comptées, puis une seule entrée. Écritures automatiques (sans geste de
   la personne : synchronisation, réglages publics recopiés) : pas d’entrée. */
function jrQuiet(on,okMsg){
  if(on){JR.q++;return;}
  JR.q=Math.max(0,JR.q-1);
  if(JR.q||!JR.qn) return;
  const n=JR.qn, parts=Object.entries(JR.qc).sort((a,b)=>b[1]-a[1]).map(([c,k])=>jrColLbl(c)+' : '+k);
  JR.qn=0;JR.qc={};
  jrPush({cat:'donnees',txt:`a enregistré ${pl(n,'changement','changements')} d’un coup${okMsg?' ('+String(okMsg).slice(0,80)+')':''}`,obj:parts.slice(0,8).join(' · ')});
}
function jrSys(fn){JR.sys++;try{return fn();}finally{JR.sys--;}}

/* ---- le journal automatique : la base, enveloppée ---- */
const JR_SKIP=new Set(['journal']);
function jrWrapDb(db){
  if(!db||db.__jr) return db;
  const keep=(p,s)=>{try{if(s&&s.exists)JR.seen.set(p,s.data());else JR.seen.delete(p);}catch(e){}};
  const wDoc=r=>{
    if(!r||JR_SKIP.has(String(r.path).split('/')[0])) return r;
    return Object.assign({},r,{
      get:()=>r.get().then(s=>{keep(r.path,s);return s;}),
      onSnapshot:(cb,err)=>r.onSnapshot(s=>{keep(r.path,s);cb(s);},err),
      set:d=>jrRun('set',r,d),update:d=>jrRun('update',r,d),delete:()=>jrRun('delete',r)});
  };
  const wCol=c=>{
    if(!c||JR_SKIP.has(c.path)) return c;
    const rec=q=>{try{for(const d of q.docs)JR.seen.set(c.path+'/'+d.id,d.data());}catch(e){}return q;};
    return Object.assign({},c,{
      where:(...a)=>wCol(c.where(...a)),orderBy:(...a)=>wCol(c.orderBy(...a)),limit:n=>wCol(c.limit(n)),
      get:()=>c.get().then(rec),onSnapshot:(cb,err)=>c.onSnapshot(q=>{rec(q);cb(q);},err),doc:id=>wDoc(c.doc(id))});
  };
  /* le reste (inc…) se lit sur la base elle-même au moment de l’appel */
  const own={__jr:1,raw:db,doc:p=>wDoc(db.doc(p)),collection:p=>wCol(db.collection(p))};
  return new Proxy(db,{get:(t,k)=>k in own?own[k]:t[k],set:(t,k,v)=>{if(k in own)own[k]=v;else t[k]=v;return true;}});
}
async function jrRun(op,r,d){
  const before=JR.seen.get(r.path), quiet=JR.q>0, sys=JR.sys>0;
  let res;
  try{res=await (op==='delete'?r.delete():r[op](d));}
  catch(e){if(!sys)jrFailLater(op,r,e,before);throw e;}
  const t=JR.fail.get(r.path);if(t){clearTimeout(t);JR.fail.delete(r.path);}
  if(sys) return res;
  if(quiet){const c=r.path.split('/')[0];JR.qn++;JR.qc[c]=(JR.qc[c]||0)+1;return res;}
  try{jrAuto(op,r,d,before);}catch(e){}
  return res;
}
/* un échec attend un peu : une mise à jour refusée parce que le document n’existe pas encore est souvent suivie de sa
   création (upsert) ; si elle réussit, il n’y a pas d’échec à noter */
function jrFailLater(op,r,e,before){
  const p=r.path;clearTimeout(JR.fail.get(p));
  JR.fail.set(p,setTimeout(()=>{
    JR.fail.delete(p);
    const [c,id]=jrSplit(p), code=String(e&&e.code||'');
    const why={invalid_argument:'refusé : l’accès de ce compte ne le permet pas',unavailable:'réseau indisponible',quota_exceeded:'base de données pleine',
      revoked:'accès retiré','not-found':'document introuvable'}[code]||('erreur'+(code?' '+code:''));
    jrPush({cat:'echec',txt:`n’a pas pu ${op==='delete'?'supprimer':'enregistrer'} « ${jrDocName(c,id,before)} »`,obj:jrColLbl(c)+' · '+why,col:c,doc:id,op,ech:1});
  },1500));
}
const jrSplit=p=>{const a=String(p).split('/');return [a[0],a.slice(1).join('/')];};
const jrPlain=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v))&&!('__pn_inc__' in v);
/* les noms des personnes et des classes, pour lire « Alexandre Beaulieu » au lieu d’un identifiant */
function jrName(id){
  if(!id||typeof id!=='string') return '';
  for(const L of [S.data.eleves,S.data.enseignants,S.data.groupes,S.data.comptes]){const x=byId(L||[],id);if(x)return x.nom||x.titre||x.courriel||'';}
  return '';
}
function jrDocName(c,id,d){
  d=d||{};
  if(c==='cours'&&(d.code||d.titre)) return [d.code,d.titre].filter(Boolean).join(' ');
  const n=d.nom||[d.prenom,d.nomFamille].filter(Boolean).join(' ')||d.titre||d.libelle||d.code||d.courriel||jrName(d.eleve)||jrName(d.ref)||jrName(id)||jrName(String(id).split('_')[0]);
  return String(n||id).slice(0,80);
}
const JR_F={nom:'Nom',prenom:'Prénom',courriel:'Courriel',tel:'Téléphone',telephone:'Téléphone',cellulaire:'Cellulaire',role:'Rôle',ref:'Fiche liée',statut:'Statut',statuts:'Présence',note:'Note',
  notes:'Notes',pct:'Note (%)',resultats:'Résultat',reussi:'Réussi',annule:'Annulée',annulees:'Séances annulées',date:'Date',debut:'Début',fin:'Fin',
  salle:'Local',tch:'Enseignants',grp:'Classe',groupe:'Classe',eleve:'Élève',enseignant:'Enseignant',titre:'Titre',code:'Code',qte:'Quantité',
  quantite:'Quantité',prix:'Prix',montant:'Montant',sortie:'Sortie',expos:'Expositions',maj:'Mis à jour',actif:'Actif',photo:'Photo',sig:'Signature',
  score:'Score',corr:'Correction',reponses:'Réponses',heures:'Heures',maxH:'Heures maximales par semaine',jours:'Jours',creneaux:'Créneaux',groupes:'Classes',naissance:'Date de naissance',
  adresse:'Adresse',commentaire:'Commentaire',raison:'Raison',motif:'Motif',etat:'État',seuil:'Seuil',annee:'Année scolaire',modules:'Modules'};
const jrKey=k=>String(k).split('.').map(s=>JR_F[s]||jrName(s)||s).join(' › ').slice(0,90);
function jrVal(v){
  if(v===undefined||v===null||v==='') return '—';
  if(v===true) return 'oui';if(v===false) return 'non';
  if(typeof v==='object'&&!Array.isArray(v)&&'__pn_inc__' in v) return (v.__pn_inc__>=0?'+':'')+v.__pn_inc__;
  if(typeof v==='object'&&!Array.isArray(v)&&!jrPlain(v)) return '(calculé)';
  if(typeof v==='string'){
    if(/^data:image\//.test(v)) return '[photo]';
    if(v==='echec') return 'Échec';if(v==='reussi') return 'Réussi';
    if(/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(v)) return v.slice(0,16).replace('T',' ');
    return v.length>80?v.slice(0,77)+'…':v;
  }
  if(Array.isArray(v)&&v.every(x=>typeof x==='string')){const s=v.map(x=>jrName(x)||x).join(', ');return s.length>80?s.slice(0,77)+'…':s||'—';}
  let s;try{s=JSON.stringify(v);}catch(e){s=String(v);}
  return s.length>80?s.slice(0,77)+'…':s;
}
const jrGet=(o,path)=>path.reduce((x,k)=>x&&typeof x==='object'?x[k]:undefined,o);
function jrLeaves(o,pre,out,depth){
  for(const [k,v] of Object.entries(o||{})){
    if(v===undefined) continue;
    if(jrPlain(v)&&depth<4&&Object.keys(v).length) jrLeaves(v,[...pre,k],out,depth+1);else out.push([[...pre,k],v]);
  }
  return out;
}
/* un résultat « échec », un réussi à non : la ligne est marquée Échec */
function jrEchec(path,v){
  const k=path[path.length-1], ks=path.join('.');
  if(v==='echec'||v==='échec') return true;
  if(v===false&&/^(reussi|ok|passe)$/.test(k)) return true;
  return false;
}
function jrChanges(op,d,before){
  let leaves;
  if(op==='update') leaves=jrLeaves(d,[],[],0).map(([p,b])=>[p,jrGet(before,p),b]);
  else{
    const A=new Map(jrLeaves(before||{},[],[],0).map(([p,v])=>[p.join('.'),[p,v]])), B=jrLeaves(d||{},[],[],0);
    leaves=[];
    for(const [p,b] of B){const k=p.join('.'), a=A.has(k)?A.get(k)[1]:undefined;A.delete(k);leaves.push([p,a,b]);}
    if(before) for(const [p,a] of A.values()) leaves.push([p,a,null]);
  }
  const out=[];
  for(const [p,a,b] of leaves){
    if(JSON.stringify(a)===JSON.stringify(b===null?undefined:b)||(a===undefined&&b===null)) continue;
    if(p[p.length-1]==='maj'||p[p.length-1]==='motif') continue; // la raison d’un remplacement ou d’une absence peut être sensible
    out.push({k:jrKey(p.join('.')),a:jrVal(a),b:jrVal(b),...(jrEchec(p,b)?{e:1}:{})});
  }
  return out;
}
function jrAuto(op,r,d,before){
  const [c,id]=jrSplit(r.path), path=r.path;
  if(JR_PRIVE.has(c)){if(c==='messages'&&op!=='delete')jrPush({cat:jrColCat(c),txt:op==='set'?'a envoyé un message':'a retiré un message',obj:'Messagerie',col:c,doc:id,op},true);return;}
  if(op==='update'&&JR.idx[path]&&JR.out[JR.idx[path]]){
    /* même document, quelques instants plus tard : on complète l’entrée qui attend */
    const ev=JR.out[JR.idx[path]], ch=jrChanges(op,d,before);
    for(const x of ch){const y=(ev.ch||[]).find(z=>z.k===x.k);if(y){y.b=x.b;if(x.e)y.e=1;else delete y.e;}else{ev.ch=ev.ch||[];if(ev.ch.length<12)ev.ch.push(x);ev.nch=(ev.nch||0)+1;}}
    if(ch.some(x=>x.e)) ev.ech=1;
    return;
  }
  const ch=op==='delete'?[]:jrChanges(op,d,before);
  if(op!=='delete'&&before&&!ch.length) return;
  const name=jrDocName(c,id,op==='delete'?before:Object.assign({},before||{},jrPlain(d)?d:{}));
  const verb=op==='delete'?'a supprimé':op==='set'&&!before?'a créé':'a modifié';
  const ev={cat:jrColCat(c),txt:`${verb} « ${name} »`,obj:jrColLbl(c),col:c,doc:id,op};
  if(ch.length){ev.ch=ch.slice(0,12);ev.nch=ch.length;}
  if(ch.some(x=>x.e)) ev.ech=1;
  jrPush(ev,JR_LENT.has(c));
}

/* ---- connexions, erreurs, exports, impressions ---- */
function jrAppareil(){
  const u=navigator.userAgent||'';
  const app=/Edg\//.test(u)?'Edge':/OPR\//.test(u)?'Opera':/Firefox\//.test(u)?'Firefox':/Chrome\//.test(u)?'Chrome':/Safari\//.test(u)?'Safari':'navigateur';
  const sys=/iPhone|iPad/.test(u)?'iOS':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac OS/.test(u)?'macOS':/Linux/.test(u)?'Linux':'';
  return `${/Mobi|Android|iPhone/.test(u)?'Téléphone':/iPad|Tablet/.test(u)?'Tablette':'Ordinateur'} · ${app}${sys?' sur '+sys:''}${window.matchMedia&&matchMedia('(display-mode: standalone)').matches?' · application installée':''}`;
}
function jrHello(n){
  if(JR.hello||!DB||S.archive) return;
  if(!S.role&&(n||0)<8){setTimeout(()=>jrHello((n||0)+1),1000);return;}
  JR.hello=1;
  let ech=[];try{ech=JSON.parse(localStorage.getItem('pn-echecs-connexion')||'[]');localStorage.removeItem('pn-echecs-connexion');}catch(e){}
  if(Array.isArray(ech)&&ech.length){
    const qui=[...new Set(ech.map(x=>x.c).filter(Boolean))].join(', '), q=ech.map(x=>{const d=new Date(x.le);return isNaN(d)?'':`${dn(d)} ${fMonthS.format(d)} ${pad(d.getHours())} h ${pad(d.getMinutes())}`;}).filter(Boolean);
    jrPush({cat:'echec',txt:`a raté ${pl(ech.length,'tentative','tentatives')} de connexion sur cet appareil avant d’ouvrir sa session`,obj:(qui?'Courriel essayé : '+qui+' · ':'')+q.slice(-5).join(', '),ech:1});
  }
  let deja=false;try{deja=!!sessionStorage.getItem('pn-jr-co');sessionStorage.setItem('pn-jr-co','1');}catch(e){}
  if(!deja) jrPush({cat:'connexion',txt:'a ouvert une session',obj:jrAppareil()});
}
/* avant de se déconnecter : l’entrée part d’abord (une seconde et demie au plus) */
function jrBye(){
  if(!DB) return Promise.resolve();
  try{sessionStorage.removeItem('pn-jr-co');}catch(e){}
  jrPush({cat:'connexion',txt:'a fermé sa session',obj:jrAppareil()});
  return Promise.race([jrFlush(),new Promise(r=>setTimeout(r,1500))]);
}
function jrErr(m,f,l){
  if(!DB) return;
  m=String(m||'Erreur inconnue').slice(0,160);
  if(JR.errs.has(m)||JR.errs.size>=10) return;
  JR.errs.add(m);
  const src=f?String(f).split('/').pop().split('?')[0]:'';
  jrPush({cat:'echec',txt:'a rencontré une erreur dans la page'+(S.page?` « ${(typeof HEAD==='object'&&HEAD[S.page]&&HEAD[S.page][0])||S.page} »`:''),obj:m+(src?` (${src}${l?':'+l:''})`:''),ech:1});
}
/* une lecture refusée (onErr, 28-donnees.js) : une fois par sorte */
function jrReadFail(code){
  const k='lecture:'+code;if(JR.errs.has(k))return;JR.errs.add(k);
  jrPush({cat:'echec',txt:'n’a pas pu lire des données de l’école',obj:code==='invalid_argument'?'Lecture refusée par les règles d’accès':code==='quota_exceeded'?'Base de données à sa limite':'Erreur '+code,ech:1});
}
if(typeof window!=='undefined'){
  window.addEventListener('error',e=>{try{jrErr(e.message,e.filename,e.lineno);}catch(x){}});
  window.addEventListener('unhandledrejection',e=>{try{const r=e.reason;jrErr(r&&(r.message||r.code)||String(r));}catch(x){}});
  window.addEventListener('pagehide',()=>{try{jrFlush();}catch(x){}});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')try{jrFlush();}catch(x){}});
  window.addEventListener('beforeprint',()=>{try{if(DB)logEv('donnees','a imprimé une page',document.title||S.page||'');}catch(x){}});
}

/* ---- lire ---- */
function ensureJournal(){
  if(!DB) return;
  const d=['1','7','30','90','tout'].includes(S.pg.jd)?S.pg.jd:'7';
  if(JR.subFor===d&&JR.sub) return;
  if(JR.sub){try{if(typeof JR.sub==='function')JR.sub();}catch(e){}JR.sub=null;}
  JR.subFor=d;S.jrLoaded=false;
  let q=col('journal');
  if(d!=='tout') q=q.where('jour','>=',iso(addDays(new Date(),1-(+d))));
  try{JR.sub=q.onSnapshot(qs=>{LIVE().journal=qs.docs.map(x=>Object.assign({},x.data(),{id:x.id}));S.jrLoaded=true;schedule();},()=>{S.jrLoaded=true;schedule();})||(()=>{});}
  catch(e){S.jrLoaded=true;}
}
function jrAll(){
  const d=['1','7','30','90','tout'].includes(S.pg.jd)?S.pg.jd:'7', from=d==='tout'?'':iso(addDays(new Date(),1-(+d))), all=[];
  for(const doc of S.data.journal||[]) for(const [id,e] of Object.entries(doc.ev||{})){
    if(!e||!e.le||(from&&e.le.slice(0,10)<from)) continue;
    all.push(Object.assign({id,uid:doc.uid||''},e,{cat:JR_CAT[e.cat]?e.cat:'autre'}));
  }
  return all.sort((a,b)=>b.le.localeCompare(a.le));
}
const jrBad=e=>e.cat==='echec'||!!e.ech;
function jrFilter(all){
  const st=S.pg, f=st.jc||'', p=st.jp||'', r=st.jr, q=String(st.jq||'').trim().toLowerCase();
  return all.filter(e=>(!f||(f==='_echecs'?jrBad(e):e.cat===f))&&(!p||e.par===p)&&(r==null||r===''||(r==='_'?!e.role:e.role===r))
    &&(!q||`${e.par} ${e.txt} ${e.obj} ${(e.ch||[]).map(c=>c.k+' '+c.a+' '+c.b).join(' ')}`.toLowerCase().includes(q)));
}
function historyPage(){
  ensureJournal();
  const st=S.pg, lim=+st.jl||60, all=jrAll(), list=jrFilter(all), d=['1','7','30','90','tout'].includes(st.jd)?st.jd:'7';
  const cnt={};for(const e of all) cnt[e.cat]=(cnt[e.cat]||0)+1;
  const bad=all.filter(jrBad).length, gens=[...new Set(all.map(e=>e.par).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
  const o=(v,l,cur)=>`<option value="${esc(v)}"${String(v)===String(cur||'')?' selected':''}>${esc(l)}</option>`;
  const sel=(id,k,lab,opts)=>`<select id="${id}" class="jr-sel" data-jr="${k}" aria-label="${lab}">${opts}</select>`;
  const cats=o('','Toutes les catégories · '+all.length,st.jc)+o('_echecs','Échecs et erreurs (tout) · '+bad,st.jc)
    +Object.entries(JR_CAT).filter(([k])=>cnt[k]||st.jc===k).map(([k,v])=>o(k,v[1]+' · '+(cnt[k]||0),st.jc)).join('');
  const roles=o('','Tous les rôles',st.jr)+Object.entries(JR_ROLE).map(([k,v])=>o(k||'_',v,st.jr)).join('');
  const tb=`<div class="toolbar jr-tb">${sel('jr-d','jd','Période',[['1','Aujourd’hui'],['7','7 derniers jours'],['30','30 derniers jours'],['90','90 derniers jours'],['tout','Tout l’historique']].map(([v,l])=>o(v,l,d)).join(''))}
    ${sel('jr-c','jc','Catégorie',cats)}${sel('jr-p','jp','Personne',o('','Toutes les personnes',st.jp)+gens.map(g=>o(g,g,st.jp)).join(''))}${sel('jr-r','jr','Rôle',roles)}
    <span class="grow"></span><input class="search" id="jr-q" type="search" placeholder="Nom, note, action…" aria-label="Rechercher dans l’historique" autocomplete="off" value="${esc(st.jq||'')}">
    <button class="btn" type="button" id="jr-csv" data-act="jr-csv"${list.length?'':' disabled'}>${icon('down')}Exporter</button></div>`;
  if(!S.jrLoaded) return tb+'<section class="panel"><p class="help">Chargement de l’historique…</p></section>';
  const today=iso(new Date()), auj=all.filter(e=>e.le.slice(0,10)===today||new Date(e.le).toDateString()===new Date().toDateString()).length;
  const sum=`<div class="jr-sum" role="group" aria-label="Résumé">
    <span class="jr-k"><b>${all.length}</b> ${all.length>1?'actions':'action'}</span><span class="jr-k"><b>${auj}</b> aujourd’hui</span>
    <span class="jr-k"><b>${gens.length}</b> ${gens.length>1?'personnes':'personne'}</span>
    <button type="button" class="jr-k jr-kb${bad?' bad':''}" id="jr-echecs" data-act="pg-set" data-k="jc" data-v="${st.jc==='_echecs'?'':'_echecs'}" aria-pressed="${st.jc==='_echecs'}"><b>${bad}</b> ${bad>1?'échecs et erreurs':'échec ou erreur'}</button></div>`;
  if(!all.length) return tb+emptyBox('Rien dans l’historique pour cette période','Chaque action de chaque compte s’inscrit ici : séances, présences, notes, fiches, comptes, stock, compta, connexions et échecs, avec le nom de la personne, l’heure et ce qui a changé.');
  if(!list.length) return tb+sum+'<section class="panel"><p class="help">Aucune action ne correspond.</p></section>';
  const rows=list.slice(0,lim).map(e=>{const dt=new Date(e.le), s=e.seance&&e.date?findSess(e.date,e.seance):null, [cls,lbl]=JR_CAT[e.cat];
    const ch=(e.ch||[]).map(c=>`<li${c.e?' class="jr-e"':''}><span>${esc(c.k)}</span> ${esc(c.a)} → <b>${esc(c.b)}</b></li>`).join('')+((e.nch||0)>(e.ch||[]).length?`<li class="muted">… et ${e.nch-e.ch.length} autres changements</li>`:'');
    return xRow('xm-jr'+(jrBad(e)?' jr-bad':''),s?`data-act="sess-at" ${sAt(s)}`:'',`<span class="jr-w"><b>${dn(dt)} ${esc(fMonthS.format(dt))}</b><small>${pad(dt.getHours())} h ${pad(dt.getMinutes())}</small></span><div class="xm-t"><b>${esc(e.par||'Quelqu’un')} ${esc(e.txt)}</b><small>${esc(JR_ROLE[e.role||'']||e.role)}${e.obj?' · '+esc(e.obj):''}</small>${ch?`<ul class="jr-ch">${ch}</ul>`:''}</div><div class="xm-end">${e.ech&&e.cat!=='echec'?'<span class="chip bad">Échec</span>':''}<span class="chip ${cls}">${lbl}</span></div>`,`${e.par} ${e.txt} ${e.obj}`);}).join('');
  return tb+sum+xList('xm-jr',[['Quand','',1],['Action'],['','r']],rows)+(list.length>lim?`<div class="row u-mt12"><button class="btn" type="button" id="jr-more" data-act="pg-set" data-k="jl" data-v="${lim+60}">Afficher plus (${list.length-lim})</button></div>`:'');
}
/* l’export suit les filtres de la page */
function jrCSV(){
  const L=jrFilter(jrAll());
  const lines=[['Date','Heure','Personne','Rôle','Catégorie','Action','Objet','Changements','Échec','Collection','Document','Compte (uid)']];
  for(const e of L){const d=new Date(e.le);
    lines.push([iso(d),`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`,e.par||'',JR_ROLE[e.role||'']||e.role||'',JR_CAT[e.cat][1],e.txt||'',e.obj||'',
      (e.ch||[]).map(c=>`${c.k} : ${c.a} → ${c.b}`).join(' | '),jrBad(e)?'oui':'',e.col||'',e.doc||'',e.uid||'']);}
  return {name:`historique-${iso(new Date())}.csv`,text:csvText(lines),n:L.length};
}
