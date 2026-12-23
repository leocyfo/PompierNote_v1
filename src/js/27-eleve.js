/* ---------- Espace élève ----------
   Un compte élève (et l’aperçu « Élève » de l’administration) a son propre espace, fait à part du reste du site :
   un bandeau marine et cinq onglets (Accueil, Horaire, Examens, Formation, Moi), une seule colonne sur téléphone.
   Ses styles (EE_CSS, 27-eleve-styles.js) vivent dans une ombre (Shadow DOM) : ceux du site ne s’y mêlent pas.
   Les données viennent du site (eeDonnees) ; ce que l’élève fait (signer une évaluation, signaler sa présence,
   faire un examen blanc) s’enregistre comme ailleurs sur le site. L’onglet ouvert est dans l’adresse (#accueil, #formation…).
   presences-eleves/<élève> : { j { <clé de la séance> : P|R|A|M }, maj } — la copie de ses présences que l’élève peut lire
   (presences/ ne se lit que par le personnel) ; écrite avec chaque feuille de présences (eeCopiePres). */
const EE={host:null,root:null,app:null,on:false};
/* Ce que les modules ajoutent à l’espace élève (prise eleve de addOption) : css, donnees(élève), bandeau, accueil, seance(s),
   module(code), moi, vues, clic, submit, input, change, maj, reset. Chaque fonction reçoit X, les outils de l’espace élève. */
/* une icône du site ou d’un module, quand l’espace élève n’a pas la sienne */
const eeIcSite=k=>IC[k]||'';
const eeMods=()=>OPTIONS.filter(k=>OPT[k]&&OPT[k].eleve).map(k=>[k,OPT[k].eleve]);
const eeModsCSS=()=>eeMods().map(([,x])=>x.css||'').join('\n');
const eeModsDonnees=sid=>{const o={};for(const [k,x] of eeMods()) if(x.donnees) try{o[k]=x.donnees(sid);}catch(e){optPanne(OPT[k],'eleve.donnees',e);}return o;};

/* La fiche d’un élève : la liste du site d’abord ; un compte élève ne lit pas eleves/ (firestore.rules), sa fiche vient de
   son compte (comptes/<uid>.fiche, écrite par ficheOf), et seulement la sienne */
function eeFiche(id){
  if(!id) return null;
  const e=byId(S.data.eleves,id);if(e) return e;
  const a=myAcct();
  return a&&a.role==='student'&&a.ref===id&&a.fiche?Object.assign({},a.fiche,{id}):null;
}
/* Ce que voit l’élève affiché, à partir des données du site */
function eeDonnees(){
  const c=cfg(), sid=S.student, e=eeFiche(sid);
  if(!sid||!e) return null;
  const gid=e.groupe||S.group, g=byId(S.data.groupes,gid)||{}, K=comps();
  const nomEns=id=>(byId(S.data.enseignants,id)||{}).nom||'';
  const mods={};
  for(const k of K) mods[+k.code]={nom:k.nom||'Module '+k.code,hT:+k.heuresT||0,hP:+k.heuresP||0,u:+k.unites||0,charge:nomEns(k.charge),k:null};
  const debut=c.debut||yearStart(), fin=c.fin||iso(addDays(parse(debut),330));
  /* les séances de la classe, une à une, comme l’horaire du site (créneaux de la semaine et séances datées) */
  const seances=[], kOf=code=>K.find(k=>+k.code===code)||null;
  const seance=(cr,sl,x,ds)=>{
    const key=`${cr.id}_${sl.id}_${ds}`, code=modKey(cr), m=code!=null?mods[code]:null, kx=code!=null?kOf(code):null;
    if(m&&m.k==null) m.k=(+cr.couleur||0)%8;
    const tags=x?(x.tags||[]):(sl.type?withAct([],sl.type):[]);
    const exNoms=((x&&x.examens)||[]).map(id=>{const z=kx&&(kx.examens||[]).find(y=>y.id===id);return z?(z.nom||(z.type==='p'?'Examen pratique':'Examen théorique')):'Examen';});
    const ress=[...new Set([].concat((x&&x.ress)||[],...((x&&x.cours)||[]).map(id=>((kx&&(kx.cours||[]).find(y=>y.id===id))||{}).ress||[])))].map(ressName).filter(Boolean);
    const salle=String((x&&x.salle)||sl.salle||cr.salle||'').trim();
    const zs=ds>=todayISO()?findSess(ds,key):null, zm=avModif(zs);
    return {id:key,date:ds,modif:zm?{titre:avTitre(zm.quoi),texte:avTexte(zs,zm)}:null,debut:String(sl.debut).slice(0,5),fin:String(sl.fin).slice(0,5),min:x?sessMinutes(x):Math.max(0,toMin(sl.fin)-toMin(sl.debut)),
      mod:code||0,titre:m?m.nom:((x&&x.label)||cr.titre||''),tags,label:m?(x&&x.label)||'':'',
      ens:tchOf(cr,key).filter(t=>byId(S.data.enseignants,t)).map(tName).join(', '),examens:exNoms,
      lieux:(salle?['Local '+salle]:[]).concat(ress),annule:(cr.annulees||[]).includes(`${ds}@${sl.id}`)};
  };
  for(const cr of S.data.cours){
    if(cr.groupe!==gid) continue;
    for(const x of cr.extras||[]){
      if(!x.date||x.date<debut||x.date>fin||offDay(x.date)) continue;
      const j=(parse(x.date).getDay()+6)%7+1;if(j>5) continue;
      const a=toMin(x.debut), b=toMin(x.fin);if(isNaN(a)||isNaN(b)||b<=a) continue;
      seances.push(seance(cr,{id:x.id,debut:x.debut,fin:x.fin,salle:x.salle||''},x,x.date));
    }
    if((cr.creneaux||[]).length) for(let d=parse(debut);iso(d)<=fin;d=addDays(d,1)){
      const ds=iso(d), j=(d.getDay()+6)%7+1;
      if(j>5||(cr.du&&ds<cr.du)||(cr.au&&ds>cr.au)||offDay(ds)) continue;
      for(const sl of cr.creneaux){
        if(+sl.jour!==j||(sl.du&&ds<sl.du)||(sl.au&&ds>sl.au)) continue;
        const a=toMin(sl.debut), b=toMin(sl.fin);if(isNaN(a)||isNaN(b)||b<=a) continue;
        seances.push(seance(cr,sl,null,ds));
      }
    }
  }
  /* les examens inscrits à part (sans séance de l’horaire) */
  for(const x of S.data.examens){
    if(x.seance||!x.date) continue;
    const cr=byId(S.data.cours,x.cours);if((x.groupe||(cr&&cr.groupe))!==gid) continue;
    const code=cr?modKey(cr):null, m=code!=null?mods[code]:null;
    seances.push({id:'x_'+x.id,date:x.date,debut:String(x.debut||'08:00').slice(0,5),fin:String(x.fin||x.debut||'09:15').slice(0,5),min:0,mod:code||0,
      titre:m?m.nom:(cr?cr.titre:(x.titre||'Examen')),tags:['Examen'],label:'',ens:x.surveillant?tName(x.surveillant):'',examens:[x.titre||'Examen'],
      lieux:x.salle?['Local '+x.salle]:[],annule:false});
  }
  seances.sort((a,b)=>(a.date+a.debut).localeCompare(b.date+b.debut));
  for(const k of Object.keys(mods)) if(mods[k].k==null) mods[k].k=7;
  /* la corvée de ménage de la classe : notée dans la classe, ou par l’étiquette d’une séance du jour (comme choreDay) */
  const menage={};
  if(c.menage!==false){
    for(const s of seances) if(!s.annule&&!s.id.startsWith('x_')){if(s.tags.includes('Ménage'))menage[s.date]='oui';else if(s.tags.includes('Ménage ?')&&!menage[s.date])menage[s.date]='maybe';}
    for(const d of Array.isArray(g.menage)?g.menage:[]) menage[d]='oui';
  }
  /* présences : le personnel (et la démo) les lit toutes ; un compte élève lit sa copie */
  /* la copie de l’élève d’abord (presences-eleves), puis les feuilles elles-mêmes quand la page peut les lire : un compte élève
     qui ne lit pas presences/ garde sa copie, et des feuilles sans copie (données d’exemple, copie pas encore rattrapée) comptent aussi */
  const pm={}, tout=S.data.eleves.some(x=>x.id===sid);
  for(const [k,v] of Object.entries((S.data.mesPres||{}).j||{})) if(v) pm[k]=v;
  if(tout){
    ensureTerm(yearStart());
    for(const [k,d] of Object.entries(Object.assign({},S.data.presTerm,S.data.presences))){const v=d&&d.statuts&&d.statuts[sid];if(v)pm[k]=v;}
  }
  const t=todayISO(), pres=seances.filter(s=>pm[s.id]&&s.date<=t&&!s.annule).map(s=>({date:s.date,mod:s.mod,st:pm[s.id],key:s.id}));
  /* les listes de la formation, du stock, de la compta, des annonces et des admissions ne sont plus là : aucune donnée de ces pages */
  const prealables=[], grilles=[], evals=[], questions=[], certs=[], pieces=[], blancs=[], tent=[], ann=[], physique=[], photos=[];
  const equip=null, frais=null;
  const svc=(((configDoc().formation)||{}).services||[]).find(v=>v.id===e.service);
  return {ecole:{nom:c.nom||'',programme:c.programme||g.description||'',annee:c.annee||'',debut,fin,conges:(c.conges||[]).filter(k=>k&&k.du).map(k=>({nom:k.nom||'Congé',du:k.du,au:k.au||k.du})),
      tel:c.tel||'',courriel:c.courriel||'',adresse:c.adresse||'',lieux:[],progH:progH(),presR:c.retardPresent!==false,presM:c.motivePresent===true},
    eleve:{id:sid,nom:e.nom||'Élève',numero:e.numero==null||e.numero===''?'':e.numero,grade:e.fonction||'',courriel:e.courriel||'',tel:e.telephone||'',
      photo:(locked()&&S.me&&S.me.avatarUrl)||'',photoOk:false,photoOkLe:'',photoEcole:false,moi:locked(),
      classe:g.nom||gName(gid),programme:g.description||'',principal:principalOf(gid)?tName(principalOf(gid)):'',service:svc?svc.nom:'',
      docs:DOCS_ADM.map(([k,n])=>({nom:n,recu:(e.docs||{})[k]||''}))},
    modules:mods,seances,menage,pres,avis:nfOn('modifE')?avListe((s,m)=>s.grp===gid?m.quoi:null).map(a=>({id:a.s.key,date:a.s.date,mod:modKey(a.s.c)||0,nom:a.s.c.titre,n:a.n,titre:a.titre,texte:a.texte})):[],prealables,grilles,evals,certs,pieces,equip,frais,blancs,tent,questions,ann,physique,photos,ext:eeModsDonnees(sid),aujourdhui:t};
}

