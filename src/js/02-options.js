/* ---------- Options : les modules qu’on ajoute au site ou non ----------
   Un module est un dossier à part (Pompier note/<nom>/), copié dans src/options/<nom>/ par node outils/options.js <nom> on|off,
   puis construit dans un fichier à lui, options/<nom>.js. Le fichier est là : le module s’affiche. Pas de fichier : le site
   fonctionne sans lui, et ses données restent dans la base.
   Le fichier voit tout le code du site et s’inscrit avec addOption(nom, { ... }). Le site, lui, ne passe que par opt(nom),
   optAll() et les fonctions opt… ci-dessous : rien ne manque quand le module n’est pas là, et un module en panne n’arrête
   pas le site. Chaque prise est décrite, avec un exemple, dans outils/MODULES.md. */
const OPTIONS=[/*@@OPTIONS@@*/];
const OPT_VER='@@OPT_VER@@';
const OPT={};
const opt=k=>OPT[k]||null;
const optAll=()=>OPTIONS.map(opt).filter(Boolean);
/* Les réglages qui n’ont de sens qu’avec une option */
const OPT_ROWS={stock:'stock',equipEl:'stock',compta:'compta',compteEl:'compta',paieEns:'compta'};
const optRow=k=>!OPT_ROWS[k]||!!OPT[OPT_ROWS[k]];
/* Les fichiers présents s’inscrivent ; un fichier absent ne change rien */
function optLoad(){return Promise.all(OPTIONS.filter(k=>!OPT[k]).map(k=>loadScript(`options/${k}.js?v=${OPT_VER}`).catch(()=>{})));}
/* Une erreur dans un module : signalée une fois par prise (elle va dans l’Historique comme les autres), et le site continue */
const _optP=new Set();
function optPanne(o,k,e){const c=(OPTIONS.find(n=>OPT[n]===o)||'')+'|'+k;if(_optP.has(c)) return;_optP.add(c);setTimeout(()=>{throw e;},0);}
/* Appelle la prise k de chaque module qui l’a : la liste de ce qu’ils rendent (rien : sauté) */
function optDo(k,...a){const out=[];for(const o of optAll()) if(typeof o[k]==='function') try{const v=o[k](...a);if(v!=null&&v!==false) out.push(v);}catch(e){optPanne(o,k,e);}return out;}
const optListe=(k,...a)=>optDo(k,...a).flat();
const optHTML=(k,...a)=>optDo(k,...a).filter(x=>typeof x==='string').join('');
/* Donne l’événement aux modules, un à la fois, jusqu’à celui qui le reconnaît (il rend true) */
async function optGeste(k,...a){for(const o of optAll()) if(o[k]) try{if(await o[k](...a)) return true;}catch(e){optPanne(o,k,e);toast('Cette action n’a pas pu se terminer.','bad');return true;}return false;}
const optPage=o=>{try{return o.page();}catch(e){optPanne(o,'page',e);return emptyBox('Cette page n’a pas pu s’afficher','Le reste du site fonctionne. Rechargez la page ; si cela continue, avisez l’administration.');}};
/* Les collections déclarées par les modules présents : { col, cle, lbl, cat, prive, lent, eleve, sauve, option } */
const optCols=()=>OPTIONS.flatMap(n=>OPT[n]?(OPT[n].cols||[]).map(c=>Object.assign({option:n},c)):[]);
/* Une séance qui porte des données d’un module (résultats…) : le générateur ne la remplace pas */
const optFige=key=>optDo('fige',key).some(Boolean);
/* Un élève (« eleve ») ou un membre du personnel (« personnel ») vient d’être supprimé */
async function optRetire(sorte,id){for(const o of optAll()) if(o.retire) try{await o.retire(sorte,id);}catch(e){optPanne(o,'retire',e);}}

function addOption(k,def){
  if(!OPTIONS.includes(k)) OPTIONS.push(k);
  OPT[k]=def;
  if(def.sub) SUBNAV[k]=def.sub;
  if(def.shapes) Object.assign(DR_SHAPES,def.shapes);
  if(def.icones) Object.assign(IC,def.icones);
  for(const [c,v] of Object.entries(def.donnees||{})) if(LIVE()[c]===undefined) LIVE()[c]=v;
  if(def.titre) HEAD[k]=def.titre;
  if(def.vues) VIEW_PAGES.push(k);
  if(def.filtres&&!SV_PAGES.includes(k)) SV_PAGES.push(k);
  for(const [r,x] of Object.entries(def.nav||{})) optNav(k,r,x);
  for(const c of def.cols||[]){
    if(c.sauve!==false&&!SG_COLS.some(x=>x[0]===c.col)) SG_COLS.push([c.col,c.lbl||c.col,k]);
    if(c.prive) JR_PRIVE.add(c.col);
    if(c.lent) JR_LENT.add(c.col);
    if(c.cat) JR_COL[c.col]=c.cat;
  }
  if(def.histo) Object.assign(JR_CAT,def.histo);
  if(def.reglages) PS_TABS.push([def.reglages.k||k,def.reglages.l,def.reglages.i||'gear']);
  for(const [A,L] of [[NF_OPT,def.notifsOpt],[PERM_OPT,def.permsOpt],[PERM_EL,def.permsElOpt],[LISTES,def.listes]]) for(const x of L||[]) if(!A.some(y=>y[0]===x[0])) A.push(x);
  for(const [r,x] of Object.entries(def.roles||{})) optRole(r,x);
}
/* L’entrée d’un module dans le menu d’un rôle : { lbl, ic, apres, sec, avec, todo }
   avec : la page devient un onglet de cette entrée ; apres : placée juste après cette entrée ; sec : dans cette section
   (créée au besoin avant « Administration ») ; sinon, avant les comptes ou le profil. */
