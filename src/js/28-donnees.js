/* ---------- Données partagées ---------- */
/* Une lecture refusée ou impossible : un message clair, une seule fois par sorte d’erreur.
   need : une lecture que tout membre de l’école a le droit de faire (réglages, classes, cours, personnel, examens) ;
   un refus ailleurs est normal (un élève ne lit pas la liste des élèves ni les présences de la classe). */
const _errSeen=new Set();
function onErr(e,need){
  const c=e&&e.code;
  if(c==='revoked'||c==='unavailable'||c==='not_granted'||c==='capability_disabled'){S.conn='off';schedule();return;}
  const msg=c==='quota_exceeded'?'La base de données a atteint sa limite pour le moment : certaines données ne se chargent pas. Réessayez plus tard.'
    :c==='invalid_argument'&&need?'Lecture refusée : votre compte n’a pas accès à certaines données de l’école. Demandez à l’administration de vérifier votre compte, puis rechargez la page.'
    :need&&c?'Certaines données n’ont pas pu être chargées. Rechargez la page.':'';
  if(msg&&!_errSeen.has(msg)){_errSeen.add(msg);try{toast(msg,'bad');}catch(x){}}
  if(need&&c) try{jrReadFail(c);}catch(x){}
}
/* Ce qui arrive de la base : les null écrits pour retirer une clé (update qui fusionne) sont ignorés */
const presIn=d=>d&&d.statuts?Object.assign({},d,{statuts:dropNulls(d.statuts)}):d;
function subWeek(){
  if(!DB||S.archive)return;
  if(unsubPres){unsubPres();unsubPres=null;}
  S.data.presences={};
  const from=iso(S.week), to=iso(addDays(S.week,6));
  try{
    unsubPres=col('presences').where('date','>=',from).where('date','<=',to).onSnapshot(q=>{
      const m={};for(const d of q.docs)m[d.id]=presIn(d.data());LIVE().presences=m;schedule();
    },onErr);
  }catch(e){onErr(e);}
}
/* Présences passées : on ne charge que la période que la page affiche (le mois en cours par défaut), et on l’élargit
   quand une page en demande plus (« Depuis la rentrée », la fiche d’un élève). Une fois élargie, elle le reste. */
function ensureTerm(from){
  if(!DB||S.archive)return;
  const t=todayISO(), now=new Date(), want=from||iso(new Date(now.getFullYear(),now.getMonth(),1)), f=S.termFrom&&S.termFrom<=want?S.termFrom:want, k=f+'|'+t;
  if(S.termKey===k)return;
  if(unsubTerm){unsubTerm();unsubTerm=null;}
  S.termKey=k;S.termFrom=f;S.termLoaded=false;
  try{
    unsubTerm=col('presences').where('date','>=',f).where('date','<=',t).onSnapshot(q=>{
      const m={};for(const d of q.docs)m[d.id]=presIn(d.data());const D=LIVE();D.presTerm=Object.assign({},D.presOne,m);if(!S.archive)S.termLoaded=true;schedule();
    },e=>{S.termLoaded=true;onErr(e);});
  }catch(e){onErr(e);}
}
/* Les présences d’une séance hors de la période chargée (ouverte depuis l’historique ou les examens) se lisent à la demande,
   pour ne jamais ouvrir une feuille vide par-dessus des présences déjà prises. */