/* Une feuille de présences enregistrée : la copie de chaque élève touché suit. Seule cette séance s’écrit, sans relire la
   copie ({ j: { <séance>: v }, maj }, update qui fusionne ; null la retire) : deux feuilles enregistrées en même temps
   gardent chacune la sienne. La copie est créée si elle manque. Un échec (sans réseau) se rattrape (eeRattrapage). */
function eeCopiePres(key,statuts,ids){
  if(!DB||S.archive) return;
  const maj=new Date().toISOString();
  for(const id of new Set([].concat(Object.keys(statuts||{}),ids||[]))){
    const v=(statuts||{})[id]||null;
    Promise.resolve().then(()=>upsert(col('presences-eleves').doc(id),{j:{[key]:v},maj})).catch(()=>{});
  }
}
/* Un élève retiré : sa copie part avec lui */
function eeOubli(id){if(DB&&id&&!S.archive)Promise.resolve().then(()=>col('presences-eleves').doc(id).delete()).catch(()=>{});}
/* La copie d’un compte élève : ses présences (sa fiche vient de son compte) */
let eeUnsubPres=null;
function eeMine(){
  const who=S.role==='student'&&!S.data.eleves.some(x=>x.id===S.student)?S.student||'':'';
  if(!DB||S.archive||S._eePresFor===who) return;
  if(eeUnsubPres){try{eeUnsubPres();}catch(e){}eeUnsubPres=null;}
  S._eePresFor=who;S.data.mesPres={};
  if(!who) return;
  try{eeUnsubPres=DB.doc('presences-eleves/'+who).onSnapshot(s=>{if(S._eePresFor!==who)return;S.data.mesPres=s.exists?s.data():{};schedule();},()=>{});}catch(e){}
}
/* Au plus une fois par semaine, l’administration met à jour les copies des élèves (présences de l’année, fiche des comptes) :
   ce qui a été enregistré avant cette version, ou d’un appareil qui avait encore l’ancienne, les rejoint. Rien n’est lu
   pour cela : on attend qu’une page ait elle-même chargé les présences de l’année (« Depuis la rentrée », une fiche d’élève,
   l’aperçu de l’espace élève). */
let eeRattr=0;
async function eeRattrapage(){
  if(eeRattr||S.canAdmin!==true||!DB||S.archive||S.conn!=='shared'||window.__DEMO_LOCAL||!allLoaded()) return;
  if(!S.termLoaded||!S.termFrom||S.termFrom>yearStart()) return;
  let last=0;try{last=+localStorage.getItem('pn-ee-copie')||0;}catch(e){}
  if(Date.now()-last<7*864e5){eeRattr=2;return;}
  eeRattr=1;
  try{
    const have={};try{const q=await col('presences-eleves').get();for(const d of q.docs)have[d.id]=(d.data()||{}).j||{};}catch(e){}
    const want={};for(const el of S.data.eleves) want[el.id]={};
    for(const [k,d] of Object.entries(S.data.presTerm)) for(const [id,v] of Object.entries((d&&d.statuts)||{})) if(want[id]&&v) want[id][k]=v;
    const maj=new Date().toISOString(), same=(a,b)=>{const x=Object.entries(a||{}).filter(z=>z[1]), y=Object.entries(b||{}).filter(z=>z[1]);return x.length===y.length&&x.every(([k,v])=>b[k]===v);};
    for(const [id,j] of Object.entries(want)) if(!same(j,have[id])&&(Object.keys(j).length||have[id])) await col('presences-eleves').doc(id).set({j,maj});
    for(const a of S.data.comptes||[]) if(a.role==='student'&&a.ref&&byId(S.data.eleves,a.ref)){
      const f=ficheOf('student',a.ref);if(JSON.stringify(f)!==JSON.stringify(a.fiche||{})) await col('comptes').doc(a.id).update({fiche:f,maj});
    }
    try{localStorage.setItem('pn-ee-copie',String(Date.now()));}catch(e){}
  }catch(e){}
  eeRattr=2;
}

/* Appelé par render() : l’espace élève prend la page quand le rôle affiché est « élève » */
function eeRender(){
  eeMine();eeRattrapage();abSync();
  const on=S.role==='student';
  if(!on){
    if(EE.on){EE.on=false;document.body.classList.remove('ee-on');if(EE.host)EE.host.hidden=true;if(EE.app)EE.app.quitte();
      if(/^#(accueil|horaire|examens|formation|moi)$/.test(location.hash)){try{history.replaceState(null,'',location.href.split('#')[0]);}catch(e){}}}
    return false;
  }
  if(!EE.host){
    const h=document.createElement('div');h.id='ee';document.body.insertBefore(h,document.body.firstChild);
    EE.host=h;EE.root=h.attachShadow({mode:'open'});
    /* les touches tapées dans l’espace élève ne déclenchent pas les raccourcis du site */
    h.addEventListener('keydown',e=>e.stopPropagation());
  }
  if(!EE.app) EE.app=eeApp(EE.root);
  S.dr=null;
  if(!EE.on){EE.on=true;document.body.classList.add('ee-on');EE.host.hidden=false;}
  const D=allLoaded()?eeDonnees():null;
  EE.app.maj(D);
  if(!document.body.classList.contains('printing')&&!document.body.classList.contains('gate-open')){const t=(D?D.eleve.nom+' · ':'')+'Espace élève · PompierNote';if(document.title!==t)document.title=t;}
  return true;
}

/* L’application : reprise de la démo « PompierNote Élève » (Examens : mise en page A, comme l’accueil) */
function eeApp(R){
'use strict';
/* ---------- dates ---------- */
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d);};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x;};
const lundi=d=>addDays(d,-((d.getDay()+6)%7));
const JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const MOIS_C=['janv.','févr.','mars','avr.','mai','juin','juill.','août','sept.','oct.','nov.','déc.'];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const dn=d=>d.getDate()===1?'1er':String(d.getDate());
const jourLong=s=>{const d=parse(s);return JOURS[d.getDay()]+' '+dn(d)+' '+MOIS[d.getMonth()];};
const jourCourt=s=>{const d=parse(s);return JOURS[d.getDay()].slice(0,3)+'. '+dn(d)+' '+MOIS_C[d.getMonth()];};
const dateLongue=s=>{const d=parse(s);return dn(d)+' '+MOIS[d.getMonth()]+' '+d.getFullYear();};
const h=t=>{const [a,b]=String(t).split(':');return (+a)+' h'+(b&&b!=='00'?' '+b:'');};
const ecart=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const pl=(n,a,b)=>n+' '+(n>1?b:a);
const listeEt=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' et '+a[a.length-1];
const heureDe=d=>d.getHours()+' h '+pad(d.getMinutes());
const duree=s=>s<60?s+' s':Math.floor(s/60)+' min'+(s%60?' '+(s%60)+' s':'');
const horloge=s=>Math.floor(s/60)+':'+pad(s%60);
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const argent=c=>(c/100).toLocaleString('fr-CA',{minimumFractionDigits:2,maximumFractionDigits:2})+' $';
const nombre=n=>n.toLocaleString('fr-CA');
const heures=min=>Math.round(min/60);
const telLien=t=>{const d=String(t||'').replace(/\D/g,'');return 'tel:'+(d.length===10?'+1'+d:d);};
const LET='ABCDEF';
const melanger=a=>{const x=a.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;};
const lire=(k,v)=>{try{const x=localStorage.getItem(k);return x==null?v:JSON.parse(x);}catch(e){return v;}};
const garder=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};

