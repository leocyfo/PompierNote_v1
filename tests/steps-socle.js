/* ---------- Les prises du socle, avec le module d’essai (tests/temoin) ---------- */
const set=(id,o)=>col('temoin').doc(id).set(o).then(()=>wait(60));
const enlever=id=>col('temoin').doc(id).delete().then(()=>wait(60));
await bloc('menu et page',async()=>{
  ok('menu : l’entrée est après Modules',NAV.admin.findIndex(n=>n[0]==='temoin')===NAV.admin.findIndex(n=>n[0]==='modules')+1&&!!$('#nav-temoin'));
  ok('menu : pastille calculée',($('#nav-temoin .nav-todo')||{}).textContent==='1',($('#nav-temoin')||{}).innerHTML);
  click(navBtn('temoin'));await wait(60);
  ok('page du module',S.page==='temoin'&&!!$('#tm-n')&&$('#heading h1').textContent==='Témoin',$('#heading h1').textContent);
  ok('données : listen et ecoute',/3 témoins/.test($('#tm-n').textContent),$('#tm-n').textContent);
  ok('icône du module',$('#nav-temoin svg').innerHTML.includes('circle'));
  ok('menu : l’administration peut la masquer',MENU_OPT.some(x=>x[0]==='temoin'));
  S.role='teacher';render();await wait(60);
  ok('menu enseignant',!!$('#nav-temoin')&&/Mon témoin/.test($('#nav-temoin').textContent)&&TM.mine>0);
  S.role='admin';render();await wait(60);
});
await bloc('événements',async()=>{
  TM.clics.length=0;click(navBtn('temoin'));await wait(60);
  typeIn('#tm-nom','Zoé');pick0('#tm-genre','b');
  $('#main form[data-form=tm-form]').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));await wait(80);
  ok('saisie, choix et formulaire',TM.clics.join()==='saisie:Zoé,choix:b,formulaire'&&base('temoin/t-form').nom==='Zoé',TM.clics.join());
  TM.clics.length=0;click(navBtn('classes'));await wait(80);click(navBtn('eleves'));await wait(60);typeIn('#s-q','beau');await wait(60);
  ok('les gestes du site ne vont pas au module',TM.clics.length===0&&S.pg.q==='beau',TM.clics.join());
  await enlever('t-form');
});
await bloc('fenêtre',async()=>{
  click(navBtn('temoin'));await wait(60);click($('#tm-plus'));await wait(60);
  ok('fenêtre du module',!$('#drawer').hidden&&$('#drawer').className.includes('sh-center')&&!!$('#tm-d-nom'));
  typeIn('#tm-d-nom','Tiroir');closeDrawer();await wait(40);
  ok('fermeture : demande si la saisie n’est pas enregistrée',!!S.dr&&!!$('#dr-save-close'));
  click($('#dr-save-close'));await wait(80);
  ok('enregistrer et fermer',!S.dr&&base('temoin/t-tiroir').nom==='Tiroir');
  const n=TM.ferme;openDrawer({kind:'tm',nom:'',sale:false});closeDrawer();
  ok('le module sait que la fenêtre se ferme',TM.ferme===n+1);
  await enlever('t-tiroir');
});
await bloc('cloche et recherche',async()=>{
  const n0=notifs().length;await set('t-av',{nom:'Alerte',avis:true});
  const N=notifs();ok('cloche : suit les données du module',N.length===n0+1&&N[0].title==='Témoin à voir',N.length+' / '+n0);
  await enlever('t-av');ok('cloche : l’avis part avec la donnée',notifs().length===n0);
  const I=cmdkItems();ok('recherche et actions',I.some(x=>x.grp==='Témoins'&&x.label==='Alpha')&&I.some(x=>x.grp==='Actions'&&/témoin d’essai/.test(x.label))&&I.some(x=>x.grp==='Pages'&&x.label==='Témoin'));
});
await bloc('fiches et profil',async()=>{
  openFiche('eleves','el-119-01');await wait(80);click($('#fi-tab-tm'));await wait(60);
  ok('onglet dans la fiche d’un élève',/Fiche témoin de Alexandre/.test(($('#tm-fe')||{}).textContent),($('#tm-fe')||{}).textContent);
  openFiche('personnel','e-proy');await wait(80);click($('#fi-tab-tm'));await wait(60);
  ok('onglet dans la fiche du personnel',/Philippe Roy/.test(($('#tm-fp')||{}).textContent));
  S.role='teacher';S.teacher='e-proy';S.page='profil';S.pg={};render();await wait(60);
  ok('panneau du profil enseignant',/Philippe Roy/.test(($('#tm-pf-t')||{}).textContent));
  S.role='admin';S.page='accueil';render();
});
await bloc('réglages',async()=>{
  goPage('params');S.pg.ps='temoin';render();await wait(60);
  ok('section de Paramètres',!!$('#tm-ps')&&$('#tm-ps').textContent==='Modifiable');
  ok('avis et droits du module',NF_OPT.some(x=>x[0]==='tmNf')&&PERM_OPT.some(x=>x[0]==='tmPerm'));
});
await bloc('locaux et équipements',async()=>{
  ok('équipement du module dans le catalogue',ressName('tm:camion')==='Camion témoin');
  /* une séance à venir d’une classe, avec le local « Classe de théorie 1 » et le camion */
  const s0=sessionsBetween('2026-11-02','2026-11-27').find(s=>s.extra&&modOf(s.c)&&!s.cancelled&&s.tch.length&&s.start===toMin('08:00')||s.extra&&modOf(s.c)&&!s.cancelled&&s.tch.length);
  const c0=byId(S.data.cours,s0.c.id);await col('cours').doc(c0.id).update({seances:{[s0.extra.id]:{ress:['r-classe-1','tm:camion']}}});await wait(80);
  const s=()=>findSess(s0.date,s0.key), hh=m=>pad(Math.floor(m/60))+':'+pad(m%60);
  const n0=ressClash(s()).length;
  await set('t-loc',{nom:'Location',occ:{ress:['r-classe-1'],debut:hh(s0.start),fin:hh(s0.end),date:s0.date,libelle:'Location · Ville de Mirabel',etat:'confirmee'}});
  const cl=ressClash(s());ok('location : conflit avec la séance',cl.length===n0+1&&cl.some(x=>x.o.ext),cl.length+' / '+n0);
  openCourse(s0.c.id,{key:s0.key,date:s0.date,slotId:s0.sl.id});await wait(80);
  ok('la fenêtre de la séance nomme l’occupation',/Location · Ville de Mirabel/.test(($('#rs-box')||{}).textContent),($('#rs-box')||{}).textContent);
  closeDrawer(true);
  openMove(s0.key,s0.date,s0.date,null);await wait(60);ok('déplacer : l’avis nomme l’occupation',/Location · Ville de Mirabel/.test($('#drawer').textContent));closeDrawer(true);
  await set('t-loc',{nom:'Location',occ:{ress:['r-classe-1'],debut:hh(s0.start),fin:hh(s0.end),date:s0.date,libelle:'Demande',etat:'demande'}});
  ok('une demande non confirmée ne crée pas de conflit',ressClash(s()).length===n0);
  /* le samedi : aucune séance, mais deux réservations se voient */
  await set('t-loc',{nom:'Samedi',occ:{ress:['r-classe-1'],debut:'09:00',fin:'12:00',date:'2026-11-07',libelle:'Location du samedi',etat:'confirmee'}});
  ok('réservation du samedi vue',ressPris('r-classe-1','2026-11-07','10:00','11:00').some(x=>x.libelle==='Location du samedi')&&!ressPris('r-classe-1','2026-11-07','12:00','13:00').length);
  ok('une séance compte comme prise',ressPris('r-classe-1',s0.date,hh(s0.start),hh(s0.end)).some(x=>x.key===s0.key));
  await enlever('t-loc');
  /* hors service */
  await set('t-hs',{nom:'HS',hs:'tm:camion'});
  openCourse(s0.c.id,{key:s0.key,date:s0.date,slotId:s0.sl.id});await wait(80);
  ok('équipement hors service signalé',/Camion témoin/.test($('#rs-box').textContent)&&/hors service/.test($('#rs-box').textContent),$('#rs-box').textContent);closeDrawer(true);
  ok('hors service : pris toute la journée',ressPris('tm:camion','2026-11-07','10:00','11:00').some(x=>/hors service/.test(x.libelle)));
  ok('déplacer : hors service annoncé',moveWarnings(s(),null,s0.date,s0.start,s0.end).some(x=>/Camion témoin/.test(x)&&/hors service/.test(x)));
  const g=c0.groupe, code=String(modOf(c0).code), E=await(async()=>{const o=Object.assign({},geChoix?geChoix():{});return o;})().catch(()=>null);
  const occ=geOccupations(['2026-11-05','2026-11-06']);
  ok('générateur : le camion hors service est pris chaque jour',occ.filter(x=>x.ress.includes('tm:camion')&&x.a===0).length===2);
  await enlever('t-hs');
});
await bloc('enseignants',async()=>{
  const s0=sessionsBetween('2026-11-02','2026-12-11').find(s=>s.extra&&modOf(s.c)&&!s.cancelled&&afSuggest(s,staffing(s)).length), a=()=>staffing(s0), t=afSuggest(s0,a())[0].t.id, hh=m=>pad(Math.floor(m/60))+':'+pad(m%60);
  ok('enseignant proposé au départ',!!t&&!busyAt(t,s0),t);
  await set('t-ens',{nom:'Cours externe',occ:{ens:[t],debut:hh(s0.start),fin:hh(s0.end),date:s0.date,libelle:'Formation continue',etat:'confirmee'}});
  ok('enseignant pris par un module : plus proposé',busyAt(t,s0)&&!afSuggest(s0,a()).some(o=>o.t.id===t));
  ok('ses heures comptent dans la semaine',dsHeures(t,s0.date)>=(s0.end-s0.start)/60);
  ok('générateur : l’enseignant est pris',geOccupations([s0.date]).some(x=>x.tch.includes(t)));
  await enlever('t-ens');
  const n=afSuggest(s0,a()).length;await set('t-exp',{nom:'Expiré',expire:t});
  ok('qualification expirée : averti, pas interdit',afSuggest(s0,a()).length===n&&/secourisme expiré/.test(dsAvis(t,s0)),dsAvis(t,s0));
  openCourse(s0.c.id,{key:s0.key,date:s0.date,slotId:s0.sl.id});await wait(80);
  ok('l’avis paraît dans la séance',/secourisme expiré/.test($('#af-box').textContent));closeDrawer(true);
  await enlever('t-exp');
});
await bloc('séance déplacée',async()=>{
  const s0=sessionsBetween('2026-11-02','2026-11-27').find(s=>s.extra&&modOf(s.c)&&!s.cancelled);
  await set('res-'+s0.key,{nom:'Résultat',seance:s0.key,cours:s0.c.id,date:s0.date});
  openCourse(s0.c.id,{key:s0.key,date:s0.date,slotId:s0.sl.id});await wait(80);
  ok('panneau du module dans la séance',/Résultat/.test(($('#tm-se')||{}).textContent));closeDrawer(true);
  const c=byId(S.data.cours,s0.c.id), avant=courseDoc(c), apres=courseDoc(c), x=apres.extras.find(e=>e.id===s0.extra.id);
  let d=parse(s0.date);do{d=addDays(d,1);}while(sessionsOn(iso(d)).some(o=>o.grp===s0.grp)||[0,6].includes(d.getDay())||offDay(iso(d)));
  const to=iso(d);x.date=to;
  const v={c:c.id,sid:x.id,nid:x.id,du:s0.date,date:to,debut:x.debut,fin:x.fin,o:{debut:x.debut,fin:x.fin}};
  await dp2Ecrire([{id:c.id,avant,apres}],[v],'Déplacée');await wait(120);
  const k2=`${c.id}_${x.id}_${to}`, L=baseL('temoin').filter(z=>z.nom==='Résultat');
  ok('les données déclarées suivent la séance',L.length===1&&L[0].id==='res-'+k2&&L[0].seance===k2&&L[0].date===to,JSON.stringify(L));
  await dp2Ecrire([{id:c.id,avant:apres,apres:avant}],[dp2Inverse(v)],'Annulé');await wait(120);
  ok('annuler les ramène',!!base('temoin/res-'+s0.key)&&baseL('temoin').filter(z=>z.nom==='Résultat').length===1);
  ok('une séance avec des données du module est figée',optFige(s0.key));
  await enlever('res-'+s0.key);
});
await bloc('historique, sauvegarde et dossier',async()=>{
  await col('temoin-prive').doc('p1').set({texte:'SECRET-MÉDICAL'});await col('temoin').doc('t-j').set({nom:'Journal'});await wait(300);
  const J=JSON.stringify(baseL('journal'));
  ok('une collection privée n’écrit pas son contenu',!J.includes('SECRET-MÉDICAL')&&J.includes('t-j'),J.includes('t-j'));
  ok('catégorie de l’historique',jrColCat('temoin')==='donnees'&&sgLbl('temoin')==='Témoins');
  const b=await sgSauvegarde();ok('sauvegarde : les collections du module',!!b.collections.temoin&&!!b.collections['temoin-prive']&&Object.keys(b.collections.temoin).length>=3);
  const o=OPT.temoin;delete OPT.temoin;const b2=await sgSauvegarde();OPT.temoin=o;
  ok('sauvegarde : pas celles d’un module absent',!b2.collections.temoin&&!!b2.collections.eleves);
  await enlever('t-j');
  let f=null;const sf=window.saveFile;ok('dossier d’un élève : champ déclaré',optCols().some(x=>x.col==='temoin'&&x.eleve==='eleve'));
});
await bloc('personne retirée',async()=>{
  openFiche('eleves','el-119-02');await wait(60);openStudent?0:0;
  S.dr={kind:'student',id:'el-119-02',draft:{},uid:9999,confirmDel:true};renderDrawer();await wait(30);
  const b=document.createElement('button');b.dataset.act='st-del-yes';document.body.appendChild(b);click(b);await wait(200);b.remove();
  ok('le module est prévenu et retire ses données',TM.retires.includes('eleve:el-119-02')&&!base('temoin/m-el-119-02')&&!base('eleves/el-119-02'),TM.retires.join());
});
await bloc('exemples',async()=>{
  const n=exampleCount();await set('t-ex',{nom:'Exemple',exemple:true});
  ok('les exemples du module comptent',exampleCount()===n+1,exampleCount()+' / '+n);await enlever('t-ex');
});
await bloc('rôle ajouté par un module',async()=>{
  ok('rôle dans les comptes',ROLES.includes('temoin')&&ROLE_LBL.temoin==='Partenaire témoin'&&visibleRoles().includes('temoin'));
  openAccount(null,{draft:{uid:'',role:'temoin',ref:''},demande:null});await wait(60);
  ok('la fiche se choisit dans la liste du module',[...($('#ac-ref')||{options:[]}).options].some(o=>o.value==='p-1'),($('#ac-ref')||{}).innerHTML);closeDrawer(true);
  setRole('temoin');await wait(80);
  ok('espace du rôle ajouté',S.page==='temoin'&&/partenaire témoin/.test($('#ws-label').textContent)&&!$('#nav-comptes'),S.page+' '+$('#ws-label').textContent);
  goPage('profil');await wait(60);ok('profil du rôle ajouté',!/Établissement/.test($('#main').textContent));
  setRole('admin');await wait(60);
});
await bloc('un module en panne n’arrête pas le site',async()=>{
  const n=window.__errs.length;OPT.panne={render(){throw new Error('panne voulue');},notifs(){throw new Error('panne voulue');},page(){throw new Error('panne voulue');}};OPTIONS.push('panne');NAV.admin.push(['panne','Panne','gear']);
  goPage('accueil');await wait(80);
  ok('le site s’affiche quand même',!!$('#main .hm')&&notifs().length>=0);
  goPage('panne');await wait(60);ok('la page en panne le dit',/n’a pas pu s’afficher/.test($('#main').textContent),$('#main').textContent.slice(0,80));
  delete OPT.panne;OPTIONS.pop();NAV.admin.pop();goPage('accueil');await wait(60);
  ok('la panne est signalée une fois',window.__errs.length>n&&window.__errs.length<=n+4&&window.__errs.slice(n).every(x=>/panne voulue/.test(x)),window.__errs.length-n);window.__errs.length=n;
});
await bloc('espace élève (aperçu)',async()=>{
  setRole('student');await wait(150);await eleve('el-119-01');
  ok('carte, bandeau et données',/Témoins : 1/.test((eq('#x-tm-a')||{}).textContent)&&!!eq('#x-tm-b'),(eq('#x-tm-a')||{}).textContent);
  ok('styles du module',getComputedStyle(eq('#x-tm-a')).color==='rgb(1, 2, 3)');
  TM.clics.length=0;click(eq('[data-tm-clic]'));await wait(40);eq('#x-tm-i').value='bonjour';eq('#x-tm-f').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true,composed:true}));await wait(40);
  ok('clic et envoi',TM.clics.join()==='élève,élève envoie bonjour'&&eq('#feuille').hidden,TM.clics.join());
  click(eq('#vue [data-seance]'));await wait(40);ok('dans la fenêtre d’une séance',!!eq('#x-tm-s'));
  if(eq('#feuille [data-module]')){click(eq('#feuille [data-module]'));await wait(40);ok('dans la fenêtre d’un module',!!eq('#x-tm-m'));}
  click(eq('#feuille [data-fermer]'));await onglet('moi');
  ok('carte et raccourci dans Moi',!!eq('#moi-temoin')&&!!eq('[data-section=moi-temoin]'));
  ok('onglet ajouté et pastille',!!eq('[data-vue=formation] .pastille'));await onglet('formation');ok('vue ajoutée',!!eq('#x-tm-v')&&/Formation/.test(eq('#vue h1').textContent));
  ok('mise à jour annoncée',TM.eeMaj>0);
  setRole('admin');await wait(80);
});