const _pw=new Set();
function loadPres(key,date){
  if(!DB||S.archive||!key||!date||S.role==='student'||presDoc(key)||_pw.has(key)) return;
  /* une séance déplacée plus tard garde ses présences : on lit aussi à venir */
  if((date>=iso(S.week)&&date<=iso(addDays(S.week,6)))||(S.termLoaded&&S.termFrom&&date>=S.termFrom&&date<=todayISO())) return;
  _pw.add(key);
  col('presences').doc(key).get().then(s=>{
    if(!s.exists) return;
    const D=LIVE(), v=presIn(s.data());D.presOne[key]=v;
    if(!D.presTerm[key]) D.presTerm=Object.assign({},D.presTerm,{[key]:v});
    schedule();
  }).catch(()=>{_pw.delete(key);});
}
function subscribe(){
  DB.doc('config/ecole').onSnapshot(s=>{LIVE().config=s.exists?dropNulls(s.data()):null;S.loaded.config=true;if(!S.archive)S.data.cours=normCours(RAWC);schedule();},e=>{S.loaded.config=true;onErr(e,true);schedule();});
  for(const k of ['cours','enseignants','groupes','eleves','examens']){
    col(k).onSnapshot(q=>{const a=q.docs.map(d=>{const o=Object.assign({},d.data(),{id:d.id});return k==='cours'?coursIn(o):k==='groupes'?groupeIn(o):o;});if(k==='cours'){if(S.archive)S.liveRawc=a;else{RAWC=a;S.data.cours=normCours(a);}}else LIVE()[k]=a;S.loaded[k]=true;schedule();},e=>{S.loaded[k]=true;onErr(e,k!=='eleves');schedule();});
  }
  col('dossiers-personnel').onSnapshot(q=>{const m={};for(const d of q.docs)m[d.id]=d.data();LIVE().dossiers=m;schedule();},()=>{});
  for(const k of ['candidatures','remplacements']) col(k).onSnapshot(q=>{LIVE()[k]=q.docs.map(d=>Object.assign({},d.data(),{id:d.id}));S.loaded[k]=true;schedule();},()=>{});
  col('disponibilites').onSnapshot(q=>{const m={};for(const d of q.docs)m[d.id]=d.data();LIVE().dispos=m;schedule();},()=>{});
  col('profs-absents').onSnapshot(q=>{const m={};for(const d of q.docs)m[d.id]=(d.data().ids||[]);LIVE().absProfs=m;schedule();},()=>{});
  col('presences-personnel').onSnapshot(q=>{const m={};for(const d of q.docs)m[d.id]=d.data();LIVE().staffPres=m;schedule();},()=>{});
  if(S.me.id) DB.doc('comptes/'+S.me.id).onSnapshot(x=>{S.myAcct=x.exists?Object.assign({},x.data(),{id:x.id}):null;schedule();},()=>{});
  if(S.canAdmin!==false) col('demandes').onSnapshot(q=>{LIVE().demandes=q.docs.map(d=>Object.assign({},d.data(),{id:d.id}));schedule();},()=>{LIVE().demandes=[];});
  if(S.canAdmin!==false) col('incidents-confidentialite').onSnapshot(q=>{LIVE().incidents=q.docs.map(d=>Object.assign({},d.data(),{id:d.id}));schedule();},()=>{LIVE().incidents=[];});
  if(S.canAdmin!==false) col('comptes').onSnapshot(q=>{LIVE().comptes=q.docs.map(d=>Object.assign({},d.data(),{id:d.id}));schedule();},()=>{LIVE().comptes=[];});
  subWeek();
  optDo('listen');
}
async function init(){
  S.day=defaultDay();
  render();
  await optLoad();
  const C=window.claude;
  if(!C||typeof C.use!=='function'){S.conn='off';render();return;}
  let db=null,user=null;
  try{[db,user]=await Promise.all([C.use('db'),C.use('user')]);}catch(e){db=null;}
  if(user){
    try{S.canAdmin=await user.canEdit();}catch(e){S.canAdmin=null;}
    try{S.canWrite=await user.can('data.write');}catch(e){S.canWrite=null;}
    USER=user;
    try{const m=await user.me();S.me={id:m.id||null,name:m.name||'',avatarUrl:m.avatarUrl||''};S.isOwner=!!m.isOwner;}catch(e){}
  }
  if(!db){S.conn='off';render();return;}
  DB=jrWrapDb(db);S.conn='shared';
  setTimeout(()=>jrHello(0),1500);
  subscribe();
  render();
  // Les personnes qui ont la page ouverte : l’administration peut leur créer un compte.
  C.use('room').then(r=>{ROOM=r||null;if(r)r.onPeers(ch=>{S.peers=ch.peers.filter(p=>p.kind==='viewer'&&p.by).map(p=>({by:p.by,isMe:p.isMe,guest:p.guest}));if(S.page==='comptes'||(S.dr&&S.dr.kind==='acct'))schedule();},()=>{});schedule();}).catch(()=>{ROOM=null;});
}
init();