/* ---------- données (refaites à chaque changement sur le site) ---------- */
let D=null, cle='', AUJ='', FDS=false, LUNDI='', parJour={}, MODS=[], HTOT=0, HFAIT=0, QQ=new Map(), qui='';
let vue='accueil', semaine='', mode='semaine', moisVu='';
const nouvelEtat=()=>({signees:{},justeSigne:null,presence:null,entr:null,entrMod:null,passes:false,lues:new Set(),vueTent:null,loc:{},rep:{},fini:{},local:[]});
let ETAT=nouvelEtat();
const M=c=>D.modules[c]||null;
const ton=c=>'k'+((M(c)||{}).k==null?7:M(c).k);
const codeM=c=>c?'M'+c:'—';
const conge=dt=>D.ecole.conges.find(c=>dt>=c.du&&dt<=c.au);
const estExam=s=>s.tags.includes('Examen')||s.examens.length>0;
const genre=s=>estExam(s)?'Examen':(s.tags.find(t=>['Théorie','Pratique','Visite','Simulation','Stage','Reprise'].includes(t)||ACT_CLE.has(t))||'');
const extras=s=>{const m=!s.annule&&!s.id.startsWith('x_')&&D.menage[s.date];return (m?[m==='maybe'?'Corvée de ménage à confirmer':'Corvée de ménage']:[]).concat(s.tags.includes('Sport')?['Sport']:[]);};
const coursTxt=s=>s.label?'Cours '+s.label.replace('–',' à ').replace(/^(\d+)-(\d+)$/,'$1.$2'):'';
const examNom=s=>{const n=s.examens[0]||'';return /[a-zà-ü]{3}/i.test(n)?n:'Examen';};
let PM={};
const presence=s=>PM[s.id]||null;
const PRES={P:['ok','Présent'],R:['warn','En retard'],A:['bad','Absent'],M:['info','Absence motivée'],S:['info','Présence signalée']};
const prenom=()=>D.eleve.nom.split(' ')[0];
const initiales=()=>D.eleve.nom.split(' ').filter(Boolean).map(x=>x[0]).join('').slice(0,2).toUpperCase();
const sem=()=>{const d0=iso(lundi(parse(D.ecole.debut))), n=Math.floor(ecart(d0,LUNDI)/7)+1, t=Math.ceil((ecart(d0,D.ecole.fin)+1)/7);return [Math.min(Math.max(n,1),t),t];};
function calc(nd){
  D=nd;AUJ=D.aujourdhui;
  FDS=[0,6].includes(parse(AUJ).getDay());LUNDI=iso(FDS?addDays(lundi(parse(AUJ)),7):lundi(parse(AUJ)));
  if(!semaine) semaine=LUNDI;if(!moisVu) moisVu=AUJ.slice(0,7);
  parJour={};for(const s of D.seances){(parJour[s.date]=parJour[s.date]||[]).push(s);}
  PM={};for(const p of D.pres) PM[p.key]=p.st;
  MODS=Object.keys(D.modules).map(Number).filter(c=>D.seances.some(s=>s.mod===c)).map(c=>{
    const ss=D.seances.filter(s=>s.mod===c&&!s.annule), tot=ss.reduce((a,s)=>a+s.min,0), fait=ss.filter(s=>s.date<AUJ).reduce((a,s)=>a+s.min,0);
    const etat=fait===0?'avenir':fait>=tot?'fini':'cours', prochaine=ss.find(s=>s.date>=AUJ);
    return {c,m:M(c),tot,fait,etat,prochaine,ss};
  }).sort((a,b)=>({cours:0,avenir:1,fini:2}[a.etat]-{cours:0,avenir:1,fini:2}[b.etat])||(a.prochaine&&b.prochaine?a.prochaine.date.localeCompare(b.prochaine.date):a.c-b.c));
  HTOT=D.seances.filter(s=>!s.annule).reduce((a,s)=>a+s.min,0);HFAIT=D.seances.filter(s=>!s.annule&&s.date<AUJ).reduce((a,s)=>a+s.min,0);
  QQ=new Map(D.questions.map(q=>[q.id,q]));
  /* ce qui est déjà arrivé de la base remplace ce qui était gardé en attendant */
  for(const id of Object.keys(ETAT.signees)) if((D.evals.find(e=>e.id===id)||{}).sigEl) delete ETAT.signees[id];
  ETAT.local=ETAT.local.filter(t=>!D.tent.some(x=>x.id===t.id));
  for(const t of D.tent) if(t.fin){delete ETAT.fini[t.id];delete ETAT.rep[t.id];}
}
function derniersEssais(){const der={};for(const e of D.evals){if(!der[e.grille]||e.date>der[e.grille].date||(e.date===der[e.grille].date&&e.essai>der[e.grille].essai))der[e.grille]=e;}return der;}
const aReprendre=()=>Object.values(derniersEssais()).filter(e=>e.res==='echec');
/* le taux se compte comme ailleurs sur le site (rateOf) : retards présents et absences motivées absentes, selon les réglages */
const statsPres=()=>{const st={P:0,R:0,A:0,M:0};for(const p of D.pres)st[p.st]=(st[p.st]||0)+1;const n=D.pres.length;return {st,n,taux:n?Math.round((st.P+(D.ecole.presR===false?0:st.R)+(D.ecole.presM?st.M:0))/n*100):null};};

/* ---------- ce que l’élève fait ---------- */
/* L’aperçu de l’administration se regarde seulement : signer, signaler sa présence ou faire un examen blanc, c’est l’élève */
const peutAgir=()=>S.role==='student'&&locked()&&S.conn==='shared'&&!S.archive;
const pasIci=()=>{toast(S.conn!=='shared'?'Pas de connexion : réessayez dans un instant.':'Aperçu de l’espace élève : seul l’élève peut le faire.','bad');};
const Q=id=>QQ.get(id);
const G=id=>D.grilles.find(g=>g.id===id)||null;
const sigEleve=e=>e.sigEl||(ETAT.signees[e.id]?{le:ETAT.signees[e.id],sur:'compte de l’élève'}:null);
const aSigner=()=>D.evals.filter(e=>!sigEleve(e));
const certAlerte=()=>D.certs.filter(c=>c.expire&&c.expire<iso(addDays(parse(AUJ),60)));
const blancsOuverts=()=>D.blancs.filter(b=>(!b.du||AUJ>=b.du)&&(!b.au||AUJ<=b.au));
/* un examen blanc : jamais les questions d’entraînement (l’élève en connaît la réponse) ; s’entraîner : seulement elles */
const poolDe=b=>D.questions.filter(q=>!q.entr&&(!b.mods.length||b.mods.includes(q.mod)));
const poolEntr=()=>D.questions.filter(q=>q.entr&&q.b!=null);
/* corrigée : la note est inscrite par le personnel ; remise, elle attend sinon sa correction */
const notee=t=>!!t.fin&&t.pct!=null;
/* une tentative : ce que dit la base, plus ce qui vient d’être fait sur cet appareil (réponses, remise) */
const loc=t=>ETAT.loc[t.id]||(ETAT.loc[t.id]={i:0,ask:false,avert:0});
const tentVraie=t=>Object.assign({},t,ETAT.rep[t.id]?{r:ETAT.rep[t.id]}:{},!t.fin&&ETAT.fini[t.id]?ETAT.fini[t.id]:{});
const toutesTent=()=>D.tent.concat(ETAT.local).map(tentVraie);
const tentDe=id=>toutesTent().filter(t=>t.exam===id).sort((a,b)=>a.debut-b.debut);
const blancsAFaire=()=>blancsOuverts().filter(b=>!tentDe(b.id).some(t=>t.fin));
const restant=t=>Math.max(0,Math.round((t.duree*60000-(Date.now()-t.debut))/1000));
const coursAujourdhui=()=>(parJour[AUJ]||[]).filter(s=>!s.annule);
const presenceSignalee=()=>!!(ETAT.presence&&ETAT.presence.date===AUJ);
const nonLues=()=>D.ann.filter(a=>!ETAT.lues.has(a.id));
/* Les avis du site (cloche) deviennent des pastilles sur l’onglet concerné */
function pastilles(){
  const b={}, n=nonLues().length, sg=aSigner().length, ct=certAlerte().length, bl=blancsAFaire().length, rp=aReprendre().length,
    an=D.seances.filter(s=>s.annule&&s.date>=AUJ&&s.date<=iso(addDays(parse(AUJ),14))).length;
  if(an) b.horaire=[an,pl(an,'cours annulé','cours annulés')];
  if(bl+rp) b.examens=[bl+rp,[bl?pl(bl,'examen blanc à faire','examens blancs à faire'):'',rp?pl(rp,'reprise','reprises'):''].filter(Boolean).join(', ')];
  if(sg+ct) b.formation=[sg+ct,[sg?pl(sg,'évaluation à signer','évaluations à signer'):'',ct?pl(ct,'certificat à renouveler','certificats à renouveler'):''].filter(Boolean).join(', ')];
  if(n) b.moi=[n,pl(n,'annonce non lue','annonces non lues')];
  return b;
}

/* ---------- icônes ---------- */
const IC={
  auj:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
  horaire:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  examens:'<path d="M7 3.5h7l4.5 4.5v12.5H7z"/><path d="M14 3.5V8h4.5M10 13h5.5M10 16.5h5.5"/>',
  formation:'<path d="m3 8.5 9-4.5 9 4.5-9 4.5z"/><path d="M7 10.5v5c0 1.3 2.2 2.5 5 2.5s5-1.2 5-2.5v-5M21 8.5v6"/>',
  moi:'<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5"/>',
  g:'<path d="m15 6-6 6 6 6"/>', d:'<path d="m9 6 6 6-6 6"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>',
  ok:'<path d="m5 12.5 4.5 4.5L19 7.5"/>', horloge:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  soleil:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  doc:'<path d="M7 3.5h7l4.5 4.5v12.5H7z"/><path d="M14 3.5V8h4.5"/>', casque:'<path d="M4 15.5a8 8 0 0 1 16 0v1.5H4z"/><path d="M12 7.5v5M2.5 19h19"/>',
  imprimer:'<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="7.5" rx="2"/><path d="M7 14h10v6.5H7z"/>',
  present:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m9 15 2 2 4-4"/>',
  stylo:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>', b:'<path d="m6 9 6 6 6-6"/>', h:'<path d="m6 15 6-6 6 6"/>',
  sortir:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'
};
const ic=(k,cls)=>`<svg class="ic${cls?' '+cls:''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]||eeIcSite(k)}</svg>`;

