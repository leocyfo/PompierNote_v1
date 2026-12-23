/* ---------- Langue : français (par défaut) ou anglais ----------
   Le site est écrit en français. En anglais, la page se traduit à l’affichage : un observateur (MutationObserver) regarde
   chaque texte ajouté ou changé dans la page (et dans l’espace élève, qui a son propre arbre : Shadow DOM) et le remplace
   par sa traduction, s’il y en a une ; les attributs lus par les lecteurs d’écran (aria-label, title, placeholder, alt) et
   le titre de l’onglet aussi. Rien ne change dans les données : les noms, les notes et ce que les gens écrivent restent tels
   quels (seuls les textes connus de l’interface sont dans le dictionnaire).
   Le dictionnaire (site/en.js, construit depuis src/i18n/en/*.json par outils/construire.js) ne se charge qu’en anglais.
   Il contient des textes exacts ({ "Texte français": "English text" }) et des modèles avec des valeurs
   ({ "@N actions": "@N actions", "@N élèves sans stage": "@N students without an internship" }) où @N est un nombre et
   @T un texte quelconque.
   Choix : localStorage « pn-langue » (fr | en) ; un bouton FR | EN sur l’écran de connexion et dans le menu. */
/* manque : les textes affichés sans traduction (pour compléter le dictionnaire : langManque() dans la console) */
const LANG={code:'fr',dict:null,pats:[],idx:new Map(),gen:[],enVals:new Set(),cache:new Map(),orig:new WeakMap(),obs:[],busy:false,loading:null,manque:new Set()};
const langManque=()=>[...LANG.manque].sort();
const langCode=()=>{try{return localStorage.getItem('pn-langue')==='en'?'en':'fr';}catch(e){return 'fr';}};
function langNorm(s){return String(s).replace(/\s+/g,' ').trim();}
/* les mots (3 lettres ou plus) d’un texte : un modèle n’est essayé que si le texte contient son mot le plus long */
const langMots=s=>s.toLowerCase().match(/[a-zà-ÿœæ’']{3,}/g)||[];
function langPrep(D){
  LANG.dict=new Map();LANG.pats=[];LANG.idx=new Map();LANG.gen=[];LANG.enVals=new Set();LANG.cache=new Map();
  for(const [fr,en] of Object.entries(D||{})){
    if(!en) continue;
    LANG.enVals.add(langNorm(en));
    if(/@[NT]/.test(fr)){
      const keys=[], nf=langNorm(fr);
      const re=new RegExp('^'+nf.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/@([NT])(\d?)/g,(m,k,i)=>{keys.push('@'+k+i);return k==='N'?'(\\d[\\d\\s\u00a0\u202f]*(?:[.,]\\d+)?)':'(.+?)';})+'$');
      const mots=langMots(nf.replace(/@[NT]\d?/g,' '));
      LANG.pats.push({re,keys,en,mot:mots.sort((x,y)=>y.length-x.length)[0]||''});
    }else LANG.dict.set(langNorm(fr),en);
  }
  LANG.pats.sort((a,b)=>b.re.source.length-a.re.source.length);
  LANG.pats.forEach((p,i)=>{p.rang=i;if(!p.mot)LANG.gen.push(p);else{if(!LANG.idx.has(p.mot))LANG.idx.set(p.mot,[]);LANG.idx.get(p.mot).push(p);}});
}
/* remplace @N, @N2, @T1… en une passe (sinon @N abîmerait @N2) ; le contenu d’un @T est lui-même traduit (dates, listes) */
function langFill(p,m,prof){
  const val={};p.keys.forEach((k,i)=>{const v=m[i+1];val[k]=k[1]==='T'?(langT0(v,prof+1)??v):v;});
  return p.en.replace(/@[NT]\d?/g,k=>k in val?val[k]:k);
}
function langT0(s,prof){
  const n=langNorm(s);if(!n||!/[A-Za-zÀ-ÿ]/.test(n)) return null;
  const d=LANG.dict.get(n);if(d!=null) return d;
  if(prof>3) return null;
  if(prof===0&&LANG.cache.has(n)) return LANG.cache.get(n);
  let out=null;
  const vus=new Set(langMots(n)), cand=[...LANG.gen];
  for(const w of vus){const l=LANG.idx.get(w);if(l)cand.push(...l);}
  cand.sort((a,b)=>a.rang-b.rang);
  for(const p of cand){const m=p.re.exec(n);if(m){out=langFill(p,m,prof);break;}}
  /* des morceaux reliés par « · » ou « : » se traduisent chacun */
  if(out==null&&n.includes(' · ')){const parts=n.split(' · '), t=parts.map(x=>langT0(x,prof+1));if(t.some(x=>x!=null))out=parts.map((x,i)=>t[i]??x).join(' · ');}
  if(prof===0){if(LANG.cache.size>20000)LANG.cache.clear();LANG.cache.set(n,out);}
  return out;
}
function langT(s){
  if(LANG.code!=='en'||!LANG.dict) return null;
  const t=langT0(s,0);
  if(t==null){const n=langNorm(s);if(LANG.manque.size<5000&&/[a-zà-ÿ]{3}/i.test(n)&&!LANG.enVals.has(n))LANG.manque.add(n);}
  return t;
}
/* traduit un texte et garde l’original (pour revenir au français sans recharger) */
function langText(node){
  const v=node.nodeValue;if(!v||!v.trim()) return;
  const p=node.parentNode;if(!p||p.nodeName==='SCRIPT'||p.nodeName==='STYLE'||p.nodeName==='TEXTAREA'||(p.closest&&p.closest('[contenteditable],[data-lang-non]'))) return;
  const o=LANG.orig.get(node);
  if(o&&o.en===v) return;
  const fr=v, t=langT(fr);
  if(t==null) return;
  const lead=fr.match(/^\s*/)[0], tail=fr.match(/\s*$/)[0];
  const out=lead+t+tail;LANG.orig.set(node,{fr,en:out});node.nodeValue=out;
}
const LANG_ATTR=['aria-label','title','placeholder','alt','data-tip'];
function langAttrs(el){
  for(const a of LANG_ATTR){
    const v=el.getAttribute&&el.getAttribute(a);if(!v) continue;
    const k='langFr_'+a.replace(/-/g,'_');
    if(el.dataset&&el.dataset[k]&&langT(el.dataset[k])===v) continue;
    const t=langT(v);if(t==null) continue;
    try{el.dataset[k]=v;}catch(e){}
    el.setAttribute(a,t);
  }
  if(el.tagName==='INPUT'&&/^(button|submit|reset)$/.test(el.type)&&el.value){const t=langT(el.value);if(t!=null)el.value=t;}
}
function langWalk(root){
  if(!root) return;
  if(root.nodeType===3){langText(root);return;}
  if(root.nodeType!==1&&root.nodeType!==11) return;
  if(root.nodeType===1){if(root.closest&&root.closest('[data-lang-non]'))return;langAttrs(root);}
  const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
  let n;while((n=w.nextNode())){
    if(n.nodeType===3) langText(n);
    else{if(!n.closest('[data-lang-non]'))langAttrs(n);if(n.shadowRoot)langObserve(n.shadowRoot);}
  }
}
function langTitle(){const t=document.title;if(LANG.code!=='en')return;const parts=t.split(' · ').map(p=>langT(p)||p);const nt=parts.join(' · ');if(nt!==t)document.title=nt;}
function langObserve(root){
  if(!root||LANG.obs.some(o=>o.root===root)) return;
  const mo=new MutationObserver(ms=>{
    if(LANG.code!=='en'||LANG.busy) return;
    LANG.busy=true;
    try{for(const m of ms){
      if(m.type==='characterData') langText(m.target);
      else if(m.type==='attributes') langAttrs(m.target);
      else for(const n of m.addedNodes) langWalk(n);
    }}finally{LANG.busy=false;}
  });
  mo.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:LANG_ATTR});
  LANG.obs.push({root,mo});
  langWalk(root);
}
function langLoad(){
  if(LANG.dict) return Promise.resolve();
  if(window.__PN_EN){langPrep(window.__PN_EN);return Promise.resolve();}
  if(LANG.loading) return LANG.loading;
  LANG.loading=new Promise(res=>{
    const s=document.createElement('script');s.src='site/en.js?v='+(window.__PN_EN_VER||'1');
    s.onload=()=>{langPrep(window.__PN_EN||{});res();};s.onerror=()=>{langPrep({});res();};
    document.head.appendChild(s);
  });
  return LANG.loading;
}
async function langStart(){
  LANG.code=langCode();
  {const sl=document.getElementById('lang-slot');if(sl&&!sl.firstChild)sl.innerHTML=langBtn('nav-lang');}
  document.documentElement.lang=LANG.code;
  if(LANG.code!=='en') return;
  await langLoad();
  langObserve(document.body);
  const tt=document.querySelector('title');if(tt) new MutationObserver(langTitle).observe(tt,{childList:true,characterData:true,subtree:true});
  langTitle();
  /* l’espace élève a son propre arbre (Shadow DOM) : on l’observe dès qu’il apparaît */
  for(const el of document.querySelectorAll('*')) if(el.shadowRoot) langObserve(el.shadowRoot);
}
/* changer de langue : on recharge la page (le plus sûr : chaque texte repart du français) */
function langSet(c){
  try{localStorage.setItem('pn-langue',c==='en'?'en':'fr');}catch(e){}
  location.reload();
}
/* le bouton FR | EN (écran de connexion, menu) */
const langBtn=(id)=>`<div class="lang-sw" role="group" aria-label="Langue / Language" data-lang-non><button type="button" id="${id||'lang'}-fr" data-lang="fr" aria-pressed="${langCode()==='fr'}" lang="fr">FR</button><button type="button" id="${id||'lang'}-en" data-lang="en" aria-pressed="${langCode()==='en'}" lang="en">EN</button></div>`;
if(typeof document!=='undefined'){
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lang]');if(b&&b.closest('.lang-sw')){e.preventDefault();if(b.dataset.lang!==langCode())langSet(b.dataset.lang);}});
  /* l’attache de l’espace élève (attachShadow) : on suit aussi les arbres créés plus tard */
  if(typeof Element!=='undefined'&&Element.prototype.attachShadow&&!Element.prototype.__pnLang){
    const att=Element.prototype.attachShadow;
    Element.prototype.attachShadow=function(o){const r=att.call(this,o);if(LANG.code==='en')setTimeout(()=>langObserve(r),0);return r;};
    Element.prototype.__pnLang=1;
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>{langStart();});else langStart();
}
