/* ---------- Déplacer une séance sans rien perdre ----------
   La clé d’une séance contient sa date (cours_séance_date) : à un déplacement ou un échange, les documents rattachés à
   l’ancienne clé suivent — candidatures, remplacements, présences et la copie des présences de chaque élève.
   Un « trajet » décrit le changement d’une séance : { c, sid, nid, du, date, debut, fin, o } — sid et nid : son identifiant
   avant et après, du et date : ses dates, o : l’heure (et le jour) d’avant, pour l’annuler. Un changement « chaque semaine »
   a eff (le lundi où il commence) et jour au lieu des dates : toutes les séances de la période à partir de là suivent.
   Ordre : lire, copier à la nouvelle clé, déplacer la séance, puis seulement retirer l’ancien. Un arrêt au milieu laisse
   une copie de trop, jamais un document en moins. Un document déjà présent à la destination n’est pas écrasé. */
const dp2Cle=(v,ds)=>`${v.c}_${v.nid}_${ds}`;
const dp2Inverse=v=>Object.assign({},v,{sid:v.nid,nid:v.sid,du:v.date,date:v.du},v.o,{o:{debut:v.debut,fin:v.fin,jour:v.jour}});
const dp2Meme=(a,b)=>!Object.keys(diffDoc(a,b)).length;
/* Les collections des modules dont les documents suivent leur séance : suit:[{ col, cle:'seance' }]. Le champ cle porte la clé de
   la séance, à côté de cours et date ; un identifiant qui contient l’ancienne clé prend la nouvelle. */