/* ---------- la page ---------- */
R.innerHTML=`<style>${EE_CSS}</style><style id="ee-x-css"></style><div class="ee" id="ee-app">
<section class="apercu" id="apercu" aria-label="Aperçu de l’administration" hidden></section>
<header class="bandeau">
  <div class="bandeau-in"><span class="marque"><img src="site/embleme-blanc.svg" alt="" width="34" height="34"><span><b>Pompier<i data-lang-non>Note</i></b><small id="marque-s">Espace élève</small></span></span>
    <span class="demo" id="pill-demo" hidden>Démo</span><span class="qui" id="qui"></span></div>
  <nav class="onglets" id="onglets" aria-label="Espace élève"></nav>
</header>
<main class="page" id="vue" tabindex="-1"></main>
<div class="voile" id="voile" hidden></div>
<div class="feuille" id="feuille" role="dialog" aria-modal="true" aria-labelledby="f-titre" hidden></div>
<div class="bulle" id="bulle" hidden></div>
<div class="sr" id="sr-direct" aria-live="polite"></div></div>`;
const $=s=>R.querySelector(s);
const actif=()=>R.activeElement;
const bulle=$('#bulle');
/* Les outils donnés aux modules : les données affichées (D), aujourd’hui, les dates en mots, les icônes, la fenêtre du bas… */
const X={D:()=>D,AUJ:()=>AUJ,R,iso,cap,jourLong,jourCourt,h:t=>h(t),esc,ic:(k,c)=>ic(k,c),$,haut:(t,s)=>haut(t,s),ouvrirFeuille:(a,b,c)=>ouvrirFeuille(a,b,c),fermerFeuille:()=>fermerFeuille(),
  ouverte:()=>!$('#feuille').hidden,rendre:f=>rendre(f),allerA:k=>allerA(k,true),peutAgir:()=>peutAgir(),pasIci:()=>pasIci(),titre:(...a)=>titre(...a),dateLongue:x=>dateLongue(x),argent:x=>argent(x)};
const eeAppel=(k,...a)=>{const out=[];for(const [n,x] of eeMods()) if(typeof x[k]==='function') try{const v=x[k](X,...a);if(v) out.push(v);}catch(e){optPanne(OPT[n],'eleve.'+k,e);}return out;};
const eeExt=(k,...a)=>eeAppel(k,...a).filter(v=>typeof v==='string').join('');
/* Les onglets : ceux du site, puis ceux des modules avant « Moi » ; deux modules peuvent partager le même (même k) */
const vuesX=()=>eeMods().flatMap(([n,x])=>(x.vues||[]).map(v=>Object.assign({n},v)));
const lesVues=()=>{const L=VUES.slice(0,-1);for(const v of vuesX()) if(!L.some(x=>x[0]===v.k)) L.push([v.k,v.l,v.ic||'doc']);return L.concat([VUES[VUES.length-1]]);};
const vueX=k=>{const L=vuesX().filter(v=>v.k===k);return titre(esc(L[0].l),sousTitre(D.eleve.classe))+`<div class="grille">${L.map(v=>{try{return v.html(X)||'';}catch(e){optPanne(OPT[v.n],'eleve.vues',e);return '';}}).join('')}</div>`;};
const pastilleX=k=>{for(const v of vuesX()) if(v.k===k&&v.pastille) try{const p=v.pastille(X);if(p) return p;}catch(e){optPanne(OPT[v.n],'eleve.pastille',e);}return null;};

/* ---------- bandeau et onglets ---------- */
const VUES=[['accueil','Accueil','auj'],['horaire','Horaire','horaire'],['moi','Moi','moi']];
function bandeau(){
  const nm=(cfg().nomCourt||cfg().nom||'').trim();$('#marque-s').innerHTML=nm?`<span class="marque-e">${esc(nm)} · </span>espace élève`:'Espace élève';
  $('#pill-demo').hidden=!window.__DEMO_LOCAL;
  const av=D.eleve.photo?`<img class="av photo" src="${esc(D.eleve.photo)}" alt="">`:`<span class="av" aria-hidden="true">${esc(initiales())}</span>`;
  $('#qui').innerHTML=`<span class="date">${esc(cap(jourLong(AUJ)))}</span><span class="nom">${esc(D.eleve.nom)}</span>${eeExt('bandeau')}${av}${locked()&&siteMode()?`<button type="button" class="sortir" data-sortir title="Se déconnecter">${ic('sortir')}<span class="sr">Se déconnecter</span></button>`:''}`;
  const P=pastilles();
  for(const [k] of lesVues()) if(!P[k]){const p=pastilleX(k);if(p) P[k]=p;}
  $('#onglets').innerHTML=lesVues().map(([k,l,i])=>`<button type="button" data-vue="${k}"${vue===k?' aria-current="page"':''}>${ic(i)}<span>${l}</span>${P[k]?`<span class="pastille" aria-hidden="true">${P[k][0]}</span><span class="sr">, ${esc(P[k][1])}</span>`:''}</button>`).join('');
}
/* L’administration regarde l’espace d’un élève : elle choisit lequel, et revient à son espace d’un clic */
function barreApercu(){
  const a=$('#apercu');
  if(locked()){a.hidden=true;a.innerHTML='';return;}
  const els=S.data.eleves.slice().sort((x,y)=>collator.compare(gName(x.groupe),gName(y.groupe))||(+x.numero||999)-(+y.numero||999)||collator.compare(x.nom||'',y.nom||'')), gs=[...new Set(els.map(e=>e.groupe))];
  const opts=gs.map(g=>`<optgroup label="${esc(gName(g))}">${els.filter(e=>e.groupe===g).map(e=>`<option value="${esc(e.id)}"${e.id===S.student?' selected':''}>${esc(e.nom)}</option>`).join('')}</optgroup>`).join('');
  const roles=visibleRoles().filter(r=>r!=='student');
  const html=`<div class="apercu-in"><span class="apercu-t">Aperçu de l’espace élève</span>${els.length?`<label class="apercu-l"><span class="sr">Élève affiché</span><select class="sel" id="ap-eleve">${opts}</select></label>`:''}<span class="apercu-r">${roles.map(r=>`<button type="button" class="btn" data-role="${r}">${r==='admin'?'Revenir à l’administration':'Voir comme '+esc(ROLE_LBL[r].toLowerCase())}</button>`).join('')}</span></div>`;
  if(a._h!==html){a.innerHTML=html;a._h=html;}
  a.hidden=false;
}
/* les jours d’une semaine ; sur téléphone, les jours passés de la semaine se cachent derrière un bouton */
function joursSemaine(lun,court){
  const l=parse(lun), jours=[0,1,2,3,4].map(i=>iso(addDays(l,i))), passes=jours.filter(d=>d<AUJ);
  const cols=jours.map(d=>{const x=parse(d), ss=parJour[d]||[], cg=conge(d);
    return `<div class="sj${d===AUJ?' auj':d<AUJ?' passe':''}"><h3><span>${esc(cap(JOURS[x.getDay()]))}${d===AUJ?'<span class="sr"> (aujourd’hui)</span>':''}</span><span class="tnum">${court?x.getDate():dn(x)+' '+MOIS_C[x.getMonth()]}</span></h3>${ss.length?ss.map(carteSeance).join(''):cg?`<p class="conge">${esc(cg.nom)}</p>`:'<p class="rien">Aucun cours</p>'}</div>`;}).join('');
  const bouton=passes.length&&passes.length<5?`<button type="button" class="voir-passes" data-passes aria-expanded="${ETAT.passes}">${ic(ETAT.passes?'h':'b')}${ETAT.passes?'Cacher':'Voir'} ${esc(listeEt(passes.map(d=>JOURS[parse(d).getDay()])))}</button>`:'';
  return `<div class="sem${ETAT.passes?' montre':''}">${bouton}${cols}</div>`;
}
/* une séance en ligne de liste */
function ligneSeance(s,date){
  const ex=estExam(s), p=s.date<AUJ?presence(s):null;
  const droite=s.annule?'<span class="puce bad">Annulé</span>':p?`<span class="puce ${PRES[p][0]}">${PRES[p][1]}</span>`:ex?'<span class="puce bad">Examen</span>':(genre(s)?`<span class="puce">${esc(genre(s))}</span>`:'');
  return `<li><button type="button" class="ligne ${s.mod?ton(s.mod):''}" data-seance="${esc(s.id)}"><span class="code${ex?' exam':s.mod?'':' neutre'}">${codeM(s.mod)}</span>
    <span><span class="t">${esc(s.titre)}${s.modif?' <span class="puce info">Modifié</span>':''}</span><span class="s">${date?esc(cap(jourLong(s.date)))+' · ':''}${h(s.debut)} à ${h(s.fin)}${s.ens?' · '+esc(s.ens):''}</span></span>${droite}</button></li>`;
}
/* une séance en carte de couleur (semaine) */
function carteSeance(s){
  const ex=estExam(s), p=s.date<AUJ?presence(s):s.date===AUJ&&presenceSignalee()&&!s.annule?'S':null;
  return `<button type="button" class="cc ${s.mod?ton(s.mod):'k7'}${ex?' exam':''}${s.annule?' annule':''}" data-seance="${esc(s.id)}"><span class="h">${h(s.debut)} à ${h(s.fin)}${ex?' · Examen':genre(s)?' · '+esc(genre(s)):''}</span>
    <span class="n">${s.mod?`<b>M${s.mod}</b> `:''}${esc(s.titre)}</span><span class="m">${esc([ex?examNom(s):coursTxt(s),s.ens].filter(Boolean).join(' · '))}</span>
    ${p||s.modif||extras(s).length?`<span class="p">${s.modif?'<span class="puce info">Modifié</span>':''}${p?`<span class="puce ${PRES[p][0]}">${PRES[p][1]}</span>`:''}${extras(s).length?`<span class="puce">${esc(extras(s).join(' · '))}</span>`:''}</span>`:''}</button>`;
}
const titre=(t,sous,droite)=>`<div class="titre"><div><h1>${t}</h1>${sous?`<p class="sous">${sous}</p>`:''}</div>${droite||''}</div>`;
const sousTitre=(...a)=>esc(a.filter(Boolean).join(' · '));

