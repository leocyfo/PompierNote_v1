(async()=>{
const R=[];const ok=(name,cond,info)=>R.push((cond?'PASS ':'FAIL ')+name+(info!==undefined?' :: '+info:''));
const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.click();};
try{
await wait(900);
const U=window.__USER;
if(U.id==='u9'){
  /* son espace à lui (27-eleve.js), dans une ombre ; il ne lit que ses propres documents */
  const E=()=>$('#ee')&&$('#ee').shadowRoot, q=s=>E()?E().querySelector(s):null, qq=s=>E()?[...E().querySelectorAll(s)]:[];
  const onglet=async k=>{click(q('[data-vue='+k+']'));await wait(200);};
  const carte=t=>qq('#vue .carte').find(c=>{const h=c.querySelector('h2');return h&&t.test(h.textContent);});
  const st=p=>[...window.__store.entries()].filter(([k])=>k.startsWith(p+'/')).map(([k,v])=>Object.assign({id:k.slice(p.length+1)},v));
  ok('locked student role',document.body.classList.contains('ee-on')&&!!q('.bandeau')&&q('#apercu').hidden&&/Bonjour Alexandre/.test(q('#vue h1').textContent)&&qq('#vue .cc').length>0,(q('#vue h1')||{}).textContent);
  ok('student name in header',/Alexandre Beaulieu/.test(q('#qui').textContent)&&!q('[data-role]')&&!!q('[data-sortir]')===!!window.__AUTH,q('#qui').textContent);
  ok('no admin nav',getComputedStyle($('.app')).display==='none'&&qq('#onglets button').length===3&&!q('#ap-eleve'));
  await onglet('moi');
  ok('student own profile',/Alexandre Beaulieu/.test(q('#vue .ident').textContent)&&/Capitaine/.test(q('#vue .ident').textContent)&&/Classe 119/.test(q('#vue').textContent)&&/Marie Leduc/.test(q('#vue .ident').textContent));
  ok('student presences from own copy',qq('#vue .cal i.P').length>20&&/\d+ %/.test(q('#moi-presences .tuile .val').textContent),qq('#vue .cal i.P').length);
  ok('student has no class data',!$('[data-act=x-rep]')&&!$('.xm-tile')&&!$('#nav-eleves'));
  /* un remplaçant : l’élève ne lit pas les candidatures, l’enseignant vient de la séance (x.profs) */
  {const c0=S.data.cours.find(c=>c.id==='k119-m24'), x0=(c0.extras||[]).find(x=>x.id==='a20261028pm'), key='k119-m24_a20261028pm_2026-10-28', t0=findSess('2026-10-28',key).tch.join();
   const up=o=>col('cours').doc('k119-m24').update({seances:{a20261028pm:o}});
   ok('student cannot read applications',!S.loaded.candidatures&&!S.data.candidatures.length&&!!x0&&t0!=='e-ybelanger',t0);
   await up({profs:['e-ybelanger'],modif:{le:new Date().toISOString(),quoi:['ens'],de:{}}});await wait(250);
   ok('student sees the real teacher',findSess('2026-10-28',key).tch.join()==='e-ybelanger');
   await onglet('accueil');
   const nom=(S.data.enseignants.find(t=>t.id==='e-ybelanger')||{}).nom, a=q('#ee-avis');
   ok('student notified: teacher changed',!!a&&/Enseignant changé/.test(a.textContent)&&a.textContent.includes(nom),a&&a.textContent);
   click(q('#ee-avis [data-seance]'));await wait(80);ok('student session sheet names the teacher',q('#feuille').textContent.includes(nom)&&!/NaN/.test(q('#feuille').textContent),q('#feuille').textContent);click(q('[data-fermer]'));await wait(50);
   await onglet('horaire');for(let i=0;i<8&&!q('.cc[data-seance="'+key+'"]');i++){click(q('[data-sem="1"]'));await wait(50);}
   const cc=q('.cc[data-seance="'+key+'"]');ok('changed session marked in the student schedule',!!cc&&/Modifié/.test(cc.textContent)&&cc.textContent.includes(nom),cc&&cc.textContent);
   await onglet('accueil');const X=qq('#ee-examens [data-seance]').map(b=>b.dataset.seance.slice(-10));
   ok('student next exams',X.length===4&&X.every((d,i)=>d>='2026-10-09'&&(!i||X[i-1]<=d)),X.join());
   await up({profs:[]});await wait(200);ok('teacher to be confirmed',findSess('2026-10-28',key).tch.length===0&&/à confirmer/.test(q('#ee-avis').textContent));}
  ok('no errors in the student space',!(window.__errs||[]).length,JSON.stringify(window.__errs));
}else{
  ok('locked teacher role',/enseignant/i.test($('#ws-label').textContent)&&!$('#sel-teacher')&&$('.roles').hidden,$('#ws-label').textContent);
  ok('teacher name in menu',/Philippe Roy/.test($('#person').textContent));
  click($('#nav-profil'));await wait(150);
  ok('teacher own profile',/Philippe Roy/.test($('#pf-name').textContent)&&/Classe 120/.test($('#main').textContent)&&!$('#pf-who'),$('#main').textContent.replace(/\s+/g,' ').slice(0,200));
  /* les règles d’accès (firestore.rules), rejouées ici pour un enseignant : la base simulée ne les applique pas */
  {const moi='e-proy', uid=U.id, ST=window.__store, refus=[], fait=[], raw=DB.raw, col0=raw.collection, perms=()=>(ST.get('config/ecole')||{}).perms||{};
   const lire=c=>!['dossiers-personnel','presences-personnel','incidents-confidentialite','demandes','journal','comptes'].includes(c);
   const ecrire=(op,c,id,av,ap)=>{
    const mien=d=>!!d&&d.enseignant===moi, statut=()=>ap.statut==='attente'||(ap.statut==='approuve'&&perms().auto===true);
    if(c==='remplacements') return op==='delete'?mien(av):(!av||mien(av))&&mien(ap);
    if(c==='candidatures') return op==='delete'?mien(av)&&av.statut==='attente':(!av||mien(av))&&mien(ap)&&statut();
    if(c==='disponibilites') return id===moi;
    if(c==='journal') return new RegExp('^\\d{4}-\\d\\d-\\d\\d_'+uid+'$').test(id)&&(op==='update'?!!av:op==='set'&&(!av||Object.keys(av.ev||{}).every(k=>k in (ap.ev||{}))));
    return ['presences','presences-eleves','examens'].includes(c);};
   const non=(op,p)=>{if(!p.startsWith('journal/'))refus.push(op+' '+p);throw {code:'invalid_argument',message:'refusé par les règles'};};
   const wq=(c,q)=>Object.assign({},q,{where:(...a)=>wq(c,q.where(...a)),get:async()=>lire(c)?q.get():non('get',c),doc:id=>{
     const r=q.doc(id), i=r.id, go=(op,d)=>{const av=ST.get(r.path), ap=op==='update'?Object.assign({},av,d):d;if(!ecrire(op,c,i,av,ap))non(op,r.path);fait.push(op+' '+c);return r[op](d);};
     return Object.assign({},r,{get:async()=>lire(c)?r.get():non('get',r.path),set:async d=>go('set',d),update:async d=>go('update',d),delete:async()=>go('delete')});}});
   raw.collection=c=>wq(c,col0(c));
   try{
    let non1=0;try{await col('cours').doc('k119-m01').update({titre:'x'});}catch(e){non1++;}try{await col('remplacements').doc('z').set({enseignant:'e-ybelanger'});}catch(e){non1++;}
    ok('rules replayed: a teacher cannot write a class nor a colleague’s request',non1===2&&refus.length===2,refus.join());refus.length=0;
    const L=upcomingSessions(90).filter(s=>s.tch.includes(moi)&&!affIdx().rp[s.key+'|'+moi]), s=L[0], id=candId(s.key,moi);
    S.dr=null;goPage('mescours');await wait(120);click($('#ab-open'));await wait(80);
    S.dr.draft={du:s.date,au:'',motif:'Garde'};renderDrawer();$('#ab-form').requestSubmit();await wait(400);
    ok('rules: a teacher declares an absence',!!(ST.get('remplacements/'+id)||{}).abs&&!refus.length,refus.join());
    ok('rules: his actions reach the history, though he cannot read it',/a déclaré une absence/.test(JSON.stringify(ST.get('journal/'+todayISO()+'_'+uid)||{})));
    /* réglée par l’administration (écrite hors du compte de l’enseignant) : il peut encore annuler */
    await raw.doc('remplacements/'+id).update({regle:true,motif:null});await wait(120);
    click($('#ab-mes [data-act=ab-annuler]'));await wait(400);
    ok('rules: a teacher cancels a settled absence',!ST.has('remplacements/'+id)&&!refus.length,refus.join());
    goPage('dispos');await wait(120);S.pg.dd.maxH='12';S.pg.dd.jours[s.date]='N';S.pg.dd.dirty=true;await dsSave(S.pg.dd);await wait(150);
    ok('rules: a teacher saves his availability',(ST.get('disponibilites/'+moi)||{}).maxH===12&&(ST.get('disponibilites/'+moi)||{}).jours[s.date]==='N'&&!refus.length,refus.join());
    /* rien d’autre ne part de son compte : ni la copie des enseignants sur la séance, ni un verrou, ni un déplacement */
    await wait(1700);S.dr=null;goPage('calendar');await wait(150);
    ok('rules: nothing refused in a teacher’s session',!refus.length&&!fait.some(x=>/ cours$/.test(x))&&!$('[data-drag]')&&geVerrouHTML(s)===''&&!$('#ge-open'),refus.concat(fait).join());
   }finally{raw.collection=col0;}}
}
}catch(e){R.push('ERROR '+e.message+' '+e.stack);}
R.push('ERRS '+JSON.stringify(window.__errs));
const pre=document.createElement('pre');pre.id='results';pre.textContent=R.join('\n');document.body.appendChild(pre);
})();
