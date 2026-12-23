// Construit une page de test avec des modules (dossiers src/) : le site, ses modules, des données d’exemple, la fausse base (mock.js) et des étapes.
//   pageModule({ sortie, modules:{ nom: dossier du module }, semis:'academy'|'full'|[…], plus:[{path,data}], compte:{ id, role, ref, fiche },
//                acces:{ isOwner, canEdit, can }, refuse:['collection'] (lecture refusée), propres:{ collection:'champ' } (un élève n’y lit que les
//                documents où ce champ est sa référence, donc avec un where), moi:'référence de l’élève', etapes:'texte du script', telephone:true })
// Sans compte : l’administration, propriétaire du site. Avec compte : la personne connectée n’a que ce rôle.
const fs=require('fs'), path=require('path');
const {avecOptions,dictionnaire}=require('../outils/assembler.js');
const lire=f=>fs.readFileSync(path.join(__dirname,f),'utf8'), sur=o=>JSON.stringify(o).replace(/</g,'\\u003c');
/* Les outils communs des étapes : ok, wait, $, $$, click, navBtn, typeIn, pick0, EE, eq, eqq, eleve, onglet, bloc, base ; « fin » écrit les résultats */
const TETE=`(async()=>{
const R=[];const ok=(name,cond,info)=>R.push((cond?'PASS ':'FAIL ')+name+(info!==undefined?' :: '+info:''));
const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.click();};
const navBtn=p=>{if(p!=='params'&&!$('#nav-'+p)&&$('#nav .nav-back'))click($('#nav .nav-back'));const b=$('#nav-'+p);if(b)return b;const g=NAV[S.role].find(n=>n[4]&&n[4].includes(p));if(g&&$('#nav-'+g[0]))click($('#nav-'+g[0]));return $('#tab-'+p);};
const pick0=(sel,v)=>{const x=typeof sel==='string'?$(sel):sel;x.value=v;x.dispatchEvent(new Event('change',{bubbles:true}));};
const typeIn=(id,v)=>{const i=$(id);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));};
const EE=()=>$('#ee')&&$('#ee').shadowRoot, eq=s=>EE()?EE().querySelector(s):null, eqq=s=>EE()?[...EE().querySelectorAll(s)]:[];
const eleve=async id=>{const x=eq('#ap-eleve');if(!x)throw new Error('missing element');x.value=id;x.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
const onglet=async k=>{click(eq('[data-vue='+k+']'));await wait(80);};
const base=p=>window.__store.get(p), baseL=c=>[...window.__store.entries()].filter(([k])=>k.startsWith(c+'/')).map(([k,v])=>Object.assign({id:k.slice(c.length+1)},v));
/* les textes affichés dans un élément qui n’ont pas de version anglaise (les noms de personnes y sont aussi : à trier) */
const sansAnglais=sel=>{const el=typeof sel==='string'?$(sel):sel, A=[LANG.dict,LANG.pats,LANG.idx,LANG.gen,LANG.enVals,LANG.cache], out=new Set();langPrep(window.__EN);
 const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const t=langNorm(n.textContent);if(/[A-Za-zÀ-ÿ]{2}/.test(t)&&!n.parentElement.closest('style,script,[data-lang-non]')&&langT0(t,0)==null)out.add(t);}
 for(const x of el.querySelectorAll('[aria-label],[title],[placeholder]'))for(const a of ['aria-label','title','placeholder']){const t=langNorm(x.getAttribute(a)||'');if(/[A-Za-zÀ-ÿ]{2}/.test(t)&&langT0(t,0)==null)out.add(t);}
 [LANG.dict,LANG.pats,LANG.idx,LANG.gen,LANG.enVals,LANG.cache]=A;return [...out];};
const bloc=async(nom,f)=>{try{await f();}catch(e){R.push('ERROR '+nom+' : '+e.message+' '+e.stack);}};
try{await wait(700);
`, FIN=`
}catch(e){R.push('ERROR '+e.message+' '+e.stack);}
R.push('ERRS '+JSON.stringify(window.__errs));
const pre=document.createElement('pre');pre.id='results';pre.textContent=R.join('\\n');document.body.appendChild(pre);
})();`;
function pageModule(o){
  const semis=(Array.isArray(o.semis)?o.semis:JSON.parse(lire('seed-'+(o.semis||'academy')+'.json'))).concat(o.plus||[]);
  let avant='try{localStorage.clear()}catch(e){}';
  if(o.compte){
    const c=Object.assign({},o.compte), id=c.id||'u-test';delete c.id;
    /* la fiche copiée dans le compte, comme le fait le site (ficheOf) */
    if(!c.fiche&&c.ref){const d=semis.find(x=>x.path===(c.role==='student'?'eleves/':'enseignants/')+c.ref);if(d) c.fiche=c.role==='student'?{nom:d.data.nom,groupe:d.data.groupe,numero:d.data.numero,fonction:d.data.fonction||'',courriel:d.data.courriel||'',telephone:d.data.telephone||'',docs:d.data.docs||{},service:d.data.service||''}:{nom:d.data.nom,fonction:d.data.fonction||'Enseignant',statut:'Actif',courriel:d.data.courriel||'',telephone:''};}
    semis.push({path:'comptes/'+id,data:c});
    avant+='window.__USER='+sur(Object.assign({id,isOwner:false,canEdit:false,can:c.role!=='student'},o.acces||{}))+';';
    if(c.role==='student') avant+='window.__SELF_REF='+sur(c.ref)+';';
  }
  if(o.refuse) avant+='window.__DENY='+sur(o.refuse)+';';
  if(o.propres) avant+='window.__OWN='+sur(o.propres)+';';
  if(o.moi) avant+='window.__SELF_REF='+sur(o.moi)+';';
  const page=avecOptions(null,o.modules||{}), en=dictionnaire(null,o.modules||{});
  const html='<!doctype html><html lang="fr"><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"></head><body><script>'+avant+'window.__SEED='+sur(semis)+';window.__EN='+sur(en)+';</script><script>'+lire('mock.js')+'</script>'+page+'<script>'+TETE+o.etapes+FIN+'</script></body></html>';
  if(!o.telephone){fs.writeFileSync(o.sortie,html);return;}
  /* téléphone : la page tourne dans un cadre de 390 × 844 px (comme build-phone.js) */
  const str=JSON.stringify(html).replace(/<\//g,'<\\/').replace(/<!--/g,'<\\!--');
  fs.writeFileSync(o.sortie,'<!doctype html><html lang="fr"><head><meta charset=utf-8></head><body style="margin:0"><iframe id="phone" title="Téléphone" style="display:block;width:390px;height:844px;border:0"></iframe><script>const f=document.getElementById("phone");f.srcdoc='+str+';const t=setInterval(()=>{try{const r=f.contentDocument&&f.contentDocument.getElementById("results");if(r){clearInterval(t);const p=document.createElement("pre");p.id="results";p.textContent=r.textContent;document.body.appendChild(p);}}catch(e){}},200);</script></body></html>');
}
module.exports={pageModule};