/* ---------- Accueil : la semaine et les modules en cours, sans plus ---------- */
function vueAccueil(){
  const [ns,ts]=sem();
  /* « Je suis là » : seulement un jour de cours ; le code est affiché par l’instructeur */
  const ici=coursAujourdhui().length?(presenceSignalee()?`<span class="puce ok">${ic('ok','petit')}Présence signalée</span>`:`<button type="button" class="btn primaire" data-present>${ic('present')}Je suis là</button>`):'';
  return titre('Bonjour '+esc(prenom()),sousTitre(D.eleve.classe,D.eleve.grade,`semaine ${ns} sur ${ts}`))
    +(D.prealables.length?`<section class="carte avis" id="ee-prereq"><div class="ent"><h2>Préalables à compléter</h2><small>${pl(D.prealables.length,'module','modules')}</small></div><ul class="liste mt8">${D.prealables.map(x=>{const m=M(x.mod)||{};return `<li><div class="ligne ${ton(x.mod)}"><span class="code">${codeM(x.mod)}</span><span><span class="t">${esc(m.nom||'Module '+x.mod)}</span><span class="s">Requis avant le ${esc(jourCourt(x.date))} · il manque : ${esc(x.manque.join(', '))}</span></span><span class="puce warn">À faire</span></div></li>`;}).join('')}</ul><p class="corps-p">Voyez votre enseignant ou l’administration pour les compléter avant ce cours.</p></section>`:'')
    +carteAvis()+(z=>z?`<div class="grille">${z}</div>`:'')(eeExt('accueil'))+`<div class="grille"><section class="carte s12"><div class="ent"><h2>${FDS?'La semaine qui vient':'Cette semaine'}</h2><div class="ent-act">${ici}<button type="button" class="btn" data-vue-cible="horaire">Tout l’horaire</button></div></div><div class="corps">${joursSemaine(LUNDI,true)}</div></section>
      ${prochainsExamens()}</div>`;
}
/* les changements récents de l’horaire (date, local, enseignant) : cinq au plus, un clic ouvre la séance */
function carteAvis(){
  const A=D.avis;if(!A.length) return '';
  return `<section class="carte avis" id="ee-avis"><div class="ent"><h2>Changements à l’horaire</h2><small>${pl(A.length,'changement récent','changements récents')}</small></div><ul class="liste mt8">${A.slice(0,5).map(a=>`<li><button type="button" class="ligne ${a.mod?ton(a.mod):''}" data-seance="${esc(a.id)}"><span class="code${a.mod?'':' neutre'}">${codeM(a.mod)}</span><span><span class="t">${esc(a.nom)}</span><span class="s">${a.n>1?a.n+' séances, dès le '+esc(jourLong(a.date)):esc(cap(jourLong(a.date)))} · ${esc(a.texte)}</span></span><span class="puce info">${esc(a.titre)}</span></button></li>`).join('')}</ul>${A.length>5?`<p class="corps-p">Et ${A.length-5} de plus : les séances touchées portent « Modifié » dans l’horaire.</p>`:''}</section>`;
}
/* les quatre prochains examens de la classe */
function prochainsExamens(){
  const n=new Date(), hm=pad(n.getHours())+':'+pad(n.getMinutes()), L=D.seances.filter(s=>estExam(s)&&!s.annule&&(s.date>AUJ||(s.date===AUJ&&s.fin>hm))).slice(0,4);
  return `<section class="carte s12" id="ee-examens"><div class="ent"><h2>Prochains examens</h2></div><ul class="liste mt8">${L.map(s=>`<li><button type="button" class="ligne ${s.mod?ton(s.mod):''}" data-seance="${esc(s.id)}"><span class="code exam">${codeM(s.mod)}</span><span><span class="t">${esc(s.titre)}${s.modif?' <span class="puce info">Modifié</span>':''}</span><span class="s">${esc([examNom(s),cap(jourLong(s.date)),h(s.debut)+' à '+h(s.fin),s.lieux.join(', ')].filter(Boolean).join(' · '))}</span></span><span class="puce">${dans(s.date)}</span></button></li>`).join('')||'<li class="vide">Aucun examen à venir.</li>'}</ul></section>`;
}

/* ---------- Horaire ---------- */
function vueHoraire(){
  let ctl, corps;
  if(mode==='semaine'){
    const l=parse(semaine), v=addDays(l,4);
    const per=l.getMonth()===v.getMonth()?`${dn(l)} au ${dn(v)} ${MOIS[v.getMonth()]}`:`${dn(l)} ${MOIS_C[l.getMonth()]} au ${dn(v)} ${MOIS_C[v.getMonth()]}`;
    ctl=`<button type="button" class="nav" data-sem="-1" aria-label="Semaine précédente">${ic('g')}</button><h2 class="periode" tabindex="-1"><span class="sr">Semaine du </span>${per}</h2><button type="button" class="nav" data-sem="1" aria-label="Semaine suivante">${ic('d')}</button>${semaine===LUNDI?'':`<button type="button" class="btn" data-sem="0">${FDS?'Semaine qui vient':'Cette semaine'}</button>`}`;
    corps=joursSemaine(semaine,false);
  }else{
    const [y,m]=moisVu.split('-').map(Number), prem=new Date(y,m-1,1), dern=new Date(y,m,0);
    ctl=`<button type="button" class="nav" data-mois="-1" aria-label="Mois précédent">${ic('g')}</button><h2 class="periode" tabindex="-1">${cap(MOIS[m-1])} ${y}</h2><button type="button" class="nav" data-mois="1" aria-label="Mois suivant">${ic('d')}</button>${moisVu===AUJ.slice(0,7)?'':'<button type="button" class="btn" data-mois="0">Ce mois-ci</button>'}`;
    const cells=['Lun.','Mar.','Mer.','Jeu.','Ven.'].map(j=>`<div class="ent-j">${j}</div>`);
    let d=lundi(prem);
    while(d<=dern){for(let i=0;i<5;i++){const x=addDays(d,i), s=iso(x), dans_=x.getMonth()===m-1, ss=parJour[s]||[], cg=conge(s);
        cells.push(dans_?`<button type="button" class="mj${s===AUJ?' auj':''}" data-jour="${s}" aria-label="${esc(cap(jourLong(s)))} : ${ss.length?esc(ss.map(z=>(z.mod?'M'+z.mod+' ':'')+z.titre).join(', ')):cg?esc(cg.nom):'aucun cours'}"><span class="d tnum">${x.getDate()}</span><span class="mc">${ss.map(z=>`<span class="${z.mod?ton(z.mod):'k7'}${estExam(z)?' exam':''}">${z.mod?'M'+z.mod:'•'}</span>`).join('')}</span>${cg&&!ss.length?`<span class="cg">${esc(cg.nom)}</span>`:''}</button>`:'<div class="mj hors" aria-hidden="true"></div>');}
      d=addDays(d,7);}
    corps=`<div class="mois">${cells.join('')}</div><p class="pied gauche">Touchez un jour pour voir sa semaine.</p>`;
  }
  const [ns,ts]=sem(), prochainsCg=D.ecole.conges.filter(c=>c.au>=AUJ).slice(0,4);
  return titre('Horaire',sousTitre(D.eleve.classe,D.eleve.programme),`<div class="ctl"><div class="seg" role="group" aria-label="Affichage"><button type="button" data-mode="semaine" aria-pressed="${mode==='semaine'}">Semaine</button><button type="button" data-mode="mois" aria-pressed="${mode==='mois'}">Mois</button></div></div>`)
    +`<div class="grille"><section class="carte s12"><div class="ent"><div class="ctl">${ctl}</div><div class="ent-act">${mode==='semaine'?`<button type="button" class="btn" data-imprimer="horaire">${ic('imprimer')}Imprimer la semaine</button>`:''}<button type="button" class="btn" data-agenda title="Les cours à venir de votre classe, en fichier pour l’agenda du téléphone, Outlook ou Google Agenda">${ic('present')}Ajouter à mon agenda (.ics)</button></div></div><div class="corps">${corps}</div></section>
      <section class="carte s6"><div class="ent"><h2>L’année scolaire</h2><small>${esc(D.ecole.annee)}</small></div><div class="corps"><p class="mb8"><b>Semaine ${ns}</b> sur ${ts} · du ${esc(dateLongue(D.ecole.debut))} au ${esc(dateLongue(D.ecole.fin))}</p><div class="jauge" role="img" aria-label="Semaine ${ns} sur ${ts}"><span style="width:${Math.min(100,Math.round(ns/ts*100))}%"></span></div></div></section>
      <section class="carte s6"><div class="ent"><h2>Prochains congés</h2></div><ul class="liste mt8">${prochainsCg.map(c=>`<li><div class="ligne"><span class="code neutre">${ic('soleil')}</span><span><span class="t">${esc(c.nom)}</span><span class="s">${c.du===c.au?esc(cap(jourLong(c.du))):'Du '+esc(jourLong(c.du))+' au '+esc(jourLong(c.au))}</span></span><span class="puce">${dans(c.du)}</span></div></li>`).join('')||'<li class="vide">Aucun congé à venir.</li>'}</ul></section></div>`;
}
const dans=s=>{const n=ecart(AUJ,s);return n<0?'en cours':n===0?'aujourd’hui':n===1?'demain':n<14?'dans '+n+' jours':'dans '+Math.round(n/7)+' semaines';};