function optNav(k,r,x){
  const N=NAV[r];if(!N||N.some(n=>n[0]===k||(n[4]||[]).includes(k))) return;
  TAB_LBL[k]=x.lbl;if(x.ic) TAB_IC[k]=x.ic;
  const g=x.avec&&N.find(n=>n[0]===x.avec);
  if(g){g[4]=(g[4]||[g[0]]).concat(k);if(!TAB_LBL[g[0]]) TAB_LBL[g[0]]=g[1];return;}
  const fin=()=>{const i=N.findIndex(n=>n[0]===(r==='admin'?'comptes':'profil'));return i<0?N.length:i;}, e=[k,x.lbl,x.ic||'layers'];
  let i=x.apres?N.findIndex(n=>n[0]===x.apres)+1:0;
  if(!i&&x.sec){let sec='';N.forEach((n,j)=>{if(n[3])sec=n[3];if(sec===x.sec)i=j+1;});if(!i){i=fin();e[3]=x.sec;}}
  N.splice(i||fin(),0,e);
  if(r==='admin'&&!MENU_OPT.some(m=>m[0]===k)) MENU_OPT.push([k,x.lbl]);
}
/* Un rôle de plus (ex. un service incendie) : { lbl, pluriel, chip, acces, espace, champ, choisir, fiches(), nav, page, profil(P) } */
const ROLE_X={};
function optRole(r,x){
  ROLE_X[r]=x;ROLE_LBL[r]=x.lbl;ROLE_CHIP[r]=x.chip||'k4';ACCESS[r]=x.acces||'Lecteur';
  if(!ROLES.includes(r)) ROLES.push(r);
  if(!NAV[r]) NAV[r]=x.nav||[];
}
const roleFiche=(r,id)=>ROLE_X[r]&&ROLE_X[r].fiches?ROLE_X[r].fiches().find(f=>f.id===id)||null:null;

/* ---- Lire les données d’un module ---- */
const _docs=q=>q.docs.map(d=>Object.assign({},d.data(),{id:d.id}));
/* Toute la collection c dans S.data[cle] ; q(ref) peut la filtrer. Un refus donne une liste vide. */
function ecoute(c,cle,q){
  const fin=L=>{LIVE()[cle]=L;S.loaded[cle]=true;schedule();};
  try{return (q?q(col(c)):col(c)).onSnapshot(s=>fin(_docs(s)),()=>fin([]));}catch(e){fin([]);return ()=>{};}
}
/* Chacun ce qu’il a le droit de lire, à appeler dans render() : l’administration tout ; l’enseignant tout (enseignant:true),
   rien (false) ou les siens (le nom du champ) ; l’élève les siens (eleve : le nom du champ, ou false) ; un autre rôle, par son nom.
   La lecture suit le compte : elle recommence s’il change. */
const _moi={};
function ecouteMoi(c,cle,o){
  if(!DB||S.conn!=='shared'||S.archive) return;
  const a=locked()?myAcct():null, r=a?a.role:'', f=r==='teacher'?o.enseignant:r==='student'?o.eleve:r?o[r]:null;
  const who=a?(f===true?'*':f&&a.ref?f+'|'+a.ref:''):S.canAdmin!==false?'*':S.canWrite!==false&&o.enseignant===true?'*':'';
  const m=_moi[c+'|'+cle]||(_moi[c+'|'+cle]={who:null,off:null});
  if(m.who===who) return;
  if(m.off) try{m.off();}catch(e){}
  m.who=who;m.off=null;
  if(LIVE()[cle]===undefined||LIVE()[cle].length) LIVE()[cle]=[];
  if(!who) return;
  const i=who.indexOf('|');
  m.off=ecoute(c,cle,q=>{const z=who==='*'?q:q.where(who.slice(0,i),'==',who.slice(i+1));return o.filtre?o.filtre(z):z;});
}
/* Les styles d’une option arrivent avec son fichier, après ceux du site */
function optStyles(css){const x=document.createElement('style');x.textContent=css;document.head.appendChild(x);}
