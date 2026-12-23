/* ---------- Générateur d’horaire : la page (Classes › Générer l’horaire) ----------
   On choisit des classes, une date de départ et les modules ; le moteur (16-generateur.js) propose ; on regarde l’aperçu ;
   rien n’est écrit avant « Enregistrer ». Les séances passées, celles qui ont des présences et celles qu’on a verrouillées
   (x.verrou, bouton dans la fenêtre d’une séance) restent toujours en place.
   Un enseignant autre que le chargé du module est inscrit comme dans Affectations : une candidature « approuve » pour lui,
   et « retire » pour le chargé (auto : sans avis dans sa cloche, il n’avait jamais eu cette séance). */
const GE={init:false,classes:[],debut:'',mode:'ajout',jusqu:'',mods:[],reg:{par:3,ensemble:true,pratMax:5},calc:null,res:null,err:'',fait:null};
function geInit(){
  const L=comps(), O=geOrdre(L), known=new Set(GE.mods.map(m=>m.code));
  if(!GE.init){
    const t=todayISO(), d0=cfg().debut||'', n=new Date();
    /* au départ : le prochain jour de classe (ou la rentrée, si elle est à venir) ; aujourd’hui reste possible */
    GE.init=true;GE.debut=d0>t?d0:iso(addDays(n,1));for(let i=0;i<60&&([0,6].includes(parse(GE.debut).getDay())||offDay(GE.debut));i++) GE.debut=iso(addDays(parse(GE.debut),1));
    GE.classes=groups().filter(g=>!S.data.cours.some(c=>c.groupe===g.id&&modKey(c)!=null&&datedOf(c).length)).map(g=>g.id);
  }
  const by=new Map(L.map(k=>[String(k.code),k]));
  GE.mods=GE.mods.filter(m=>by.has(m.code));
  for(const code of O) if(!known.has(code)){const k=by.get(code);GE.mods.push({code,on:true,h:modTot(k),fin:geStage(k)});}
  GE.classes=GE.classes.filter(id=>byId(S.data.groupes,id));
}
const geItems=k=>mCours(k).map(c=>({id:c.id,genre:'c',nom:String(c.num),type:c.type,heures:c.heures,req:cReq(c),ress:(c.ress||[]).filter(ressName)}))
  .concat(mExams(k).map(e=>({id:e.id,genre:'e',nom:'Examen '+e.nom,type:e.type||'',req:+k.requis>0?+k.requis:reqDef(),ress:[]})));