/* ---------- Examens ---------- */
/* Comme l’accueil : ce qu’il faut faire en cartes de couleur côte à côte, les quatre prochains examens en colonnes comme la semaine,
   puis les derniers résultats à côté de « S’entraîner ». Le reste s’ouvre dans une fenêtre (tous les examens, tous les résultats). */
/* ce qu’il faut faire : examens blancs ouverts, reprises d’examen, grilles à reprendre */
/* s’entraîner : le menu des modules et Commencer */
/* examens blancs déjà faits : meilleur résultat, refaire */
/* Tous les examens à venir, par mois */
/* Tous mes résultats */

/* ---------- Formation ---------- */

/* ---------- Moi ---------- */
function calendrierPresences(){
  const pres={};for(const p of D.pres)(pres[p.date]=pres[p.date]||[]).push(p);
  const debut=lundi(parse(D.ecole.debut)), fin=parse(AUJ<D.ecole.fin?AUJ:D.ecole.fin);
  const cols=[];let d=debut;
  while(d<=fin){cols.push(new Date(d));d=addDays(d,7);}
  const out=[];
  ['L','M','M','J','V'].forEach((l,i)=>out.push(`<span class="jl" style="grid-column:1;grid-row:${i+2}">${l}</span>`));
  let moisPrec=-1;
  cols.forEach((w,ci)=>{
    if(w.getMonth()!==moisPrec){out.push(`<span class="mo" style="grid-column:${ci+2}">${MOIS_C[w.getMonth()]}</span>`);moisPrec=w.getMonth();}
    for(let i=0;i<5;i++){const x=addDays(w,i), s=iso(x), ss=(parJour[s]||[]).filter(z=>!z.annule), cg=conge(s), pp=pres[s];
      let cls='x', lab='';
      if(s<D.ecole.debut||s>AUJ){cls='x';}
      else if(cg&&!ss.length){cls='cg';lab=cap(jourLong(s))+' : '+cg.nom;}
      else if(ss.length&&s<AUJ){const st=pp?(pp.find(p=>p.st==='A')||pp.find(p=>p.st==='M')||pp.find(p=>p.st==='R')||pp[0]).st:null;cls=st||'n';lab=cap(jourLong(s))+' : '+(st?PRES[st][1]:'présence non prise');}
      else if(ss.length&&s===AUJ){cls='n';lab='Aujourd’hui : présence à venir';}
      out.push(`<i class="${cls}" style="grid-column:${ci+2};grid-row:${i+2}"${lab?`${cls==='P'?'':' tabindex="0"'} role="img" aria-label="${esc(lab)}" data-bulle="${esc(lab)}"`:''}></i>`);
    }
  });
  return `<div class="cal-wrap"><div class="cal">${out.join('')}</div></div>
    <p class="legende"><span><i class="P"></i>Présent</span><span><i class="R"></i>En retard</span><span><i class="M"></i>Absence motivée</span><span><i class="A"></i>Absent</span><span><i></i>Non prise</span><span><i class="cg"></i>Congé</span></p>`;
}
function vueMoi(){
  const E=D.eleve, P=statsPres(), docsOk=E.docs.filter(x=>x.recu).length, Fr=D.frais, MX=eeAppel('moi').flat();
  const RAC=[['moi-annonces','Annonces'],['moi-presences','Présences'],Fr?['moi-frais','Frais']:null,['moi-documents','Documents'],D.equip?['moi-equipement','Équipement']:null,...MX.map(x=>[x.id,x.lbl]),['moi-donnees','Mes données'],['moi-ecole','L’école']].filter(Boolean);
  const pp=Fr&&Fr.du?Math.min(100,Math.round(Fr.paye/Fr.du*100)):0;
  let cum=0;
  const ech=Fr?Fr.ech.map(e=>{cum+=e.montant;return Object.assign({},e,{paye:cum<=Fr.paye});}):[];
  return titre('Moi',sousTitre(E.classe,E.numero!==''?'n° '+E.numero:''))
    +`<nav class="raccourcis" aria-label="Aller à une section">${RAC.map(([id,l])=>`<button type="button" data-section="${id}">${l}</button>`).join('')}</nav>`
    +`<div class="grille"><section class="carte s4 ident"><div class="haut">${E.photo?`<img class="avatar photo" src="${esc(E.photo)}" alt="">`:`<span class="avatar" aria-hidden="true">${esc(initiales())}</span>`}<div><h2>${esc(E.nom)}</h2><p>${esc([E.grade,E.classe].filter(Boolean).join(' · '))}</p></div></div>
        <dl class="kv">${D.ecole.programme?`<dt>Programme</dt><dd>${esc(D.ecole.programme)}</dd>`:''}${E.principal?`<dt>Enseignant principal</dt><dd>${esc(E.principal)}</dd>`:''}${E.service?`<dt>Service parrain</dt><dd>${esc(E.service)}</dd>`:''}${E.courriel?`<dt>Courriel</dt><dd class="coord"><span>${esc(E.courriel)}</span></dd>`:''}${E.tel?`<dt>Téléphone</dt><dd class="coord tnum"><span>${esc(E.tel)}</span></dd>`:''}</dl>${locked()&&mdpPossible()?'<div class="actions"><button type="button" class="btn" data-cf="mdp">Changer mon mot de passe</button></div>':''}</section>
      <section class="carte s8" id="moi-presences"><div class="ent"><h2 tabindex="-1">Mes présences</h2><small>depuis la rentrée</small></div><div class="corps">
        <div class="tuiles t2"><div class="tuile"><span class="lbl">Présence</span><span class="val">${P.taux!=null?P.taux+' %':'—'}</span></div><div class="tuile"><span class="lbl">Retards</span><span class="val">${P.st.R}</span></div></div>
        ${calendrierPresences()}</div>
</section>
      ${Fr?`<section class="carte s4" id="moi-frais"><div class="ent"><h2 tabindex="-1">Mes frais</h2><small>${argent(Fr.paye)} payés</small></div><div class="corps"><p class="mb8"><b>${argent(Fr.paye)}</b> sur ${argent(Fr.du)}</p><div class="jauge ok" role="img" aria-label="${pp} % payé"><span style="width:${pp}%"></span></div></div>
        ${ech.length?`<ul class="liste bord-h">${ech.map(e=>`<li><div class="ligne"><span class="code neutre">${e.paye?ic('ok'):ic('horloge')}</span><span><span class="t">${argent(e.montant)}</span><span class="s">${esc(e.nom)}${e.date?' · '+esc(dateLongue(e.date)):''}</span></span>${e.paye?'<span class="puce ok">Payé</span>':e.date&&e.date<AUJ?'<span class="puce bad">En retard</span>':e.date?`<span class="puce">${dans(e.date)}</span>`:'<span class="puce warn">À payer</span>'}</div></li>`).join('')}</ul>`:''}</section>`:''}
      <section class="carte s4" id="moi-documents"><div class="ent"><h2 tabindex="-1">Documents d’admission</h2><small>${docsOk} sur ${E.docs.length}</small></div><ul class="liste mt8">${E.docs.map(x=>`<li><div class="ligne"><span class="code neutre">${x.recu?ic('ok'):ic('doc')}</span><span><span class="t">${esc(x.nom)}</span><span class="s">${x.recu?'Reçu le '+esc(dateLongue(String(x.recu).slice(0,10))):'À remettre'}</span></span>${x.recu?'<span class="puce ok">Reçu</span>':'<span class="puce warn">Manquant</span>'}</div></li>`).join('')}</ul></section>
      ${D.equip?`<section class="carte s4" id="moi-equipement"><div class="ent"><h2 tabindex="-1">Mon équipement</h2><small>${D.equip.length} prêté${D.equip.length>1?'s':''}</small></div>${D.equip.length?`<ul class="liste mt8">${D.equip.map(q=>`<li><div class="ligne"><span class="code neutre">${ic('casque')}</span><span><span class="t">${esc(q.nom)}</span><span class="s">${esc([q.code,q.taille?'taille '+q.taille:''].filter(Boolean).join(' · '))}</span></span><span class="puce">Prêté</span></div></li>`).join('')}</ul>`:'<p class="vide">Aucun équipement prêté.</p>'}</section>`:''}
      ${MX.map(x=>x.html).join('')}<section class="carte s4" id="moi-donnees"><div class="ent"><h2 tabindex="-1">Mes données</h2><small>Loi 25</small></div><div class="corps">
        <p class="mb8"><b>Photo de profil</b> : ${E.photoOk?`<span class="puce ok">J’y consens</span>${E.photoOkLe?' depuis le '+esc(dateLongue(E.photoOkLe)):''}`:'<span class="puce warn">Pas de consentement</span>'}</p>
        <p class="aide mt0" id="moi-photo-avis">${E.photoOk?'Votre photo peut paraître dans le site (listes, menu, votre espace).':'Sans votre consentement, votre photo ne paraît nulle part dans le site, sauf dans votre dossier à l’administration.'}</p>
        ${E.moi?`<p class="mt8"><b>Mon dossier</b> : téléchargez tout ce que le site garde sur vous (fichier JSON).</p><div class="actions"><button type="button" class="btn" id="moi-export" data-cf="export">${ic('doc')}Exporter mon dossier</button></div>`:'<p class="aide">Aperçu : l’élève fait ces choix depuis son propre compte.</p>'}</div></section>
      <section class="carte s4" id="moi-ecole"><div class="ent"><h2 tabindex="-1">L’école</h2></div><div class="corps"><dl class="kv"><dt>Nom</dt><dd>${esc(D.ecole.nom||'—')}</dd>${D.ecole.lieux.map(l=>`<dt>${esc(l.role||'Adresse')}</dt><dd>${esc(l.adresse)}</dd>`).join('')}${D.ecole.tel?`<dt>Téléphone</dt><dd class="tnum"><a href="${esc(telLien(D.ecole.tel))}">${esc(D.ecole.tel)}</a></dd>`:''}${D.ecole.courriel?`<dt>Courriel</dt><dd><a href="mailto:${esc(D.ecole.courriel)}">${esc(D.ecole.courriel)}</a></dd>`:''}</dl><p class="mt8"><a href="#confidentialite" data-cf="conf">Confidentialité et renseignements personnels</a></p></div></section></div>`;
}