const dp2Ext=()=>optAll().flatMap(o=>o.suit||[]);
const dp2Bouge=v=>!!v.eff||v.sid!==v.nid||v.du!==v.date;
/* Ce que devient un document rattaché (k : sa collection) quand sa séance fait le trajet v */
function dp2Suit(k,a,v,id){
  const date=v.eff?iso(addDays(monday(parse(a.date)),v.jour-1)):v.date, key=dp2Cle(v,date);
  const e=dp2Ext().find(z=>z.col===k);
  if(e) return {id:String(id).split(a[e.cle]).join(key),key,doc:Object.assign({},a,{[e.cle]:key,date},'debut' in a?{debut:v.debut,fin:v.fin}:{})};
  if(k==='presences') return {id:key,key,doc:presIn(Object.assign({},a,{creneau:v.nid,date}))};
  const h=k==='candidatures'||'debut' in a?{debut:v.debut,fin:v.fin}:{};
  return {id:candId(key,a.enseignant),key,doc:Object.assign({},a,{seance:key,date},h)};
}
/* Lit dans la base (une seule période des présences est en mémoire) tout ce qui est rattaché à la séance */
async function dp2Lire(v,R,sauf){
  const pre=`${v.c}_${v.sid}_`, out=[];
  for(const [k,cle] of [['candidatures','seance'],['remplacements','seance'],['presences','']].concat(dp2Ext().map(e=>[e.col,e.cle]))){
    const P=k==='presences';let docs;
    if(v.eff) docs=(await col(k).where('cours','==',v.c).get()).docs.filter(d=>{const a=d.data();return a.date>=v.eff&&String(P?d.id:a[cle]).startsWith(pre);});
    else if(P){if(!dp2Bouge(v))continue;const d=await col(k).doc(pre+v.du).get();docs=d.exists?[d]:[];}
    else{
      docs=(await col(k).where(cle,'==',pre+v.du).get()).docs;
      if(dp2Bouge(v)) for(const d of (await col(k).where(cle,'==',dp2Cle(v,v.date)).get()).docs) R.deja.add(k+'/'+d.id);
    }
    for(const d of docs) if(!sauf.has(k+'/'+d.id)){const a=d.data(), n=dp2Suit(k,a,v,d.id);
      /* une absence déclarée (abs) reste à son jour : l’enseignant n’est pas absent à la nouvelle date */
      if(k==='remplacements'&&a.abs&&n.doc.date!==a.date) continue;
      out.push({k,v,a,de:d.id,cle:P?d.id:a[cle],id:n.id,key:n.key,doc:n.doc});}
  }
  return out;
}
async function dp2Suivre(cours,vs,R,sauf){
  R.deja=new Set();R.fini=false;
  const L=[], crees=[], faits=[];
  for(const v of vs) L.push(...await dp2Lire(v,R,sauf));
  try{
    for(const x of L){
      if(x.id===x.de) continue;
      const d=await col(x.k).doc(x.id).get(), t=x.k+'/'+x.id;
      if(d.exists){if(dp2Meme(d.data(),x.doc))R.deja.delete(t);else{x.garde=true;R.deja.add(t);}continue;}
      crees.push(x);await col(x.k).doc(x.id).set(x.doc);
    }
    for(const c of cours){await putCours(c.id,c.apres,c.avant);faits.push(c);}
  }catch(e){
    /* rien n’a été retiré : on remet les séances à leur place, puis on enlève les copies devenues inutiles */
    const reste=new Set();
    for(const c of faits) try{await putCours(c.id,c.avant,c.apres);}catch(z){reste.add(c.id);}
    for(const x of crees) if(!reste.has(x.v.c)) try{await col(x.k).doc(x.id).delete();}catch(z){}
    throw e;
  }
  /* la séance est déplacée : un échec ici ne laisse que des copies de trop */
  let rate=0;const maj=new Date().toISOString(), D=LIVE();
  await Promise.all(L.map(async x=>{
    if(x.garde) return;
    try{
      if(x.id===x.de){const p=diffDoc(x.a,x.doc);if(Object.keys(p).length)await col(x.k).doc(x.id).update(p);return;}
      /* modifié par quelqu’un d’autre entre-temps : la copie reçoit ce qui a changé avant de retirer l’ancien */
      const s=await col(x.k).doc(x.de).get();
      if(!s.exists){await col(x.k).doc(x.id).delete();return;}
      const n=dp2Suit(x.k,s.data(),x.v,x.de).doc, p=diffDoc(x.doc,n);
      if(Object.keys(p).length) await col(x.k).doc(x.id).update(p);
      if(x.k==='presences'){
        await Promise.all(Object.entries(n.statuts||{}).filter(([id])=>byId(D.eleves,id)).map(([id,st])=>upsert(col('presences-eleves').doc(id),{j:{[x.key]:st,[x.cle]:null},maj})));
        delete D.presOne[x.de];_pw.delete(x.de);_pw.delete(x.id);
        if(D.presTerm[x.de]){D.presTerm=Object.assign({},D.presTerm);delete D.presTerm[x.de];}
      }
      await col(x.k).doc(x.de).delete();
    }catch(e){rate++;}
  }));
  R.fini=true;
  if(L.some(x=>x.garde)) toast('Des présences ou des affectations existaient déjà à cette date : elles sont gardées, et celles de l’ancienne date y restent.','bad');
  if(rate) toast('La séance est déplacée, mais d’anciennes copies n’ont pas pu être retirées.','bad');
}
/* cours : [{ id, avant, apres }], vs : les trajets, sauf : les documents à ne pas toucher (« collection/id »).
   Renvoie null si rien n’est enregistré, sinon { fini, deja } — deja : ce qui était à la destination avant le changement */