const gePer=()=>PERIODES.map(p=>({k:p.k,a:toMin(p.debut),b:toMin(p.fin),debut:p.debut,fin:p.fin,min:perMin(p)}));
/* Tout ce que le moteur doit savoir, lu dans S. o : les choix de la page ; pres : les clés des séances qui ont des présences */
function geEntree(o,pres){
  const t=todayISO(), now=nowMin(), per=gePer(), demi=(per[0].min+per[1].min)/120, fin=cfg().fin||iso(addDays(parse(o.debut),365)), jours=[];
  /* la semaine commence le lundi, pour compter les heures de la semaine en entier ; avant le départ, rien n’est placé */
  for(let d=monday(parse(o.debut)),n=0;iso(d)<=fin&&n<800;d=addDays(d,1),n++){const j=d.getDay(), ds=iso(d);if(j&&j<6&&!offDay(ds)) jours.push(ds);}
  const mods=o.mods.filter(m=>m.on).map(m=>{const k=comps().find(x=>String(x.code)===m.code), items=k?geItems(k):[];return {m,k,items,u:geDurees(items,m.h,modT(k),modP(k),demi)};});
  const lies=new Set(S.data.examens.map(e=>e.seance).filter(Boolean)), L=[], avant={}, borne=(ds,m)=>ds+' '+hhmm(m);
  for(const gid of o.classes) for(const M of mods) for(const c of modCourses(M.m.code).filter(c=>c.groupe===gid)) for(const x of datedOf(c)){
    const a=toMin(x.debut), b=toMin(x.fin), key=`${c.id}_${x.id}_${x.date}`, tg=x.tags||[];
    if(isNaN(a)||isNaN(b)||(c.annulees||[]).includes(`${x.date}@${x.id}`)) continue;
    const items=(x.cours||[]).map(id=>M.items.findIndex(i=>i.genre==='c'&&i.id===id)).concat((x.examens||[]).map(id=>M.items.findIndex(i=>i.genre==='e'&&i.id===id))).filter(i=>i>=0);
    const passe=x.date<t||(x.date===t&&a<=now), pr=pres.has(key)||!!presDoc(key)||lies.has(key)||optFige(key);
    const compte=!(tg.includes('Reprise')&&!tg.includes('Examen')), min=sessMinutes(x);
    if(compte) avant[gid+'|'+M.m.code]=(avant[gid+'|'+M.m.code]||0)+min;
    L.push({key,c,x,grp:gid,mod:M.m.code,items,de:borne(x.date,a),a:borne(x.date,b),min:compte?min:0,passe,verrou:!!x.verrou,pres:pr,choisi:o.mode==='refaire'&&!passe&&x.date>=o.debut&&(!o.jusqu||x.date<=o.jusqu),fige:passe||!!x.verrou||pr});
  }
  const T=geTri(L,borne(o.debut,0)), R=new Set(T.remplace), kR=new Set(T.remplace.map(x=>x.key));
  const classes=o.classes.map(gid=>({id:gid,nom:gName(gid),mods:mods.map(M=>{
    const G=L.filter(x=>x.grp===gid&&x.mod===M.m.code&&!R.has(x)&&x.items.length), Z=T.remplace.filter(x=>x.grp===gid&&x.mod===M.m.code), c0=modCourses(M.m.code).find(c=>c.groupe===gid);
    const items=M.items.map((it,i)=>{
      const K=G.filter(x=>x.items.includes(i)), u0=K.reduce((n,x)=>n+x.min/x.items.length,0)/60/demi, r=Z.some(x=>x.items.includes(i))?Math.max(0,M.u[i]-Math.round(u0)):K.length?0:M.u[i];
      const B=G.filter(x=>Math.max(...x.items)<i).map(x=>x.a).sort(), A=G.filter(x=>Math.min(...x.items)>i).map(x=>x.de).sort();
      return {id:it.id,genre:it.genre,nom:it.nom,type:it.type,theo:it.genre==='e'?it.type==='t':it.type==='theorie',prat:it.genre==='e'?it.type==='p':['pratique','simulation'].includes(it.type),req:it.req,ress:it.ress,r,apres:B[B.length-1]||'',avant:A[0]||''};
    }).filter(x=>x.r>0);
    return {code:M.m.code,def:(M.k&&M.k.charge)||(c0?ensAt(c0,o.debut+'T23:59'):'')||'',fin:!!M.m.fin,commence:G.length>0,vide:!M.items.length,items};})}));
  const occ=[];
  for(const ds of jours){
    for(const s of sessionsOn(ds)) if(!s.cancelled&&!kR.has(s.key)){const x=s.extra||s.sl||{}, tg=tagsOf(s), mk=modKey(s.c);
      occ.push({grp:s.grp||'',date:ds,a:s.start,b:s.end,min:s.extra?sessMinutes(x):s.end-s.start,tch:s.tch.filter(Boolean),ress:ressOf(s),mod:mk==null?null:String(mk),items:(x.cours||[]).concat(x.examens||[]),theo:tg.includes('Théorie')&&!tg.includes('Pratique'),prat:tg.includes('Pratique')||tg.includes('Simulation')});}
    for(const e of S.data.examens) if(!e.seance&&e.date===ds){const s=examItem(e);occ.push({grp:s.grp||'',date:ds,a:s.start,b:s.end,min:s.end-s.start,tch:s.tch,ress:[],mod:null,items:[],theo:false,prat:false});}
  }
  occ.push(...geOccupations(jours));
  const ens=teachers().filter(x=>!onLeave(x)).map(x=>({id:x.id,nom:x.nom,comp:(x.competences||[]).map(Number),max:+(S.data.dispos[x.id]||{}).maxH||0})), dispo={}, abs={};
  for(const x of ens){const j=(S.data.dispos[x.id]||{}).jours||{}, m={};for(const ds of jours) if(j[ds]) m[ds]=j[ds];dispo[x.id]=m;}
  for(const ds of jours){const A=ens.filter(x=>abAbsent(x.id,ds)).map(x=>x.id);if(A.length) abs[ds]=A;}
  const E={jours,des:{date:o.debut,min:o.debut===t?now:-1},per,reg:{par:o.reg.par,ensemble:o.reg.ensemble,pratMax:o.reg.pratMax},classes,ens,dispo,abs,occ};
  const cand=S.data.candidatures.filter(x=>kR.has(x.seance)), remp=S.data.remplacements.filter(x=>kR.has(x.seance)&&!x.abs); /* une absence déclarée reste : elle dit que l’enseignant est absent ce jour-là */
  /* les heures par module : gardées, et visées */
  const garde={};for(const x of L) if(!R.has(x)) garde[x.grp+'|'+x.mod]=(garde[x.grp+'|'+x.mod]||0)+x.min;
  return {E,L,remplace:T.remplace,ordre:T.ordre,cand,remp,garde,avant,vise:Object.fromEntries(mods.map(M=>[M.m.code,+M.m.h||0]))};
}
/* Les présences des séances à venir ne sont pas chargées par le site : on les lit avant de remplacer quoi que ce soit */
async function gePres(){
  const s=new Set(Object.keys(S.data.presences).concat(Object.keys(S.data.presTerm)));
  const q=await col('presences').where('date','>=',todayISO()).get();for(const d of q.docs) s.add(d.id);
  return s;
}
const geChoix=()=>({classes:groups().map(g=>g.id).filter(id=>GE.classes.includes(id)),debut:GE.debut,mode:GE.mode,jusqu:GE.mode==='refaire'?GE.jusqu:'',mods:GE.mods.map(m=>Object.assign({},m)),reg:Object.assign({},GE.reg)});
/* La signature des données lues (sans profs ni modif, que le site recopie tout seul : 12-absences-avis.js) : si elles changent entre l’aperçu et l’enregistrement, on demande un nouvel aperçu */
const geSig=I=>JSON.stringify([I.E,I.remplace.map(x=>[x.key,Object.assign({},x.x,{profs:0,modif:0})]),I.cand.map(x=>[x.id,x.statut]),I.remp.map(x=>x.id)]);
function geErreur(){
  const f=cfg().fin||'', t=todayISO();
  return !GE.classes.length?'Choisissez au moins une classe.':!/^\d{4}-\d{2}-\d{2}$/.test(GE.debut)?'Indiquez la date de départ.':GE.debut<t?'La date de départ est passée : choisissez aujourd’hui ou une date à venir.'
    :(cfg().debut&&GE.debut<cfg().debut)||(f&&GE.debut>f)?'La date de départ est hors de l’année scolaire.':!GE.mods.some(m=>m.on)?'Cochez au moins un module.':GE.mode==='refaire'&&GE.jusqu&&GE.jusqu<GE.debut?'La date de fin des séances à refaire est avant la date de départ.':'';
}
/* Le calcul, par tranches : la page reste utilisable et montre l’avancement */
async function geCalcul(E,suivi,vivant){
  const it=geEtapes(E);let r, t0=performance.now();
  while(!(r=it.next()).done) if(performance.now()-t0>40){suivi(r.value);await new Promise(k=>setTimeout(k,0));if(!vivant()) return null;t0=performance.now();}
  return r.value;
}
async function geApercu(){
  GE.err=geErreur();GE.res=null;GE.fait=null;
  if(GE.err){render();return;}
  const jeton=GE.calc={p:0}, vivant=()=>GE.calc===jeton;render();
  try{
    const o=geChoix(), I=geEntree(o,await gePres()), t0=performance.now();
    if(!vivant()) return;
    const R=await geCalcul(I.E,p=>{jeton.p=p;const b=$('#ge-prog i');if(b) b.style.width=Math.round(p*100)+'%';},vivant);
    if(!R) return;
    GE.res={o,I,R,conflits:geControle(I.E,R),sig:geSig(I),ms:Math.round(performance.now()-t0)};
  }catch(e){if(vivant()) GE.err='Le calcul n’a pas pu se faire : '+(e&&e.code?errMsg(e):(e&&e.message)||'erreur')+'.';}
  if(vivant()){GE.calc=null;render();geMontre(GE.res?'#ge-apercu':'#ge-go');}
}
/* La page change loin du bouton touché : on y amène la vue et le clavier (l’aperçu est sous le formulaire, le résultat au-dessus) */
function geMontre(sel){
  const el=$(sel);if(!el||S.page!=='classes') return;
  el.focus({preventScroll:true});if(sel!=='#ge-go') el.scrollIntoView({block:'start'});
}
/* Les documents à écrire, d’après l’aperçu */
function gePlan(G){
  const {I,R}=G, docs=new Map(), neufs=[], cands=[], kR=new Set(I.remplace.map(x=>x.key));
  const doc=(gid,code)=>{
    const k=gid+'|'+code;if(docs.has(k)) return docs.get(k);
    const c0=modCourses(code).find(c=>c.groupe===gid), m=comps().find(x=>String(x.code)===code);
    const v={id:c0?c0.id:genId('c'),neuf:!c0,doc:c0?courseDoc(c0):{titre:m.nom,code:'M'+m.code,couleur:(+m.code)%8,groupe:gid,enseignant:'',salle:'',du:'',au:'',heures:modTot(m)||null,creneaux:[],annulees:[],extras:[]}};
    docs.set(k,v);return v;
  };
  for(const x of I.remplace){const k=x.c.id, v=[...docs.values()].find(d=>d.id===k)||(()=>{const n={id:k,neuf:false,doc:courseDoc(x.c)};docs.set(modCourses(x.mod).find(c=>c.groupe===x.grp)===x.c?x.grp+'|'+x.mod:'@'+k,n);return n;})();v.doc.extras=v.doc.extras.filter(e=>e.id!==x.x.id);}
  /* un identifiant ne resert jamais, même celui d’une séance remplacée : ses candidatures s’y rattacheraient */
  const pris=new Set(S.data.cours.flatMap(c=>(c.extras||[]).map(x=>x.id)));
  for(const p of R.places){
    const cl=I.E.classes[p.c], v=doc(cl.id,p.mod), m=comps().find(x=>String(x.code)===p.mod), date=I.E.jours[p.d], per=I.E.per[p.per], ex=p.genre==='e';
    const its=p.items.map(id=>(ex?mExams(m):mCours(m)).find(x=>x.id===id));
    let id;do id='g'+date.replace(/-/g,'')+per.k+Math.random().toString(36).slice(2,6);while(pris.has(id));pris.add(id);
    const x={id,date,debut:per.debut,fin:per.fin,tags:withAct([],ex?examActOf(its[0]):its[0].type),label:autoLabel(its.map(i=>String(ex?i.nom:i.num))),minutes:per.min};
    x[ex?'examens':'cours']=p.items.slice();
    /* les enseignants, copiés tout de suite (x.profs, 12-absences-avis.js) : une séance neuve n’est pas un « Enseignant changé » */
    const def=cl.mods.find(z=>z.code===p.mod).def;if(!abMeme(p.tch,[def].filter(Boolean))) x.profs=p.tch.slice();
    v.doc.extras.push(x);
    const s={key:`${v.id}_${id}_${date}`,c:{id:v.id},grp:cl.id,date,sl:{debut:per.debut,fin:per.fin}};
    neufs.push({cid:v.id,xid:id,key:s.key});
    for(const t of p.tch) if(t!==def) cands.push({id:candId(s.key,t),d:Object.assign(candDoc(s,t,'approuve'),{par:'admin'})});
    if(def&&!p.tch.includes(def)) cands.push({id:candId(s.key,def),d:Object.assign(candDoc(s,def,'retire'),{par:'admin',auto:true})});
  }
  return {docs:[...docs.values()],neufs,cands,kR};
}
async function geEnregistre(){
  const G=GE.res;if(!G||S.busy||G.conflits.length) return;
  S.busy=true;render();
  let I=null;try{I=geEntree(G.o,await gePres());}catch(e){}
  S.busy=false;
  if(!I||geSig(I)!==G.sig){GE.res=null;GE.err=I?'L’horaire a changé depuis l’aperçu : rien n’a été enregistré. Refaites l’aperçu.':'Les présences n’ont pas pu être relues : rien n’a été enregistré. Réessayez.';render();return;}
  const P=gePlan(G), J=x=>JSON.parse(JSON.stringify(x)), nN=P.neufs.length, nR=G.I.remplace.length;
  const undo={neufs:P.neufs,cands:P.cands.map(c=>c.id),anciennes:G.I.remplace.map(x=>({cid:x.c.id,x:J(x.x)})),cand:G.I.cand.map(J),remp:G.I.remp.map(J),crees:P.docs.filter(d=>d.neuf).map(d=>d.id)};
  /* d’abord les affectations des nouvelles séances, puis les séances (retrait et ajout ensemble), enfin le ménage des anciennes
     candidatures : si l’envoi s’arrête en route, aucune séance n’est donnée deux fois ni perdue */
  const ok=await geEcrit([P.cands.map(c=>()=>col('candidatures').doc(c.id).set(c.d)),P.docs.map(d=>()=>putCours(d.id,d.doc)),
    G.I.cand.map(c=>()=>col('candidatures').doc(c.id).delete()).concat(G.I.remp.map(c=>()=>col('remplacements').doc(c.id).delete()))],`${pl(nN,'séance enregistrée','séances enregistrées')}`);
  const quoi=`${G.o.classes.map(gName).join(', ')} · ${pl(nN,'séance ajoutée','séances ajoutées')}, ${pl(nR,'remplacée','remplacées')}, ${pl(G.I.cand.length+G.I.remp.length,'candidature ou demande retirée','candidatures ou demandes retirées')}, à partir du ${longDate(parse(G.o.debut))}`;
  if(ok) logEv('horaire','a généré l’horaire',quoi);
  /* même en cas d’échec, une partie a pu passer : « Annuler » remet tout comme avant */
  GE.res=null;GE.fait={ok,nN,nR,undo,quoi};GE.err=ok?'':'L’enregistrement s’est arrêté en route. « Annuler » remet l’horaire comme avant.';render();geMontre('#ge-fait');
}
/* Des séries d’écritures, l’une après l’autre, en une seule entrée du journal automatique */
async function geEcrit(series,msg){
  const L=series.filter(x=>x.length);let ok=true;
  jrQuiet(true);
  try{for(let i=0;i<L.length&&ok;i++) ok=await runAll(L[i],i===L.length-1?msg:'');}finally{jrQuiet(false,msg);}
  return ok;
}
async function geAnnule(){
  const F=GE.fait;if(!F||S.busy) return;
  const U=F.undo;
  /* une nouvelle séance a pu être déplacée ou recevoir des candidatures depuis : on la reconnaît sans sa date */
  const K=new Set(U.neufs.map(n=>n.cid+'_'+n.xid)), sien=k=>K.has(String(k).slice(0,-11));let pres=null;
  S.busy=true;render();try{pres=await gePres();}catch(e){}S.busy=false;
  if(!pres||[...pres].some(sien)){toast(pres?'Des présences ont été prises dans les nouvelles séances : la génération ne peut plus être annulée.':'Les présences n’ont pas pu être relues : rien n’a été annulé. Réessayez.','bad');render();return;}
  const D=S.data, cands=[...new Set(U.cands.concat(D.candidatures.filter(x=>sien(x.seance)).map(x=>x.id)))], remps=D.remplacements.filter(x=>!x.abs&&sien(x.seance)).map(x=>x.id);
  const docs=new Map(), get=id=>{if(!docs.has(id)){const c=byId(S.data.cours,id);docs.set(id,c?courseDoc(c):null);}return docs.get(id);};
  for(const n of U.neufs){const d=get(n.cid);if(d) d.extras=d.extras.filter(x=>x.id!==n.xid);}
  for(const a of U.anciennes){const d=get(a.cid);if(d&&!d.extras.some(x=>x.id===a.x.id)) d.extras.push(a.x);}
  const sans=x=>{const o=Object.assign({},x);delete o.id;return o;};
  const ok=await geEcrit([U.cand.map(c=>()=>col('candidatures').doc(c.id).set(sans(c))).concat(U.remp.map(c=>()=>col('remplacements').doc(c.id).set(sans(c)))),
    [...docs].filter(([,d])=>d).map(([id,d])=>()=>U.crees.includes(id)&&!d.extras.length?col('cours').doc(id).delete():putCours(id,d)),
    cands.map(id=>()=>col('candidatures').doc(id).delete()).concat(remps.map(id=>()=>col('remplacements').doc(id).delete()))],'Génération annulée : l’horaire est comme avant');
  if(ok){logEv('horaire','a annulé la génération de l’horaire',F.quoi);GE.fait=null;GE.err='';}
  render();geMontre('#ge-go');
}
/* ---------- La page ---------- */
const geH=m=>hrFmt(Math.round(m/6)/10)+' h';
function gePage(){
  geInit();
  const gs=groups(), can=S.conn==='shared'&&!S.archive, lock=GE.calc||S.busy?' disabled':'', T=todayISO();
  const cl=gs.map(g=>{const n=S.data.cours.filter(c=>c.groupe===g.id&&modKey(c)!=null).reduce((k,c)=>k+datedOf(c).length,0);
    return `<label class="pk"><input type="checkbox" data-ge="classe" value="${esc(g.id)}"${GE.classes.includes(g.id)?' checked':''}${lock}><span>${esc(g.nom)}<small>${n?pl(n,'séance à l’horaire','séances à l’horaire'):'Aucune séance'}</small></span></label>`;}).join('');
  const rad=(v,l,s)=>`<label class="pk"><input type="radio" name="ge-mode" data-ge="mode" value="${v}"${GE.mode===v?' checked':''}${lock}><span>${l}<small>${s}</small></span></label>`;
  const nom=code=>{const k=comps().find(x=>String(x.code)===code);return k?k.nom:'';};
  const rows=GE.mods.map((m,i)=>`<tr><td><label class="ck"><input type="checkbox" data-ge="mod" value="${esc(m.code)}"${m.on?' checked':''}${lock}> <b>M${esc(m.code)}</b></label></td><td>${esc(nom(m.code))}</td>
    <td class="num"><input class="ge-h" type="number" id="ge-h-${esc(m.code)}" data-ge="heures" data-code="${esc(m.code)}" min="0" step="1" inputmode="numeric" value="${esc(m.h)}" aria-label="${esc('Heures visées pour M'+m.code)}"${lock}></td>
    <td><input type="checkbox" data-ge="fin" value="${esc(m.code)}"${m.fin?' checked':''} aria-label="${esc('M'+m.code+' après tous les autres')}"${lock}></td>
    <td class="ge-mv"><button type="button" class="icon-btn" id="ge-up-${esc(m.code)}" data-act="ge-monte" data-id="${esc(m.code)}" aria-label="${esc('Monter M'+m.code)}"${i&&!lock?'':' disabled'}>↑</button><button type="button" class="icon-btn" id="ge-dn-${esc(m.code)}" data-act="ge-descend" data-id="${esc(m.code)}" aria-label="${esc('Descendre M'+m.code)}"${i<GE.mods.length-1&&!lock?'':' disabled'}>↓</button></td></tr>`).join('');
  const tot=GE.mods.filter(m=>m.on).reduce((n,m)=>n+(+m.h||0),0);
  const form=`<section class="panel" id="ge-form"><h2>Classes et dates</h2><div class="pk-list" id="ge-classes">${cl}</div>
      <div class="inline-add u-mt12"><label class="field u-f0-180"><span>Date de départ</span><input type="date" id="ge-debut" data-ge="debut" value="${esc(GE.debut)}" min="${T}"${lock}></label></div>
      <h2 class="u-mt14">Que faire des séances déjà à l’horaire ?</h2><div class="pk-list" role="radiogroup" aria-label="Que faire des séances déjà à l’horaire ?">${rad('ajout','Ajouter seulement ce qui manque','Rien n’est supprimé.')}${rad('refaire','Refaire les séances à venir','Celles des modules cochés, à partir de la date de départ.')}</div>
      ${GE.mode==='refaire'?`<div class="inline-add u-mt10"><label class="field u-f0-220"><span>Refaire jusqu’au (facultatif)</span><input type="date" id="ge-jusqu" data-ge="jusqu" value="${esc(GE.jusqu)}"${lock}></label></div><p class="help u-mt8">Restent en place : les séances passées, celles qui ont des présences et celles que vous avez verrouillées dans leur fenêtre.</p>`:''}</section>
    <section class="panel u-mt12"><h2>Réglages</h2><div class="grid2">
      <label class="field u-f0-220"><span>Modules en parallèle</span><input type="number" id="ge-par" data-ge="par" min="1" max="9" step="1" value="${GE.reg.par}"${lock}></label>
      <label class="field u-f0-220"><span>Classes en pratique le même jour</span><input type="number" id="ge-prat" data-ge="prat" min="1" max="30" step="1" value="${GE.reg.pratMax}"${lock}></label></div>
      <label class="ck u-mt8"><input type="checkbox" id="ge-ens" data-ge="ensemble"${GE.reg.ensemble?' checked':''}${lock}> Permettre à un enseignant de donner le même cours de théorie à plusieurs classes ensemble</label>
      <details class="u-mt12" id="ge-mods"${GE.ouvert?' open':''}><summary>Modules : ordre et heures visées (${tot} h par classe)</summary>
      <p class="help u-mt8">Les heures d’un module se partagent entre ses cours : au moins une demi-journée chacun, une journée pour un examen si les heures suffisent, et le reste également, les premiers cours d’abord. Vérifiez les heures du stage : celles du module sont reprises telles quelles.</p>
      <div class="tbl-wrap u-mt8"><table class="tbl ge-tbl"><thead><tr><th>Module</th><th>Nom</th><th class="num">Heures visées</th><th>Après tous les autres</th><th>Ordre</th></tr></thead><tbody>${rows}</tbody></table></div></details>
      ${GE.err?`<p class="form-err" id="ge-err" role="alert">${esc(GE.err)}</p>`:''}
      <div class="row u-mt12">${GE.calc?`<div class="meter ge-prog" id="ge-prog" role="progressbar" aria-label="Calcul de l’horaire"><i></i></div><button class="btn" type="button" id="ge-stop" data-act="ge-stop">Arrêter</button>`:`<button class="btn ${GE.res?'':'primary'}" type="button" id="ge-go" data-act="ge-go"${can?lock:' disabled'}>${icon('spark')}${GE.res?'Recalculer l’aperçu':'Voir l’aperçu'}</button><span class="muted sm">Rien n’est enregistré à cette étape.</span>`}</div></section>`;
  const F=GE.fait, fait=F?`<div class="notice${F.ok?'':' warn'}" id="ge-fait" tabindex="-1"><p>${F.ok?`<b>Horaire enregistré.</b> ${pl(F.nN,'séance ajoutée','séances ajoutées')}, ${pl(F.nR,'remplacée','remplacées')}.`:'<b>Enregistrement incomplet.</b>'}</p><div class="row"><button class="btn sm" type="button" id="ge-undo" data-act="ge-undo"${dis()}>Annuler la génération</button></div></div>`:'';
  return `<div class="toolbar"><button class="btn" type="button" id="ge-retour" data-act="pg-set" data-k="ge" data-v="">${icon('left')}Classes</button><p class="summary u-m0"><span><b>Générer l’horaire</b></span></p></div>${fait}${form}${GE.res?geApercuHTML(GE.res):''}`;
}
function geApercuHTML(G){
  const {I,R,o,conflits}=G, E=I.E, n=R.places.length, nR=I.remplace.length, noms=c=>E.classes[c].nom, d=ds=>longDate(parse(ds)), cours=(c,m)=>`${noms(c)} · M${m}`;
  /* les heures placées et visées, par module et par classe */
  const H={};for(const p of R.places){const k=E.classes[p.c].id+'|'+p.mod;H[k]=(H[k]||0)+E.per[p.per].min;}
  const place=(g,m)=>(I.garde[g+'|'+m]||0)+(H[g+'|'+m]||0), codes=o.mods.filter(m=>m.on).map(m=>m.code);
  const totP=E.classes.reduce((k,c)=>k+codes.reduce((x,m)=>x+place(c.id,m),0),0), totV=E.classes.length*codes.reduce((x,m)=>x+I.vise[m]*60,0);
  const semaines=new Map();
  for(const p of R.places){const w=iso(monday(parse(E.jours[p.d])));if(!semaines.has(w)) semaines.set(w,E.classes.map(()=>[0,0]));const v=semaines.get(w)[p.c];v[0]++;v[1]+=E.per[p.per].min;}
  const sansRep=new Map();let nSans=0;
  for(const p of R.places){let q=false;for(const t of p.tch) if(!(E.dispo[t]||{})[E.jours[p.d]]){sansRep.set(t,(sansRep.get(t)||0)+1);q=true;}if(q) nSans++;}
  const manque=R.manque, hM=manque.reduce((x,m)=>x+m.r,0)*(E.per[0].min+E.per[1].min)/2, vides=o.mods.filter(m=>m.on&&E.classes[0].mods.find(x=>x.code===m.code).vide).map(m=>'M'+m.code);
  const kpi=(id,l,v,s,bad)=>`<div class="kpi${bad?' need':''}" id="${id}"><span>${l}</span><b>${v}</b><small>${s}</small></div>`;
  const garde=I.L.filter(x=>x.verrou&&!x.passe).length, pres=I.L.filter(x=>x.pres&&!x.passe).length, passe=I.L.filter(x=>x.passe).length;
  const st=s=>I.cand.filter(x=>x.statut===s).length;
  const rempl=nR||o.mode==='refaire'?`<div class="notice warn u-mt12" id="ge-rempl"><p><b>${pl(nR,'séance remplacée','séances remplacées')}</b> : ${nR>1?'elles seront supprimées et refaites':nR?'elle sera supprimée et refaite':'rien à supprimer'}. ${I.cand.length+I.remp.length?`<b>${pl(I.cand.length,'candidature touchée','candidatures touchées')}</b>${I.cand.length?` (${pl(st('approuve'),'approuvée','approuvées')}, ${pl(st('attente'),'en attente','en attente')}, ${pl(I.cand.length-st('approuve')-st('attente'),'autre','autres')})`:''}, <b>${pl(I.remp.length,'demande de remplacement touchée','demandes de remplacement touchées')}</b> : elles seront retirées.`:'Aucune candidature ni demande de remplacement touchée.'}</p>
      <p>Restent en place : ${pl(passe,'séance passée','séances passées')}, ${pl(pres,'séance à venir avec des présences','séances à venir avec des présences')}, ${pl(garde,'séance verrouillée','séances verrouillées')}${I.ordre.length?`, ${pl(I.ordre.length,'séance gardée pour l’ordre des cours','séances gardées pour l’ordre des cours')}`:''}.</p></div>`
    :'<div class="notice u-mt12" id="ge-rempl"><p><b>Rien n’est supprimé.</b> Les séances proposées s’ajoutent à celles qui sont déjà à l’horaire.</p></div>';
  const pq=m=>GE_POURQUOI[m.pourquoi]+(m.pourquoi==='comp'?` (${m.det.split('/')[0]} sur ${m.det.split('/')[1]})`:m.pourquoi==='attente'?` (${m.det})`:'');
  const grp=new Map();for(const m of manque){const k=m.c+'|'+m.mod+'|'+m.pourquoi;if(!grp.has(k)) grp.set(k,{m,L:[]});grp.get(k).L.push(m);}
  const thead=`<th></th>${E.classes.map(c=>`<th class="num">${esc(c.nom)}</th>`).join('')}`;
  return `<section class="u-mt16" id="ge-apercu" tabindex="-1" aria-label="Aperçu"><h2 class="sec-title">Aperçu</h2>
    <div class="kpis">${kpi('ge-k-n','Séances proposées',n,n?`du ${esc(d(E.jours[Math.min(...R.places.map(p=>p.d))]))} au ${esc(d(E.jours[Math.max(...R.places.map(p=>p.d))]))}`:'Rien à ajouter')}
      ${kpi('ge-k-h','Heures à l’horaire',geH(totP),`sur ${geH(totV)} visées`)}${kpi('ge-k-c','Conflits',conflits.length,conflits.length?'L’aperçu ne peut pas être enregistré':'Chaque séance a été revérifiée',conflits.length)}
      ${kpi('ge-k-m','Cours non placés',manque.length,manque.length?`${geH(hM)} à placer à la main`:'Tout est placé',manque.length)}</div>
    ${rempl}
    ${vides.length?`<p class="help u-mt8" id="ge-vides">${esc(vides.join(', '))} : aucun cours ni examen dans le module, rien à placer.</p>`:''}
    ${conflits.length?`<section class="panel u-mt12" id="ge-conf"><h2>Conflits</h2><ul class="ge-l">${conflits.slice(0,30).map(x=>`<li>${esc(gName(x.grp))} · M${esc(x.mod)} · ${esc(d(x.date))} · ${esc(x.quoi)}</li>`).join('')}</ul></section>`:''}
    ${manque.length?`<section class="panel u-mt12" id="ge-manque"><h2>Cours impossibles à placer</h2><ul class="ge-l">${[...grp.values()].map(({m,L})=>`<li><b>${esc(cours(m.c,m.mod))}</b> <span>${esc(L.map(x=>x.nom).join(', '))}</span> <small class="muted">${esc(pq(m))}</small></li>`).join('')}</ul></section>`:''}
    ${nSans?`<section class="panel u-mt12" id="ge-sans"><h2>Disponibilités sans réponse</h2><p class="help">${pl(nSans,'séance est donnée','séances sont données')} par un enseignant qui n’a pas répondu pour ce jour : à confirmer avec lui.</p><p>${[...sansRep].sort((a,b)=>b[1]-a[1]).map(([t,k])=>`<span class="chip warn"><span>${esc(tName(t))}</span>&nbsp;${k}</span>`).join(' ')}</p></section>`:''}
    <div class="row u-mt12"><button class="btn primary" type="button" id="ge-save" data-act="ge-save"${(n||nR)&&!conflits.length?dis():' disabled'}>${nR?`Enregistrer et remplacer ${pl(nR,'séance','séances')}`:n?`Enregistrer ${pl(n,'séance','séances')}`:'Rien à enregistrer'}</button><button class="btn ghost" type="button" id="ge-jeter" data-act="ge-jeter"${dis()}>Abandonner l’aperçu</button></div>
    <section class="panel u-mt12"><h2>Heures par module : placées / visées</h2><div class="tbl-wrap"><table class="tbl ge-tbl" id="ge-t-mod"><thead><tr>${thead}</tr></thead><tbody>${codes.map(m=>`<tr><td><b>M${esc(m)}</b></td>${E.classes.map(c=>{const p=place(c.id,m), v=I.vise[m]*60, a=I.avant[c.id+'|'+m]||0;return `<td class="num"><span class="${p>=v?'ge-ok':'ge-peu'}">${hrFmt(Math.round(p/6)/10)} / ${hrFmt(I.vise[m])} h</span>${p<a?`<small class="muted"> avant : ${geH(a)}</small>`:''}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div></section>
    <section class="panel u-mt12"><h2>Séances proposées par semaine</h2>${semaines.size?`<div class="tbl-wrap"><table class="tbl ge-tbl" id="ge-t-sem"><thead><tr>${thead}</tr></thead><tbody>${[...semaines].sort((a,b)=>a[0].localeCompare(b[0])).map(([w,L])=>`<tr><td>Semaine du ${esc(d(w))}</td>${L.map(([k,m])=>`<td class="num">${k?`${k} <small class="muted">(${geH(m)})</small>`:'<span class="muted">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p class="help">Aucune séance à ajouter.</p>'}</section></section>`;
}
/* Dans la fenêtre d’une séance d’un module : la verrouiller, pour que le générateur n’y touche pas */
function geVerrouHTML(s){
  if(!isAdmin()||!s.extra||!acad()||modKey(s.c)==null||S.conn!=='shared') return '';
  const v=!!s.extra.verrou;
  return `<div class="row ge-verrou"><button class="btn sm" type="button" id="ge-verrou" data-act="ge-verrou" aria-pressed="${v}" ${sAt(s)}${dis()}>${icon('key')}${v?'Déverrouiller':'Verrouiller'}</button><span class="muted sm">${v?'Séance verrouillée : le générateur d’horaire ne la remplacera pas.':'Une séance verrouillée n’est jamais remplacée par le générateur d’horaire.'}</span></div>`;
}
document.addEventListener('click',async e=>{
  const b=e.target.closest&&e.target.closest('[data-act^="ge-"]');if(!b||b.disabled||!isAdmin()) return;
  const a=b.dataset.act, i=GE.mods.findIndex(m=>m.code===b.dataset.id);
  if(a==='ge-go') await geApercu();
  else if(a==='ge-stop'){GE.calc=null;render();}
  else if(a==='ge-jeter'){GE.res=null;render();geMontre('#ge-go');}
  else if(a==='ge-save') await geEnregistre();
  else if(a==='ge-undo') await geAnnule();
  else if(a==='ge-monte'||a==='ge-descend'){const j=i+(a==='ge-monte'?-1:1);if(i<0||j<0||j>=GE.mods.length) return;[GE.mods[i],GE.mods[j]]=[GE.mods[j],GE.mods[i]];GE.res=null;render();}
  else if(a==='ge-verrou'){
    const s=findSess(b.dataset.date,b.dataset.key), c=s&&byId(S.data.cours,s.c.id);if(!c||!s.extra) return;
    const doc=courseDoc(c), x=doc.extras.find(k=>k.id===s.extra.id);if(!x) return;
    const v=!x.verrou;if(v) x.verrou=true;else delete x.verrou;
    if(await affWrite(()=>putCours(c.id,doc),v?'Séance verrouillée':'Séance déverrouillée')) logEv('horaire',v?'a verrouillé la séance':'a déverrouillé la séance',sObj(s),s);
  }
});
document.addEventListener('change',e=>{
  const t=e.target, k=t.dataset&&t.dataset.ge;if(!k||GE.calc) return;
  const m=GE.mods.find(x=>x.code===(t.dataset.code||t.value)), borne=(v,a,b,d)=>{const n=Math.round(+v);return isNaN(n)||v===''?d:Math.max(a,Math.min(b,n));};
  if(k==='classe') GE.classes=t.checked?GE.classes.concat(t.value):GE.classes.filter(x=>x!==t.value);
  else if(k==='debut'||k==='jusqu'||k==='mode') GE[k]=t.value;
  else if(k==='mod'&&m) m.on=t.checked;
  else if(k==='fin'&&m) m.fin=t.checked;
  else if(k==='heures'&&m) t.value=m.h=borne(t.value,0,999,m.h);
  else if(k==='par') t.value=GE.reg.par=borne(t.value,1,9,3);
  else if(k==='prat') t.value=GE.reg.pratMax=borne(t.value,1,30,5);
  else if(k==='ensemble') GE.reg.ensemble=t.checked;
  /* tout changement périme l’aperçu */
  GE.res=null;GE.err='';render();
});
document.addEventListener('toggle',e=>{if(e.target&&e.target.id==='ge-mods') GE.ouvert=e.target.open;},true);