/* ---------- feuilles de détail ---------- */
/* Pendant qu’une fenêtre est ouverte, le reste de la page est inerte : le focus et le lecteur d’écran restent dedans.
   À la fermeture, le focus revient au bouton qui l’a ouverte (retrouvé par sa clé si la page a été redessinée). */
let retour=null;
const FOND=['#apercu','.bandeau','#vue'];
const CLES=['data-seance','data-module','data-blanc','data-eval','data-sem','data-mois','data-mode','data-jour','data-passes','data-present','data-releve','data-imprimer','data-entr','data-section','data-vue-cible','data-reviser','data-tous-examens','data-tous-res'];
function cleDe(el){if(!el||!el.hasAttribute)return null;for(const a of CLES)if(el.hasAttribute(a)){const v=el.getAttribute(a);return v?`[${a}="${CSS.escape(v)}"]`:`[${a}]`;}return el.id?'#'+CSS.escape(el.id):null;}
function ouvrirFeuille(html,cible,large){
  const f=$('#feuille');
  if(f.hidden){const a=actif();retour={el:a,cle:cleDe(a)};}
  f.innerHTML=html;f.classList.toggle('large',!!large);f.hidden=false;$('#voile').hidden=false;document.body.style.overflow='hidden';bulle.hidden=true;
  for(const s of FOND)$(s).inert=true;
  f.scrollTop=0;
  const b=(cible&&f.querySelector(cible))||f.querySelector('.fermer');if(b)b.focus();
}
function fermerFeuille(){
  const f=$('#feuille');if(f.hidden)return;
  f.hidden=true;f.innerHTML='';f.classList.remove('large');$('#voile').hidden=true;document.body.style.overflow='';
  for(const s of FOND)$(s).inert=false;
  ETAT.entr=null;ETAT.justeSigne=null;ETAT.vueTent=null;
  const r=retour;retour=null;
  const el=r&&(r.el&&r.el.isConnected&&R.contains(r.el)?r.el:r.cle?$('#vue '+r.cle):null);
  (el||$('#vue')).focus({preventScroll:!el});
}
const haut=(t,s)=>`<div class="haut"><div><h2 id="f-titre">${t}</h2>${s?`<p>${s}</p>`:''}</div><button type="button" class="fermer" data-fermer aria-label="Fermer">${ic('x')}</button></div>`;
function feuilleSeance(id){
  const s=D.seances.find(x=>x.id===id);if(!s)return;const m=M(s.mod), ex=estExam(s), p=s.date<AUJ?presence(s):null;
  const rows=[['Date',cap(jourLong(s.date))],['Heures',h(s.debut)+' à '+h(s.fin)],ex?['Examen',examNom(s)]:['Cours',coursTxt(s).replace(/^Cours /,'')],['Genre',genre(s)],['Enseignant',s.ens],['Lieu',s.lieux.join(', ')],s.modif?[s.modif.titre,s.modif.texte]:null,
    m?['Module',`M${s.mod} · ${m.hT+m.hP} h au programme${m.u?' · '+m.u+' unité'+(m.u>1?'s':''):''}`]:null,extras(s).length?['À noter',extras(s).join(', ')]:null,p?['Ma présence',PRES[p][1]]:null].filter(r=>r&&r[1]);
  ouvrirFeuille(haut(`${s.mod?'M'+s.mod+' · ':''}${esc(s.titre)}`,esc(D.eleve.classe))+`<dl class="kv">${rows.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`
    +(s.annule?'<p class="remarque">Cette séance est annulée.</p>':'')+eeExt('seance',s)
    +(s.mod&&MODS.some(x=>x.c===s.mod)?`<div class="actions"><button type="button" class="btn" data-module="${s.mod}">Voir le module M${s.mod}</button></div>`:''));
}
function feuilleModule(c){
  const x=MODS.find(z=>z.c===+c);if(!x)return;
  const gr=D.grilles.filter(g=>g.mod===x.c), der=derniersEssais();
  ouvrirFeuille(haut(`M${x.c} · ${esc(x.m.nom)}`,sousTitre(x.m.charge,`${x.m.hT} h de théorie, ${x.m.hP} h de pratique`,x.m.u?`${x.m.u} unité${x.m.u>1?'s':''}`:''))
    +`<p class="mb8"><b>${heures(x.fait)} h</b> suivies sur ${heures(x.tot)} h</p><div class="jauge" role="img" aria-label="${heures(x.fait)} heures sur ${heures(x.tot)}"><span style="width:${x.tot?Math.round(x.fait/x.tot*100):0}%"></span></div>`
    +(gr.length?`<ul class="liste">${gr.map(g=>{const e=der[g.id], dedans=`<span class="code neutre">${ic('ok')}</span><span><span class="t">${esc(g.nom)}</span><span class="s">Grille pratique${e?' · essai '+e.essai+', '+esc(jourCourt(e.date)):''}</span></span>${e?(e.res==='reussi'?'<span class="puce ok">Réussie</span>':'<span class="puce warn">À reprendre</span>'):'<span class="puce">À venir</span>'}`;
      return e?`<li><button type="button" class="ligne" data-eval="${esc(e.id)}">${dedans}</button></li>`:`<li><div class="ligne">${dedans}</div></li>`;}).join('')}</ul>`:'')
    +`<ul class="liste">${x.ss.map(s=>ligneSeance(s,true)).join('')}</ul>`+eeExt('module',x.c));
}
/* ---------- condition physique : chaque épreuve, son dernier résultat, l’écart au seuil, la courbe (14-physique.js) ---------- */
/* ---------- photos d’une évaluation : les vignettes s’agrandissent dans une feuille ---------- */
/* ---------- évaluation pratique : les étapes, le commentaire, les signatures ; l’élève signe ici ---------- */

/* ---------- « Je suis là » : le code de la séance, affiché par l’instructeur ---------- */
const clePres=()=>'pn-ee-pres:'+D.eleve.id;
function feuillePresence(err,val){
  if(presenceSignalee()){const p=ETAT.presence;
    ouvrirFeuille(haut('Présence signalée',esc(cap(jourLong(AUJ))))+`<p class="confirm" id="pres-ok" tabindex="-1">${ic('ok')}Signalée à ${esc(p.heure)} avec le code ${esc(p.code)}.</p><p class="aide">Votre instructeur la confirme dans la feuille de présences de la séance.</p><div class="actions"><button type="button" class="btn" data-fermer>Fermer</button></div>`,'#pres-ok');return;}
  const ss=coursAujourdhui();
  ouvrirFeuille(haut('Je suis là',esc(ss.map(s=>(s.mod?'M'+s.mod+' · ':'')+s.titre+' · '+h(s.debut)+' à '+h(s.fin)).join(' ; ')))
    +`<form id="f-pres" novalidate><label class="lbl-champ" for="code-pres">Code de la séance</label><input id="code-pres" class="code-in" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(val||'')}" aria-describedby="aide-pres${err?' err-pres':''}"${err?' aria-invalid="true"':''}>
      <p class="aide" id="aide-pres">Le code de 6 caractères est affiché par votre instructeur. Avec l’appareil photo du téléphone, vous pouvez aussi scanner son code QR.</p>${err?`<p class="erreur" id="err-pres" role="alert">${esc(err)}</p>`:''}
      <div class="actions"><button type="submit" class="btn primaire">Signaler ma présence</button></div></form>`,'#code-pres');
}
async function envoyerPresence(){
  const v=($('#code-pres')||{}).value||'', c=v.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(c.length!==6){feuillePresence('Le code a 6 caractères : des lettres et des chiffres.',v);return;}
  if(!peutAgir()){pasIci();return;}
  if(S.busy)return;
  const ok=await qrSend(c);
  if(!ok){feuillePresence('La présence n’a pas pu être signalée. Vérifiez le code et réessayez.',v);return;}
  ETAT.presence={date:AUJ,code:c,heure:heureDe(new Date())};garder(clePres(),ETAT.presence);
  feuillePresence();rendre(false);
}

/* ---------- examens blancs : les questions une à une, le temps qui reste, puis la correction ---------- */
/* une réponse : gardée tout de suite sur l’appareil, puis enregistrée */

/* ---------- s’entraîner : la réponse et l’explication tout de suite, rien n’est noté ---------- */