async function dp2Ecrire(cours,vs,msg,sauf){
  if(S.offline&&vs.some(dp2Bouge)){toast(DP2_HORS,'bad');return null;}
  const R={fini:false,deja:new Set()};
  jrQuiet(true);
  try{return await write(()=>dp2Suivre(cours,vs,R,sauf||new Set()),msg)?R:null;}finally{jrQuiet(false,msg);}
}
const DP2_HORS='Hors ligne : pour déplacer une séance avec ses présences et ses enseignants, attendez le retour du réseau.';
/* « Annuler » dans le message : la séance et ses documents reviennent, sauf ce qui était déjà à la destination */
async function dp2Annuler(cours,vs,R){
  if(S.busy) return false;
  if(!R.fini){toast('Le déplacement est encore en cours d’envoi. Réessayez dans un moment.','bad');return false;}
  if(vs.some(v=>!v.eff&&!findSess(v.date,dp2Cle(v,v.date)))){toast(W('Cette séance a changé depuis','Ce cours a changé depuis')+' : le déplacement ne peut plus être annulé ici.','bad');return false;}
  S.busy=true;
  const ok=await dp2Ecrire(cours.map(c=>({id:c.id,avant:c.apres,apres:c.avant})),vs.map(dp2Inverse),'Changement annulé',R.deja);
  S.busy=false;render();return !!ok;
}
/* La marque « modifiée » d’une séance datée : ce qui a changé et ce que c’était avant (contrat partagé avec les avis) */
function mvModif(x,s,date,debut,fin){
  const quoi=[];if(date!==s.date)quoi.push('date');if(debut!==s.sl.debut||fin!==s.sl.fin)quoi.push('heure');
  if(!quoi.length) return;
  /* un changement récent de local ou d’enseignant reste annoncé */
  const m=x.modif&&x.modif.le&&avRecent(x.modif.le)?x.modif:{}, q=(m.quoi||[]).filter(k=>k==='local'||k==='ens'), l=q.includes('local')&&m.de&&m.de.salle!=null?m.de.salle:s.salle||'';
  x.modif={le:new Date().toISOString(),quoi:quoi.concat(q),de:{date:s.date,debut:s.sl.debut,fin:s.sl.fin,salle:l}};
}
/* Une période déplacée chaque semaine : ses séances annulées ou déplacées une fois, à partir de là, suivent aussi */
function mvHebdo(doc,s,jour,debut,fin,eff){
  const n=doc.creneaux.length, sid=s.sl.id;
  doc.creneaux=moveSlotWeekly(doc.creneaux,sid,jour,debut,fin,eff);
  const nid=doc.creneaux.length>n?doc.creneaux[doc.creneaux.length-1].id:sid;
  const suit=t=>{const [ds,id]=String(t).split('@');return id===sid&&ds>=eff?`${iso(addDays(monday(parse(ds)),jour-1))}@${nid}`:t;};
  doc.annulees=doc.annulees.map(suit);
  for(const x of doc.extras) if(x.de) x.de=suit(x.de);
  return {c:s.c.id,sid,nid,eff,jour,debut,fin,o:{debut:s.sl.debut,fin:s.sl.fin,jour:+s.sl.jour}};
}
/* Une date où aucune séance ne peut aller : le message, ou '' */
function mvRefus(ds){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(ds||'')) return 'Choisissez une date.';
  const d=parse(ds), off=offDay(ds), le=`Le ${dayLabel(d).toLowerCase()}`;
  if(off==='Hors année scolaire') return `${le} ${d.getFullYear()} est hors de l’année scolaire.`;
  if(d.getDay()===0||d.getDay()===6) return `${le} est une fin de semaine : choisissez un jour de classe.`;
  return off?`${le} est un congé (${off}).`:'';
}
const mvMemeSem=(a,b)=>!!b&&iso(monday(parse(a)))===iso(monday(parse(b)));
/* Les enseignants d’une séance si elle passait à ce moment : le chargé de cours en vigueur alors, et les instructeurs approuvés */
function mvTch(s,date,start){
  const t=ensAt(s.c,date+'T'+hhmm(start)), cs=affIdx().by[s.key]||[];
  return [...new Set([t&&!cs.some(x=>x.enseignant===t&&x.statut==='retire')?t:'',...cs.filter(x=>x.statut==='approuve').map(x=>x.enseignant)])].filter(Boolean);
}
