/* Tous les modules ensemble : chaque page de chaque rôle s’ouvre, sans erreur, sans débordement et sans donnée brute */
const large=()=>document.documentElement.scrollWidth<=innerWidth+1, brut=/\bundefined\b|\bNaN\b|\[object |\$\{/;
ok('les modules sont chargés',OPTIONS.length>0&&optAll().length===OPTIONS.length,OPTIONS.join());
if(S.role==='student'){
  const vues=eqq('#onglets [data-vue]').map(b=>b.dataset.vue);ok('des onglets',vues.length>=3,vues.join());
  for(const v of vues) await bloc('onglet '+v,async()=>{
    await onglet(v);const t=[...EE().children].filter(n=>!/STYLE|SCRIPT/.test(n.tagName)).map(n=>n.innerText||'').join(' ');
    ok('onglet '+v+' : contenu',t.trim().length>40);ok('onglet '+v+' : aucune donnée brute',!brut.test(t));ok('onglet '+v+' : pas de débordement',large(),document.documentElement.scrollWidth);});
}else{
  const pages=[...new Set(NAV[S.role].flatMap(n=>[n[0]].concat(n[4]||[])))];ok('des pages',pages.length>=5,pages.join());
  for(const p of pages) await bloc('page '+p,async()=>{
    goPage(p);await wait(60);const N=SUBNAV[p], tabs=N&&typeof N.tabs==='function'?N.tabs().map(t=>t.k):[];
    for(const k of tabs.length?tabs:[null]){
      if(k!=null&&N.key){S.pg[N.key]=k;render();await wait(40);}
      const n=p+(k!=null?'/'+k:''), m=$('#main'), x=(m.innerText||'').match(brut);
      ok(n+' : contenu',(m.textContent||'').trim().length>20);ok(n+' : aucune donnée brute',!x,x?m.innerText.slice(Math.max(0,x.index-60),x.index+60):'');
      ok(n+' : pas de débordement',large(),document.documentElement.scrollWidth);
    }});
  await bloc('fiches',async()=>{
    if(S.role!=='admin') return;
    goPage('eleves');await wait(50);openStudent(S.data.eleves[0].id);await wait(80);
    for(const v of $$('.fiche-tabs button').map(b=>b.dataset.v)){click($('.fiche-tabs button[data-v="'+v+'"]'));await wait(40);ok('fiche, onglet '+v,!brut.test($('#main').innerText)&&large());}});
}
const ids=[...(S.role==='student'?EE():document).querySelectorAll('[id]')].map(x=>x.id), dbl=ids.filter((x,i)=>ids.indexOf(x)!==i);
ok('aucun identifiant en double',!dbl.length,[...new Set(dbl)].slice(0,8).join());