/* ---------- à imprimer : l’horaire de la semaine et le relevé de formation ---------- */
const actionsImpr=()=>`<div class="actions"><button type="button" class="btn primaire" data-print>${ic('imprimer')}Imprimer</button><button type="button" class="btn" data-fermer>Fermer</button></div>`;
const tabWrap=(l,t)=>`<div class="tab-wrap" tabindex="0" role="region" aria-label="${l}"><table class="tab">${t}</table></div>`;
function feuilleHoraire(){
  const l=parse(semaine), v=addDays(l,4), jours=[0,1,2,3,4].map(i=>iso(addDays(l,i))), lieux=jours.some(d=>(parJour[d]||[]).some(s=>s.lieux.length)), nc=lieux?4:3;
  const per=`du ${dn(l)} ${l.getMonth()===v.getMonth()?'':MOIS[l.getMonth()]+' '}au ${dn(v)} ${MOIS[v.getMonth()]} ${v.getFullYear()}`;
  const rows=jours.map(d=>{const ss=parJour[d]||[], cg=conge(d), j=`<th scope="row"${ss.length>1?` rowspan="${ss.length}"`:''}>${esc(cap(jourLong(d)))}</th>`;
    if(!ss.length)return `<tr>${j}<td colspan="${nc}">${cg?esc(cg.nom):'Aucun cours'}</td></tr>`;
    return ss.map((s,i)=>`<tr>${i?'':j}<td class="tnum nw">${h(s.debut)} à ${h(s.fin)}</td><td>${s.mod?`<b>M${s.mod}</b> `:''}${esc(s.titre)}${estExam(s)?' · <b>examen</b>':''}${s.annule?' · annulé':''}${s.modif?' · modifié':''}</td><td>${esc(s.ens||'')}</td>${lieux?`<td>${esc(s.lieux.join(', '))}</td>`:''}</tr>`).join('');}).join('');
  ouvrirFeuille(haut('Horaire de la semaine',sousTitre(D.eleve.nom,D.eleve.classe,per))
    +tabWrap('Horaire de la semaine',`<thead><tr><th scope="col">Jour</th><th scope="col">Heures</th><th scope="col">Séance</th><th scope="col">Enseignant</th>${lieux?'<th scope="col">Lieu</th>':''}</tr></thead><tbody>${rows}</tbody>`)+actionsImpr(),null,true);
}
function imprimer(){try{window.print();}catch(e){}}

/* ---------- bulle d’information (calendrier des présences) ---------- */
function montrerBulle(el,html){
  bulle.innerHTML=html;bulle.hidden=false;
  const r=el.getBoundingClientRect(), b=bulle.getBoundingClientRect();
  let x=r.left+r.width/2-b.width/2+window.scrollX, y=r.top-b.height-8+window.scrollY;
  x=Math.max(8+window.scrollX,Math.min(x,window.scrollX+document.documentElement.clientWidth-b.width-8));
  if(r.top-b.height-8<0) y=r.bottom+8+window.scrollY;
  bulle.style.left=x+'px';bulle.style.top=y+'px';
}
function bulleDe(el){
  if(el.dataset.bulle){const sp=document.createElement('span');sp.textContent=el.dataset.bulle;return sp.outerHTML;}
  return '';
}
R.addEventListener('pointerover',e=>{const el=e.target.closest&&e.target.closest('[data-bulle]');if(el){const x=bulleDe(el);if(x)montrerBulle(el,x);}});
R.addEventListener('pointerout',e=>{const el=e.target.closest&&e.target.closest('[data-bulle]');if(el)bulle.hidden=true;});
R.addEventListener('focusin',e=>{const el=e.target.closest&&e.target.closest('[data-bulle]');if(el){const x=bulleDe(el);if(x)montrerBulle(el,x);}else bulle.hidden=true;});

/* ---------- rendu et événements ---------- */
function rendre(focus){
  if(!D)return;
  /* garder le focus sur le même bouton quand la page se redessine (semaine suivante, Mois, jours passés…) */
  const a=actif(), garde=!focus&&$('#feuille').hidden&&a&&$('#vue').contains(a)?cleDe(a):null;
  bandeau();bulle.hidden=true;
  const v=$('#vue');
  v.innerHTML=vue==='horaire'?vueHoraire():vue==='moi'?vueMoi():vuesX().some(v=>v.k===vue)?vueX(vue):vueAccueil();
  if(vue==='moi'&&nonLues().length){for(const x of nonLues())ETAT.lues.add(x.id);garder('pn-ee-lues:'+D.eleve.id,[...ETAT.lues].slice(-200));bandeau();}
  /* Mes présences : le calendrier de l’année s’ouvre au mois courant (à droite), pas sur août */
  if(vue==='moi'){const cw=$('#vue .cal-wrap');if(cw)cw.scrollLeft=cw.scrollWidth;}
  if(focus) v.focus({preventScroll:true});
  else if(garde){const el=$('#vue '+garde)||(/data-(sem|mois|jour)/.test(garde)?$('#vue .periode'):null);if(el)el.focus({preventScroll:true});}
}
function allerA(k,focus){vue=lesVues().some(x=>x[0]===k)?k:'accueil';if(location.hash.slice(1)!==vue){try{history.replaceState(null,'','#'+vue);}catch(e){location.hash=vue;}}window.scrollTo(0,0);rendre(focus);}
/* un geste va au premier module qui le reconnaît (il rend true) */
const eeGeste=(k,...a)=>{for(const [n,x] of eeMods()) if(x[k]) try{if(x[k](X,...a)) return true;}catch(e){optPanne(OPT[n],'eleve.'+k,e);return true;}return false;};
R.addEventListener('click',e=>{
  if(e.target.id==='voile'){fermerFeuille();return;}
  const t=e.target.closest('button');if(!t||t.disabled||!D)return;
  const d=t.dataset;
  if('fermer' in d){fermerFeuille();return;}
  if(eeGeste('clic',d,t)) return;
  if(d.role){setRole(d.role);return;}
  if('sortir' in d){jrBye().then(()=>{if(window.__AUTH)window.__AUTH.signOut();});return;}
  if(d.vue){allerA(d.vue,true);return;}
  if(d.vueCible){fermerFeuille();allerA(d.vueCible,true);return;}
  if(d.seance){feuilleSeance(d.seance);return;}
  if(d.module){feuilleModule(d.module);return;}
  if('present' in d){feuillePresence();return;}
  if('passes' in d){ETAT.passes=!ETAT.passes;rendre(false);return;}
  if(d.imprimer){feuilleHoraire();return;}
  if('agenda' in d){agEleve();return;}
  if('print' in d){imprimer();return;}
  if(d.section){const s=$('#'+d.section);if(s){s.scrollIntoView({block:'start'});const hh=s.querySelector('h2');if(hh)hh.focus({preventScroll:true});}return;}
  if(d.mode){mode=d.mode;rendre(false);return;}
  if(d.sem!=null){const n=+d.sem;semaine=n===0?LUNDI:iso(addDays(parse(semaine),7*n));rendre(false);return;}
  if(d.mois!=null){const n=+d.mois;if(n===0)moisVu=AUJ.slice(0,7);else{const [y,m]=moisVu.split('-').map(Number);const x=new Date(y,m-1+n,1);moisVu=x.getFullYear()+'-'+pad(x.getMonth()+1);}rendre(false);return;}
  if(d.jour){semaine=iso(lundi(parse(d.jour)));mode='semaine';rendre(false);return;}
});
R.addEventListener('change',e=>{
  if(e.target.id==='ap-eleve'){const el=byId(S.data.eleves,e.target.value);if(el){S.student=el.id;if(el.groupe)S.group=el.groupe;savePrefs();render();}return;}
  if(e.target.id==='entr-mod'){ETAT.entrMod=+e.target.value;return;}
  eeGeste('change',e.target);
});
R.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='f-pres')envoyerPresence();else eeGeste('submit',e.target);});
R.addEventListener('input',e=>{eeGeste('input',e.target);});
R.addEventListener('keydown',e=>{
  if(e.key==='Escape'){fermerFeuille();bulle.hidden=true;return;}
  /* Tab reste dans la fenêtre ouverte : du dernier élément au premier, et l’inverse avec Maj */
  if(e.key==='Tab'){const f=$('#feuille');if(f.hidden)return;
    const L=[...f.querySelectorAll('button,[href],input,select,textarea,[tabindex="0"]')].filter(x=>!x.disabled&&x.getClientRects().length);if(!L.length)return;
    const a=actif(), dedans=f.contains(a);
    if(e.shiftKey&&(a===L[0]||!dedans)){e.preventDefault();L[L.length-1].focus();}
    else if(!e.shiftKey&&(a===L[L.length-1]||!dedans)){e.preventDefault();L[0].focus();}}
});
window.addEventListener('hashchange',()=>{if(!EE.on||!D)return;const k=location.hash.slice(1);if(k&&k!==vue&&lesVues().some(x=>x[0]===k))allerA(k,false);});
let premiere=true;

return {
  /* les données du site ont changé (ou l’élève affiché) : on redessine seulement si ce que voit l’élève a changé */
  maj(nd){
    barreApercu();
    if(!nd){
      D=null;cle='';
      const v=$('#vue');
      const msg=!allLoaded()?'<div class="titre"><div><h1>Chargement…</h1><p class="sous">L’horaire et votre dossier arrivent.</p></div></div>'
        :'<div class="titre"><div><h1>Aucun élève</h1><p class="sous">'+(locked()?'Votre compte n’est relié à aucune fiche d’élève : écrivez à l’administration de l’école.':'Ajoutez des élèves (Élèves et personnel) pour voir leur espace.')+'</p></div></div>';
      if(v._m!==msg){v.innerHTML=msg;v._m=msg;$('#onglets').innerHTML='';$('#qui').innerHTML='';}
      return;
    }
    $('#vue')._m='';
    if(nd.eleve.id!==qui){qui=nd.eleve.id;fermerFeuille();ETAT=nouvelEtat();semaine='';moisVu='';eeAppel('reset');
      ETAT.lues=new Set(lire('pn-ee-lues:'+qui,[]));ETAT.presence=lire('pn-ee-pres:'+qui,null);}
    const k=JSON.stringify(nd);
    if(k===cle&&!premiere) return;
    cle=k;calc(nd);
    if(premiere){premiere=false;const x=location.hash.slice(1);vue=lesVues().some(y=>y[0]===x)?x:'accueil';}
    /* les styles des modules, arrivés après la page */
    {const st=$('#ee-x-css'), css=eeMods().length?EE_X_CSS+'\n'+eeModsCSS():'';if(st.textContent!==css) st.textContent=css;}
    rendre(false);eeAppel('maj');
  },
  quitte(){fermerFeuille();premiere=true;cle='';}
};
}
