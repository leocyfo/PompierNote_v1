/* ---------- Séances : chaque séance d’une classe s’enregistre à part, dans cours/<id>.seances = { idSéance: {…} }.
   Deux personnes peuvent ainsi modifier deux séances du même module sans s’écraser.
   L’ancien tableau « extras » reste lu ; en mémoire, c.extras est toujours la liste des séances du cours. ---------- */
let RAWC=[];
function normCours(raw){
  const ch=new Map(comps().filter(k=>k.charge).map(k=>[+k.code,k.charge]));
  return raw.map(r=>{
    const c=Object.assign({},r), m=new Map();
    for(const x of r.extras||[]) if(x&&x.id) m.set(x.id,x);
    for(const [id,v] of Object.entries(r.seances||{})){
      if(!v){m.delete(id);continue;}
      const o=Object.assign({},m.get(id),v,{id});
      for(const k of Object.keys(o)) if(o[k]===null) delete o[k];
      m.set(id,o);
    }
    c.extras=[...m.values()].sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.debut).localeCompare(String(b.debut)));
    delete c.seances;
    /* Le chargé de cours du module donne ses séances à toutes les classes. c.enseignant est le chargé ACTUEL (affichage,
       droits, séances à venir) ; une séance revient au chargé en vigueur à sa date (ensAt dans 12-affectations, d’après
       chargeHist) : changer le chargé ne réattribue pas les séances déjà données. ens0 : l’enseignant inscrit sur le cours. */
    const t=ch.get(modKey(r));
    if(t){c.ens0=r.enseignant||'';c.enseignant=t;}
    return c;
  });
}
/* Écrit seulement ce qui a changé dans cours/<id> : une séance ajoutée, modifiée ou retirée part seule */
const xBody=(x,old)=>{const o=Object.assign({},x);delete o.id;if(old)for(const k of Object.keys(old))if(k!=='id'&&!(k in o))o[k]=null;return o;};
/* base : la fiche d’où part le changement (celle en mémoire par défaut) ; pour annuler, celle d’après le changement */
function putCours(id,doc,base){
  const c0=base||byId(S.data.cours,id), same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  if(!c0){const o=Object.assign({},doc);delete o.id;delete o.ens0;o.seances={};for(const x of doc.extras||[])o.seances[x.id]=xBody(x);delete o.extras;return col('cours').doc(id).set(o);}
  const p={}, a=new Map((c0.extras||[]).map(x=>[x.id,x])), b=new Map((doc.extras||[]).map(x=>[x.id,x])), sx={};
  for(const k of Object.keys(doc)) if(k!=='extras'&&k!=='seances'&&k!=='id'&&k!=='ens0'&&!same(doc[k],c0[k])) p[k]=doc[k];
  for(const [xid,x] of b) if(!a.has(xid)||!same(a.get(xid),x)) sx[xid]=xBody(x,a.get(xid));
  for(const xid of a.keys()) if(!b.has(xid)) sx[xid]=null;
  if(Object.keys(sx).length) p.seances=sx;
  /* une séance annulée (ou déplacée) et une période de la semaine s’écrivent aussi chacune à part (voir coursIn) */
  if(p.annulees){const A=new Set(c0.annulees||[]), B=new Set(doc.annulees||[]), m={};
    for(const t of B) if(!A.has(t)) m[t]=true;
    for(const t of A) if(!B.has(t)) m[t]=null;
    if(Object.keys(m).length) p.annulations=m; else delete p.annulees;}
  if(p.creneaux){const A=new Map((c0.creneaux||[]).map(s=>[s.id,s])), B=new Map((doc.creneaux||[]).map(s=>[s.id,s])), m={};
    for(const [k,s] of B) if(!A.has(k)||!same(A.get(k),s)) m[k]=xBody(s,A.get(k));
    for(const k of A.keys()) if(!B.has(k)) m[k]=null;
    if(Object.keys(m).length) p.hebdo=m; else delete p.creneaux;}
  return Object.keys(p).length?col('cours').doc(id).update(p):Promise.resolve();
}
/* Les séances annulées (cours/<id>.annulees), les périodes de la semaine (cours/<id>.creneaux) et les jours de corvée
   d’une classe (groupes/<id>.menage) étaient des tableaux réécrits en entier : deux personnes s’écrasaient. Chaque élément
   s’écrit maintenant seul dans une carte : annulations { "date@période": true | null }, hebdo { idPériode: {…} | null },
   corvees { date: true | null } (null : retiré). La carte l’emporte sur le tableau, encore lu pour les données existantes ;
   le tableau est encore écrit, en copie, pour les pages ouvertes avec une version précédente du site.
   En mémoire, rien ne change : c.annulees, c.creneaux et g.menage restent des tableaux. */
const mapOver=(arr,map)=>{const s=new Set(Array.isArray(arr)?arr:[]);for(const [k,v] of Object.entries(map||{})){if(v)s.add(k);else s.delete(k);}return [...s];};
function coursIn(r){
  if(!r||(!r.annulations&&!r.hebdo)) return r;
  const c=Object.assign({},r);
  if(r.annulations) c.annulees=mapOver(r.annulees,r.annulations);
  if(r.hebdo){
    const m=new Map((Array.isArray(r.creneaux)?r.creneaux:[]).filter(s=>s&&s.id).map(s=>[s.id,s]));
    for(const [k,v] of Object.entries(r.hebdo)){
      if(!v||typeof v!=='object'){m.delete(k);continue;}
      const o=Object.assign({},m.get(k),v,{id:k});for(const f of Object.keys(o)) if(o[f]===null) delete o[f];
      m.set(k,o);
    }
    c.creneaux=[...m.values()];
  }
  delete c.annulations;delete c.hebdo;
  return c;
}
function groupeIn(g){
  if(!g||!g.corvees) return g;
  const o=Object.assign({},g,{menage:mapOver(g.menage,g.corvees).sort()});delete o.corvees;
  return o;
}
function moveSlotWeekly(cr,sid,jour,debut,fin,eff){
  const i=cr.findIndex(s=>s.id===sid);if(i<0)return cr;
  const s=cr[i];
  if(s.du&&s.du>=eff){cr[i]=Object.assign({},s,{jour,debut,fin});return cr;}
  const end=iso(addDays(parse(eff),-1));
  cr[i]=Object.assign({},s,{au:end});
  const n=Object.assign({},s,{id:slotId(),jour,debut,fin,salle:s.salle||'',du:eff});
  cr.push(n);
  return cr;
}
/* Déplace une séance une fois, dans doc ; renvoie son trajet (25-deplacements.js) */
function moveOnce(doc,s,date,debut,fin){
  const v={c:s.c.id,sid:s.sl.id,nid:s.sl.id,du:s.date,date,debut,fin,o:{debut:s.sl.debut,fin:s.sl.fin}};
  if(s.extra){
    const x=doc.extras.find(e=>e.id===s.extra.id);if(!x)return v;
    if(x.de){const [od,osid]=x.de.split('@'),orig=doc.creneaux.find(e=>e.id===osid);
      if(orig&&od===date&&orig.debut===debut&&orig.fin===fin){doc.extras=doc.extras.filter(e=>e.id!==x.id);doc.annulees=doc.annulees.filter(t=>t!==x.de);v.nid=osid;return v;}}
    Object.assign(x,{date,debut,fin});mvModif(x,s,date,debut,fin);return v;
  }
  const tag=`${s.date}@${s.sl.id}`;
  if(!doc.annulees.includes(tag)) doc.annulees.push(tag);
  const x={id:'x'+Math.random().toString(36).slice(2,8),date,debut,fin,salle:s.sl.salle||'',de:tag};
  if(s.sl.type) x.tags=withAct([],s.sl.type);
  if(s.sl.requis!=null) x.requis=s.sl.requis;
  mvModif(x,s,date,debut,fin);doc.extras.push(x);v.nid=x.id;return v;
}
async function applyMove(){
  const d=S.dr;if(!d||S.busy)return;
  const s=findSess(d.date,d.key), t=d.swapKey?findSess(d.toDate,d.swapKey):null;
  if(!s||(d.swapKey&&!t))return;
  const [deb,fin]=d.time.split('-');
  if(!t&&d.toDate===s.date&&deb===s.sl.debut&&fin===s.sl.fin){d.err='Choisissez un autre jour ou une autre heure.';renderDrawer();return;}
  const refus=t?'':mvRefus(d.toDate);if(refus||S.offline){d.err=refus||DP2_HORS;renderDrawer();return;}
  const docs=new Map(), get=c=>{if(!docs.has(c.id))docs.set(c.id,courseDoc(c));return docs.get(c.id);};
  const prev=new Map(), vs=[];
  for(const c of [s.c,t&&t.c].filter(Boolean)) prev.set(c.id,courseDoc(c));
  const weekly=d.scope==='weekly'&&!s.extra&&(!t||!t.extra)&&mvMemeSem(s.date,d.toDate);
  const jourOf=ds=>(parse(ds).getDay()+6)%7+1, eff=iso(monday(parse(s.date)));
  if(t){
    if(weekly){
      vs.push(mvHebdo(get(s.c),s,jourOf(t.date),t.sl.debut,t.sl.fin,eff));
      vs.push(mvHebdo(get(t.c),t,jourOf(s.date),s.sl.debut,s.sl.fin,eff));
    }else{
      vs.push(moveOnce(get(s.c),s,t.date,t.sl.debut,t.sl.fin));
      vs.push(moveOnce(get(t.c),t,s.date,s.sl.debut,s.sl.fin));
    }
  }else if(weekly) vs.push(mvHebdo(get(s.c),s,jourOf(d.toDate),deb,fin,eff));
  else vs.push(moveOnce(get(s.c),s,d.toDate,deb,fin));
  const cours=[...docs].map(([id,apres])=>({id,avant:prev.get(id),apres}));
  S.busy=true;renderDrawer();
  const R=await dp2Ecrire(cours,vs);
  S.busy=false;
  if(R){
    if(S.dr===d) S.dr=null;
    const what=t?`${sObj(s)} ⇄ ${sObj(t)}`:`${sObj(s)} → ${dayLabel(parse(d.toDate)).toLowerCase()}, ${momentIn(toMin(deb),toMin(fin)).replace(/^en /,'')}`;
    logEv('horaire',t?W('a échangé deux séances','a échangé deux cours'):W('a déplacé la séance','a déplacé le cours'),what);
    toast(t?W('Séances échangées','Cours échangés'):W('Séance déplacée','Cours déplacé'),null,{label:'Annuler',fn:async()=>{if(await dp2Annuler(cours,vs,R))logEv('horaire','a annulé son changement',what);}});
  }
  render();
}

/* Examens */
function openExam(id,preset){
  const e=id?byId(S.data.examens,id):null;
  const draft=e?{cours:e.cours||'',groupe:e.groupe||'',titre:e.titre||'',date:e.date||'',debut:e.debut||'',fin:e.fin||'',salle:e.salle||'',surveillant:e.surveillant||'',notes:e.notes||''}
    :{cours:'',groupe:S.role==='student'?S.group:'',titre:'Examen',date:'',debut:'08:00',fin:'11:00',salle:'',surveillant:S.role==='teacher'?S.teacher:'',notes:''};
  if(preset){Object.assign(draft,preset);if(preset.cours)fillExamFromCourse(draft,true);}
  openDrawer({kind:'exam',id:id||null,draft,err:'',warn:null,confirmDel:false});
}
function fillExamFromCourse(f,all){
  const c=byId(S.data.cours,f.cours);if(!c)return;
  if(all){f.groupe=c.groupe||f.groupe;f.salle=c.salle||f.salle;f.surveillant=c.enseignant||f.surveillant;}
  if(f.date){const j=(parse(f.date).getDay()+6)%7+1, sl=activeSlots(c).find(s=>+s.jour===j);if(sl){f.debut=sl.debut;f.fin=sl.fin;if(sl.salle)f.salle=sl.salle;}}
}
function examDrawer(){
  const d=S.dr, f=d.draft, e=d.id?byId(S.data.examens,d.id):null;
  if(d.id&&!e) return goneHTML('Examen');
  if(!canEditExam(e)){
    const x=examItem(e);
    return dTop('Examen',x.c?titleOf(x.c):esc(e.titre||'Examen'),esc(e.titre||''))+`<div class="dr-body"><dl class="facts"><div><dt>Quand</dt><dd>${esc(dayLabel(parse(e.date)))}, ${momentOf(x).toLowerCase()}</dd></div><div><dt>Local</dt><dd>${esc(x.salle)||'À confirmer'}</dd></div><div><dt>Classe</dt><dd>${esc(gName(x.grp))}</dd></div><div><dt>Surveillance</dt><dd>${esc(e.surveillant?tName(e.surveillant):'À confirmer')}</dd></div></dl>${e.notes?`<section class="dr-sec"><h3>À savoir</h3><p class="u-m0-pre">${esc(e.notes)}</p></section>`:''}</div>`;
  }
  let cs=S.data.cours.slice().sort((a,b)=>collator.compare(gName(a.groupe)+a.titre,gName(b.groupe)+b.titre));
  if(S.role==='teacher') cs=cs.filter(c=>c.enseignant===S.teacher||c.id===f.cours);
  const cOpts=`<option value="">${S.role==='teacher'?'Choisir un de vos cours':'Aucun cours précis'}</option>`+cs.map(c=>`<option value="${esc(c.id)}"${f.cours===c.id?' selected':''}>${esc(c.titre+' · '+gName(c.groupe))}</option>`).join('');
  const gOpts='<option value="">Choisir une classe</option>'+groups().map(g=>`<option value="${esc(g.id)}"${f.groupe===g.id?' selected':''}>${esc(g.nom)}</option>`).join('');
  const sOpts='<option value="">À confirmer</option>'+staff().filter(p=>p.statut!=='Inactif').map(p=>`<option value="${esc(p.id)}"${f.surveillant===p.id?' selected':''}>${esc(p.nom)}</option>`).join('');
  const body=`<form id="x-form" data-form="exam" novalidate>
    <label class="field"><span>Cours</span><select id="x-cours" data-f="cours">${cOpts}</select></label>
    <div class="grid2"><label class="field"><span>Titre de l’examen</span><input id="x-titre" data-f="titre" value="${esc(f.titre)}" maxlength="80" placeholder="Examen de mi-étape" autocomplete="off"></label><label class="field"><span>Classe</span><select id="x-groupe" data-f="groupe"${f.cours?' disabled':''}>${gOpts}</select></label></div>
    <div class="grid2"><label class="field"><span>Date</span><input type="date" id="x-date" data-f="date" value="${esc(f.date)}"></label><label class="field"><span>Moment</span>${periodSelect('x-per',f.debut,f.fin,'',d.customT)}</label></div>
    ${d.customT||periodOf(f.debut,f.fin)==='autre'?`<div class="grid2"><label class="field"><span>Début</span><input type="time" id="x-debut" data-f="debut" value="${esc(f.debut)}" step="300"></label><label class="field"><span>Fin</span><input type="time" id="x-fin" data-f="fin" value="${esc(f.fin)}" step="300"></label></div>`:''}
    <div class="grid2"><label class="field"><span>Local</span><input id="x-salle" data-f="salle" value="${esc(f.salle)}" maxlength="40" autocomplete="off"></label><label class="field"><span>Surveillance</span><select id="x-surv" data-f="surveillant">${sOpts}</select></label></div>
    <label class="field"><span>À savoir pour les élèves</span><textarea id="x-notes" data-f="notes" rows="2" placeholder="Matière couverte, matériel permis…">${esc(f.notes)}</textarea></label>
    <p class="help">En choisissant un cours et une date, le moment et le local de ce cours sont proposés.</p>
    ${d.warn?`<div class="notice warn"><p><b>Conflit d’examens.</b></p><ul>${d.warn.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></div>`:''}
    ${d.err?`<p class="form-err" role="alert">${esc(d.err)}</p>`:''}</form>`;
  const foot=d.confirmClose?closeAsk('Les modifications ne sont pas enregistrées.'):d.confirmDel
    ?`<p>Supprimer cet examen ? Il disparaîtra de l’horaire de la classe.</p><button class="btn danger" type="button" data-act="x-del-yes"${dis()}>Supprimer</button><button class="btn ghost" type="button" data-act="x-del-no">Annuler</button>`
    :`<button class="btn primary" type="submit" form="x-form"${dis()}>${d.warn?'Enregistrer quand même':d.id?'Enregistrer':'Planifier l’examen'}</button>${d.id?'<button class="btn ghost" type="button" data-act="x-del">Supprimer l’examen</button>':''}`;
  return dTop(d.id?'Modifier l’examen':'Planifier un examen',esc(f.titre||'Examen'))+`<div class="dr-body">${body}</div><div class="dr-foot">${foot}</div>`;
}
async function saveExam(force){
  const d=S.dr, f=d.draft;if(S.busy)return;
  d.confirmClose=false;
  const err=m=>{d.err=m;renderDrawer();};
  if(S.role==='teacher'&&!f.cours) return err('Choisissez le cours visé par l’examen.');
  if(!f.groupe) return err('Choisissez la classe qui passe l’examen.');
  if(!f.date) return err('Indiquez la date de l’examen.');
  const j=parse(f.date).getDay();
  if(j===0||j===6) return err('L’examen tombe une fin de semaine.');
  const off=offDay(f.date);
  if(off) return err(`Le ${dn(parse(f.date))} ${fMonth.format(parse(f.date))} n’est pas un jour de classe (${off}).`);
  const a=toMin(f.debut),b=toMin(f.fin);
  if(isNaN(a)||isNaN(b)) return err('Indiquez l’heure de début et de fin.');
  if(b<=a) return err('L’examen se termine avant de commencer.');
  if(!force){
    const w=S.data.examens.filter(x=>!x.seance&&x.id!==d.id&&x.date===f.date&&x.groupe===f.groupe&&toMin(x.debut)<b&&a<toMin(x.fin)).map(x=>`${gName(f.groupe)} a déjà « ${x.titre||'un examen'} » ${momentIn(toMin(x.debut),toMin(x.fin))}.`);
    if(w.length){d.warn=w;d.err='';renderDrawer();return;}
  }
  const doc={cours:f.cours,groupe:f.groupe,titre:f.titre.trim()||'Examen',date:f.date,debut:f.debut,fin:f.fin,salle:f.salle.trim(),surveillant:f.surveillant,notes:f.notes.trim(),maj:new Date().toISOString()};
  const id=d.id||genId('x');
  S.busy=true;d.err='';renderDrawer();
  const prevX=d.id?byId(S.data.examens,d.id):null;
  if(prevX&&prevX.exemple) doc.exemple=true;
  let ok=await write(()=>col('examens').doc(id).set(doc),d.id?'Examen enregistré':'Examen planifié');
  S.busy=false;
  if(ok&&S.dr===d) S.dr=null;
  render();
}

/* Dossier d’un élève */
function openStudent(id){
  const e=id?byId(S.data.eleves,id):null;
  const draft=e?{fonction:e.fonction||'',numero:e.numero!=null?String(e.numero):'',nom:e.nom||'',groupe:e.groupe||'',naissance:e.naissance||'',parent:e.parent||'',courriel:e.courriel||'',telephone:e.telephone||'',notes:e.notes||''}
    :{fonction:'',numero:'',nom:'',groupe:S.pg.g||((groups()[0]||{}).id||''),naissance:'',parent:'',courriel:'',telephone:'',notes:''};
  ensureTerm(yearStart());
  openDrawer({kind:'student',id:id||null,draft,err:'',confirmDel:false});
}
function studentDrawer(){
  const d=S.dr, f=d.draft;
  if(d.id&&!byId(S.data.eleves,d.id)) return goneHTML('Élève');
  let track='';
  if(d.id){
    const from=yearStart(), s=studentStats(from,todayISO())[d.id], r=rateOf(s);
    const log=s?s.log.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6):[];
    track=`<section class="dr-sec"><h3>Présences depuis la rentrée</h3>${!S.termLoaded?'<p class="help">Chargement…</p>':s?`<div class="att-sum"><span class="chip ${r>=95?'ok':r>=90?'warn':'bad'}">${r} % de présence</span><span class="chip bad">${pl(s.A,'absence','absences')}</span>${s.M?`<span class="chip info">${pl(s.M,'absence motivée','absences motivées')}</span>`:''}<span class="chip warn">${pl(s.R,'retard','retards')}</span></div>
      ${log.length?`<ul class="plist">${log.map(x=>{const c=byId(S.data.cours,x.cours);return `<li><span>${esc(dayLabel(parse(x.date)))} · ${esc(c?c.titre:'Cours')}</span><span class="chip ${CHIP[x.v]}">${LBL[x.v]}</span></li>`;}).join('')}</ul>`:''}`:'<p class="help">Aucune présence notée pour l’instant.</p>'}</section>`;
  }
  const gOpts='<option value="">Choisir une classe</option>'+groups().map(g=>`<option value="${esc(g.id)}"${f.groupe===g.id?' selected':''}>${esc(g.nom)}</option>`).join('');
  const ph=d.id?photoRow('eleve',byId(S.data.eleves,d.id)):'';
  const body=`${track}<form id="st-form" data-form="student" novalidate>
    <h3 class="dr-h3">Dossier</h3>${ph}
    <div class="grid2"><label class="field"><span>Nom de l’élève</span><input id="st-nom" data-f="nom" value="${esc(f.nom)}" maxlength="80" autocomplete="off"></label><label class="field"><span>Classe</span><select id="st-groupe" data-f="groupe">${gOpts}</select></label></div>
    <div class="grid2"><label class="field"><span>Date de naissance</span><input type="date" id="st-naiss" data-f="naissance" value="${esc(f.naissance)}"></label><label class="field"><span>Personne à joindre en cas d’urgence</span><input id="st-parent" data-f="parent" value="${esc(f.parent)}" maxlength="80" autocomplete="off"></label></div>
    <div class="grid2"><label class="field"><span>Courriel</span><input type="email" id="st-mail" data-f="courriel" value="${esc(f.courriel)}" maxlength="80" autocomplete="off"></label><label class="field"><span>Téléphone</span><input id="st-tel" data-f="telephone" value="${esc(f.telephone)}" maxlength="30" autocomplete="off"></label></div>
    <div class="grid2"><label class="field"><span>Fonction dans la classe</span><select id="st-fonc" data-f="fonction">${['',...gradesL().map(g=>g.nom),...(f.fonction&&!gradesL().some(g=>g.nom===f.fonction)?[f.fonction]:[])].map(x=>`<option value="${esc(x)}"${f.fonction===x?' selected':''}>${esc(x)||'Aucune'}</option>`).join('')}</select></label><label class="field"><span>Numéro dans la classe</span><input type="number" id="st-num" data-f="numero" value="${esc(f.numero)}" min="1" step="1" inputmode="numeric"></label></div>
    <label class="field"><span>Suivi</span><textarea id="st-notes" data-f="notes" rows="3" placeholder="Rencontres, mesures d’aide, remarques…">${esc(f.notes)}</textarea></label>
    ${d.err?`<p class="form-err" role="alert">${esc(d.err)}</p>`:''}</form>${d.id&&isAdmin()?stLoi25(d.id):''}`;
  const foot=d.confirmDel
    ?`<p>Retirer ${esc(f.nom||'cet élève')} de l’école ? Ses présences passées restent dans les statistiques des cours.</p><button class="btn danger" type="button" data-act="st-del-yes"${dis()}>Retirer</button><button class="btn ghost" type="button" data-act="st-del-no">Annuler</button>`
    :`<button class="btn primary" type="submit" form="st-form"${dis()}>${d.id?'Enregistrer':'Ajouter l’élève'}</button>${d.id?'<button class="btn ghost" type="button" data-act="st-del">Retirer l’élève</button>':''}`;
  return dTop('Élève',esc(f.nom||'Nouvel élève'),d.id?esc(gName(f.groupe)):'')+`<div class="dr-body">${body}</div><div class="dr-foot">${foot}</div>`;
}
/* Loi 25 : l’export du dossier (portabilité, 22-confidentialite.js) */
function stLoi25(id){
  return `<section class="dr-sec" id="st-loi25"><h3 class="dr-h3">Renseignements personnels</h3>
    <div class="row u-mt10"><button class="btn sm" type="button" id="st-export" data-cf="export-eleve" data-id="${esc(id)}"${dis()}>${icon('down')}Exporter son dossier (JSON)</button></div>
    <p class="help">Toutes ses données, dans toutes les collections : à remettre à l’élève qui exerce son droit d’accès ou à la portabilité.</p></section>`;
}
async function saveStudent(){
  const d=S.dr, f=d.draft;if(S.busy)return;
  if(!f.nom.trim()){d.err='Indiquez le nom de l’élève.';renderDrawer();return;}
  if(!f.groupe){d.err='Choisissez la classe de l’élève.';renderDrawer();return;}
  const doc={fonction:f.fonction||'',numero:f.numero===''?null:Math.max(1,Math.round(+f.numero))||null,nom:f.nom.trim(),groupe:f.groupe,naissance:f.naissance,parent:f.parent.trim(),courriel:f.courriel.trim(),telephone:f.telephone.trim(),notes:f.notes.trim()};
  const id=d.id||genId('el'), old=d.id?byId(S.data.eleves,d.id):null;
  /* une fiche existante : seulement les champs du formulaire (service, tailles, photo, documents… restent) */
  S.busy=true;d.err='';renderDrawer();
  const ok=await write(async()=>{if(old){await col('eleves').doc(id).update(doc);await syncFiches(id,Object.assign({},old,doc));}else await col('eleves').doc(id).set(doc);},d.id?'Dossier enregistré':'Élève ajouté');
  S.busy=false;if(ok&&S.dr===d)S.dr=null;render();
}

/* Dossier du personnel */
function openStaff(id){
  const p=id?byId(S.data.enseignants,id):null, z=(id&&S.data.dossiers[id])||{};
  const draft=p?{nom:p.nom||'',fonction:p.fonction||'Enseignant',statut:statOf(p),courriel:p.courriel||'',telephone:z.telephone||'',embauche:z.embauche||'',notes:z.notes||''}
    :{nom:'',fonction:'Enseignant',statut:'Actif',courriel:'',telephone:'',embauche:'',notes:''};
  openDrawer({kind:'staff',id:id||null,draft,err:'',confirmDel:false});
}
function staffDrawer(){
  const d=S.dr, f=d.draft;
  if(d.id&&!byId(S.data.enseignants,d.id)) return goneHTML('Membre');
  const cs=d.id?S.data.cours.filter(c=>c.enseignant===d.id):[];
  const body=`<form id="sf-form" data-form="staff" novalidate>${d.id?photoRow('staff',byId(S.data.enseignants,d.id)):''}
    <label class="field"><span>Nom</span><input id="sf-nom" data-f="nom" value="${esc(f.nom)}" maxlength="80" autocomplete="off"></label>
    <div class="grid2"><label class="field"><span>Fonction</span><select id="sf-fonc" data-f="fonction">${FONCTIONS.concat(f.fonction&&!FONCTIONS.includes(f.fonction)?[f.fonction]:[]).map(x=>`<option${f.fonction===x?' selected':''}>${esc(x)}</option>`).join('')}</select></label><label class="field"><span>Statut d’emploi</span><select id="sf-stat" data-f="statut">${Object.keys(STATUTS).map(x=>`<option${f.statut===x?' selected':''}>${x}</option>`).join('')}</select></label></div>
    <div class="grid2"><label class="field"><span>Courriel</span><input type="email" id="sf-mail" data-f="courriel" value="${esc(f.courriel)}" maxlength="80" autocomplete="off"></label><label class="field"><span>Téléphone</span><input id="sf-tel" data-f="telephone" value="${esc(f.telephone)}" maxlength="30" autocomplete="off"></label></div>
    <label class="field"><span>Date d’embauche</span><input type="date" id="sf-emb" data-f="embauche" value="${esc(f.embauche)}"></label>
    <label class="field"><span>Remarques</span><textarea id="sf-notes" data-f="notes" rows="3">${esc(f.notes)}</textarea></label>
    <p class="help">Le téléphone, la date d’embauche et les remarques ne sont visibles que par l’administration.</p>
    ${d.err?`<p class="form-err" role="alert">${esc(d.err)}</p>`:''}</form>
    ${cs.length?`<section class="dr-sec"><h3>${W('Modules et activités','Cours assignés')}</h3><ul class="plist">${cs.map(c=>`<li><span>${esc(c.titre)} · ${esc(gName(c.groupe))}</span><span class="muted sm">${pl(activeSlots(c).length,'période','périodes')}</span></li>`).join('')}</ul></section>`:''}`;
  const foot=d.confirmDel
    ?`<p>Supprimer le dossier ${esc(f.nom?deNom(f.nom):'de ce membre')} ? ${cs.length?`Ses ${cs.length} cours resteront à l’horaire, à assigner.`:''}</p><button class="btn danger" type="button" data-act="sf-del-yes"${dis()}>Supprimer</button><button class="btn ghost" type="button" data-act="sf-del-no">Annuler</button>`
    :`<button class="btn primary" type="submit" form="sf-form"${dis()}>${d.id?'Enregistrer':'Ajouter au personnel'}</button>${d.id?'<button class="btn ghost" type="button" data-act="sf-del">Supprimer le dossier</button>':''}`;
  return dTop('Personnel',esc(f.nom||'Nouveau membre du personnel'),d.id?esc(f.fonction):'')+`<div class="dr-body">${body}</div><div class="dr-foot">${foot}</div>`;
}
async function saveStaff(){
  const d=S.dr, f=d.draft;if(S.busy)return;
  if(!f.nom.trim()){d.err='Indiquez le nom.';renderDrawer();return;}
  const id=d.id||genId('e'), old=d.id?byId(S.data.enseignants,d.id):null;
  S.busy=true;d.err='';renderDrawer();
  /* une fiche existante : seulement les champs du formulaire (compétences, photo, historique… restent) */
  const rec={nom:f.nom.trim(),fonction:f.fonction,statut:f.statut,courriel:f.courriel.trim()}, dz={telephone:f.telephone.trim(),embauche:f.embauche,notes:f.notes.trim()};
  const ok=await write(async()=>{if(old)await col('enseignants').doc(id).update(rec);else await col('enseignants').doc(id).set(rec);await upsert(col('dossiers-personnel').doc(id),dz);if(old)await syncFiches(id,rec,dz);},d.id?'Dossier enregistré':'Membre ajouté');
  S.busy=false;if(ok&&S.dr===d)S.dr=null;render();
}

/* ---------- Écriture ---------- */
/* Texte CSV lisible par Excel en français : point-virgule, guillemets au besoin, accents conservés.
   Une cellule qui commence par = + - @, une tabulation ou un retour chariot serait lue comme une formule par Excel
   (injection de formules) : elle prend une apostrophe devant, sauf si c’est un nombre (-12.50, -1 234,56, +3). */
const csvNum=s=>/^[+-]?(\d+|\d{1,3}([   ]\d{3})+)([.,]\d+)?$/.test(s);
const csvCell=v=>{let s=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(s)&&!csvNum(s))s="'"+s;return /[;"\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
const csvText=lines=>String.fromCharCode(0xFEFF)+lines.map(l=>l.map(csvCell).join(';')).join('\r\n')+'\r\n';
/* Remet un fichier à la personne : par la fenêtre de claude.ai quand la page y est ouverte, sinon par le navigateur */
async function saveFile(name,data){
  try{logEv('donnees','a exporté un fichier',String(name||''));}catch(e){}
  try{
    const C=window.claude, dl=C&&typeof C.use==='function'?await C.use('downloads'):null;
    if(dl){await dl.save({filename:name,data});toast('Fichier enregistré : '+name);return true;}
  }catch(e){
    const c=e&&e.code;
    if(c==='declined'||c==='rate_limited') return false;
    if(c&&!['unavailable','not_granted','capability_disabled','capability_removed'].includes(c)){toast('Le fichier n’a pas pu être préparé.','bad');return false;}
  }
  try{
    const u=URL.createObjectURL(data instanceof Blob?data:new Blob([data])), a=document.createElement('a');
    a.href=u;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(u);a.remove();},1500);
    toast('Fichier téléchargé : '+name);return true;
  }catch(e){toast('Téléchargement impossible dans cette fenêtre.','bad');return false;}
}
function toast(msg,kind,action){
  const t=document.createElement('div');t.className='toast'+(kind?' '+kind:'');t.setAttribute('role','status');
  const s=document.createElement('span');s.textContent=msg;t.appendChild(s);
  if(action){const b=document.createElement('button');b.type='button';b.textContent=action.label;b.addEventListener('click',()=>{t.remove();action.fn();});t.appendChild(b);}
  $('#toasts').appendChild(t);
  /* le message reste tant que la souris ou le clavier est dessus : on a le temps de le lire (WCAG 2.2.1) */
  const bye=()=>{if(!t.isConnected)return;if(t.matches(':hover,:focus-within'))setTimeout(bye,1500);else t.remove();};setTimeout(bye,action?9000:5000);
}
function errMsg(e){
  const c=e&&e.code;
  if(c==='invalid_argument') return 'Modification refusée : votre accès à cette page ne le permet pas.';
  if(c==='quota_exceeded') return 'Stockage plein. Supprimez d’anciennes données, puis réessayez.';
  if(c==='revoked'){S.conn='off';return 'Votre accès a changé. Rechargez la page.';}
  return 'Enregistrement impossible pour le moment. Réessayez.';
}
/* Sans réseau, la base garde l’écriture sur l’appareil, mais sa promesse n’aboutit qu’au retour du réseau : on n’attend pas */
const offMsg=m=>(m?m+' · ':'')+'gardé sur cet appareil, envoyé au retour du réseau';
/* Les écritures qui attendent le réseau : S.pend les compte (sans rien lire de plus dans la base), le bandeau syncBar l’affiche */
function pendTrack(p){
  if(!p||typeof p.then!=='function') return p;
  S.pend=(S.pend||0)+1;S.pendSeen=true;syncBar();
  const done=()=>{S.pend=Math.max(0,(S.pend||0)-1);syncBar();};p.then(done,done);
  return p;
}
/* Le bandeau d’envoi : une zone role=status toujours dans la page (vide, elle ne se voit pas), dont seul le texte change.
   Hors ligne : « N changements seront envoyés au retour du réseau » ; réseau faible : « N changements attendent le réseau » ;
   puis « Tout est envoyé » quelques secondes. */
let _syncT=0;
function syncBar(){
  if(typeof document==='undefined'||!document.body) return;
  let el=document.getElementById('sync-bar');
  if(!el){el=document.createElement('div');el.id='sync-bar';el.className='sync-bar';el.setAttribute('role','status');document.body.appendChild(el);}
  const n=S.pend||0, on=S.conn==='shared'&&!S.archive;
  if(on&&S.offline) S.pendSeen=true;
  const k=!on?'':S.offline?'off':n?'wait':S.pendSeen?'ok':'';
  const txt=k==='off'?(n?`Hors ligne : ${pl(n,'changement sera envoyé','changements seront envoyés')} au retour du réseau`:'Hors ligne : vos changements seront gardés sur cet appareil et envoyés au retour du réseau')
    :k==='wait'?`Envoi en cours : ${pl(n,'changement attend','changements attendent')} le réseau`:k==='ok'?'Tout est envoyé':'';
  if(k==='ok'&&el.dataset.k!=='ok'){clearTimeout(_syncT);_syncT=setTimeout(()=>{S.pendSeen=false;syncBar();},4000);}
  if(k!=='ok') clearTimeout(_syncT);
  el.dataset.k=k;
  if(el.textContent!==txt) el.textContent=txt;
}
if(typeof window!=='undefined'){window.addEventListener('offline',()=>setTimeout(syncBar,0));window.addEventListener('online',()=>setTimeout(syncBar,0));}
function offlineRun(fns,okMsg){
  for(const fn of fns){try{const p=pendTrack(fn());if(p&&p.catch)p.catch(e=>toast(errMsg(e),'bad'));}catch(e){toast(errMsg(e),'bad');return false;}}
  toast(offMsg(okMsg));return true;
}
/* Réseau faible : le navigateur se croit en ligne, mais l’écriture n’aboutit pas. Après WRITE_MAX sans réponse, on fait
   comme hors ligne : l’écriture continue en arrière-plan (la base la garde sur l’appareil) et la page est libérée (S.busy). */
const WRITE_MAX=5000;
async function write(fn,okMsg){
  if(S.archive){toast('Archive en lecture seule : revenez à l’année en cours pour modifier.','bad');return false;}
  if(!DB){toast('Ouvrez la page dans claude.ai, connecté, pour enregistrer.','bad');return false;}
  if(S.offline) return offlineRun([fn],okMsg);
  for(let i=0;i<2;i++){
    let t=0;
    try{
      const p=Promise.resolve().then(fn);
      const r=await Promise.race([p.then(()=>'ok'),new Promise(res=>{t=setTimeout(()=>res('late'),WRITE_MAX);})]);
      clearTimeout(t);
      if(r==='late'){pendTrack(p);p.catch(e=>toast(errMsg(e),'bad'));toast(offMsg(okMsg));return true;}
      if(okMsg)toast(okMsg);return true;
    }
    catch(e){
      clearTimeout(t);
      if(e&&e.code==='unavailable'&&i===0){await new Promise(r=>setTimeout(r,400+Math.random()*600));continue;}
      toast(errMsg(e),'bad');return false;
    }
  }
  return false;
}
/* Plusieurs écritures, quatre à la fois. Le délai part de la dernière écriture terminée : une longue liste qui avance n’est
   pas coupée ; WRITE_MAX sans qu’aucune n’aboutisse, on fait comme hors ligne (le reste continue en arrière-plan). */
/* Une longue série (restauration, exemples) : une seule entrée dans l’historique, qui compte les écritures */
async function runAll(fns,okMsg){
  if(fns.length<=25) return runAll0(fns,okMsg);
  jrQuiet(true);
  try{return await runAll0(fns,okMsg);}finally{jrQuiet(false,okMsg);}
}
async function runAll0(fns,okMsg){
  if(S.archive){toast('Archive en lecture seule : revenez à l’année en cours pour modifier.','bad');return false;}
  if(!DB){toast('Ouvrez la page dans claude.ai, connecté, pour enregistrer.','bad');return false;}
  if(S.offline){const ok=offlineRun(fns,okMsg);render();return ok;}
  S.busy=true;render();
  const q=[...fns];let fail=0,first=null,late=false,t=0,wake=null;
  const stall=new Promise(r=>{wake=r;});
  const arm=()=>{clearTimeout(t);if(!late)t=setTimeout(()=>wake('late'),WRITE_MAX);};
  /* après le délai, les écritures restantes (en cours ou dans la file) comptent comme « en attente du réseau » */
  let done=0;
  const worker=async()=>{while(q.length){const f=q.shift();try{await f();}catch(e){fail++;if(late&&!first)toast(errMsg(e),'bad');first=first||e;}done++;if(late){S.pend=Math.max(0,(S.pend||0)-1);syncBar();}arm();}};
  arm();
  const r=await Promise.race([Promise.all([worker(),worker(),worker(),worker()]).then(()=>'ok'),stall]);
  clearTimeout(t);
  S.busy=false;
  if(r==='late'){late=true;S.pend=(S.pend||0)+fns.length-done;S.pendSeen=true;syncBar();if(fail)toast(errMsg(first),'bad');else toast(offMsg(okMsg));render();return !fail;}
  if(fail) toast(errMsg(first),'bad'); else if(okMsg) toast(okMsg);
  render();
  return !fail;
}
const col=n=>DB.collection(n);
/* ---------- Écritures partielles ----------
   update() fusionne en profondeur les objets imbriqués ; une clé à retirer s’écrit null (la base n’a pas d’autre moyen ici),
   et la lecture ignore ces null (dropNulls, dans 28-donnees.js). */
const isMap=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
function dropNulls(o){if(!isMap(o))return o;const r={};for(const [k,v] of Object.entries(o)){if(v===null)continue;r[k]=isMap(v)?dropNulls(v):v;}return r;}
/* Ce qui a changé de a à b : les clés modifiées (en descendant dans les objets), null pour une clé retirée ; les tableaux se remplacent */
function diffDoc(a,b){
  const p={};
  for(const k of new Set([...Object.keys(a||{}),...Object.keys(b||{})])){
    const x=a?a[k]:undefined, y=b?b[k]:undefined;
    if(JSON.stringify(x)===JSON.stringify(y)) continue;
    if(y==null){if(x!=null)p[k]=null;continue;}
    if(isMap(x)&&isMap(y)){const q=diffDoc(x,y);if(Object.keys(q).length)p[k]=q;continue;}
    p[k]=y;
  }
  return p;
}
/* update() d’un document qui peut ne pas exister encore : s’il manque, on le crée (full, ou le patch sans ses null) */
async function upsert(ref,patch,full){
  try{await ref.update(patch);}
  catch(e){
    if(!e||(e.code!=='invalid_argument'&&e.code!=='not-found')) throw e;
    let s=null;try{s=await ref.get();}catch(x){throw e;}
    if(s&&s.exists) throw e;
    await ref.set(dropNulls(full||patch));
  }
}
const configDoc=()=>{const c=Object.assign({nom:'',annee:'',debut:'',fin:'',conges:[],etapes:[],competences:[]},S.data.config||{});c.conges=[...(c.conges||[])];c.etapes=[...(c.etapes||[])];c.competences=(c.competences||[]).map(k=>Object.assign({},k));c.ressources=(c.ressources||[]).map(r=>Object.assign({},r));return c;};
/* Réglages (config/ecole) : seules les clés changées s’écrivent. Le changement se calcule tout de suite (c vient de
   configDoc()) : écrit plus tard, hors ligne ou dans une file, il n’écrase pas ce que les autres ont changé entre-temps. */
function cfgJob(c){
  const p=diffDoc(configDoc(),c), pub=isAdmin()?pubFrom(c):null;
  /* La copie publique (config/public) part en même temps, même si rien n’a changé : elle rattrape une copie en retard.
     Hors ligne, les deux écritures sont ainsi gardées sur l’appareil. L’administration seule peut l’écrire. */
  return ()=>Promise.all([Object.keys(p).length?upsert(DB.doc('config/ecole'),p,c):null,
    pub?jrSys(()=>DB.doc('config/public').set(pub)):null]);
}
async function saveConfig(c,msg){const job=cfgJob(c);S.busy=true;render();const ok=await write(job,msg);S.busy=false;render();return ok;}
/* Le jour (AAAA-MM-JJ, à l’heure locale) d’une date ISO en UTC : le soir, « 2026-10-10T01:30Z » est encore le 9 à Montréal.
   Une date seule est gardée telle quelle. */
const jourLocal=x=>{const s=String(x||'');if(!s||/^\d{4}-\d{2}-\d{2}$/.test(s))return s;const d=new Date(s);return isNaN(d)?s.slice(0,10):iso(d);};
async function importDemo(){
  if(S.busy)return;
  if(!window.__SEED){
    try{await new Promise((res,rej)=>{const x=document.createElement('script');x.src='demo/donnees.js';x.onload=res;x.onerror=rej;document.head.appendChild(x);});}
    catch(e){toast('Impossible de charger l’exemple. Vérifiez votre connexion.','bad');return;}
  }
  const docs=(window.__SEED||[]).filter(d=>d&&d.path&&!/^comptes\//.test(d.path));
  await runAll(docs.map(d=>()=>DB.doc(d.path).set(d.data)),`Exemple chargé : ${pl(docs.length,'élément','éléments')}`);
}
async function clearExamples(){
  const fns=[];
  for(const k of ['comptes','cours','eleves','enseignants','groupes','examens']) for(const d of S.data[k]) if(d.exemple) fns.push(()=>col(k).doc(d.id).delete());
  for(const [id,z] of Object.entries(S.data.dossiers)) if(z&&z.exemple) fns.push(()=>col('dossiers-personnel').doc(id).delete());
  for(const d of S.data.eleves) if(d.exemple) fns.push(()=>col('presences-eleves').doc(d.id).delete());
  for(const k of ['candidatures','remplacements']) for(const d of S.data[k]) if(d.exemple) fns.push(()=>col(k).doc(d.id).delete());
  for(const [k,c] of [['stock','stock'],['stockMvt','stock-mvt'],['compta','compta'],['factures','compta-factures'],['paie','compta-paie'],['stockModeles','stock-modeles'],['stockFourn','stock-fourn'],['stockCmd','stock-cmd'],['stockRep','stock-rep'],['stockCpt','stock-cpt']]) for(const d of S.data[k]||[]) if(d.exemple) fns.push(()=>col(c).doc(d.id).delete());
  for(const [k,c] of [['grilles','grilles'],['evals','evaluations'],['questions','questions'],['blancs','ex-blancs'],['tentatives','ex-tentatives']]) for(const d of S.data[k]||[]) if(d.exemple) fns.push(()=>col(c).doc(d.id).delete());
  for(const d of S.data.cond||[]) if(d.exemple) fns.push(()=>col('condition').doc(d.id).delete());
  for(const [k,c] of [['stages','stages'],['stHeures','stage-heures']]) for(const d of S.data[k]||[]) if(d.exemple) fns.push(()=>col(c).doc(d.id).delete());
  /* diplômés, offres et sondages (22-emploi.js, 22-sondages.js) ; les « a répondu » d’exemple se lisent par leur marque */
  for(const [k,c] of [['diplomes','diplomes'],['offres','offres'],['sondages','sondages'],['soRep','sondages-reponses'],['soRes','sondages-resultats']]) for(const d of S.data[k]||[]) if(d.exemple) fns.push(()=>col(c).doc(d.id).delete());
  try{const q=await col('sondages-repondu').where('exemple','==',true).get();for(const d of q.docs)fns.push(()=>col('sondages-repondu').doc(d.id).delete());}catch(e){}
  for(const [id,z] of Object.entries(S.data.qualifs||{})) if(z&&z.exemple) fns.push(()=>col('qualifs').doc(id).delete());
  try{const q=await col('eval-photos').where('exemple','==',true).get();for(const d of q.docs)fns.push(()=>col('eval-photos').doc(d.id).delete());}catch(e){}
  for(const z of S.data.stockVerif||[]) if(z&&z.exemple) fns.push(()=>col('stock-verif').doc(z.id).delete());
  for(const [k,c] of [['certs','certificats'],['enpq','dossiers-enpq']]) for(const [id,z] of Object.entries(S.data[k]||{})) if(z&&z.exemple) fns.push(()=>col(c).doc(id).delete());
  for(const [id,z] of Object.entries(S.data.cles||{})) if(z&&z.exemple) fns.push(()=>col('questions-cles').doc(id).delete());
  for(const [id,z] of Object.entries(S.data.dispos)) if(z&&z.exemple) fns.push(()=>col('disponibilites').doc(id).delete());
  /* Loi 25 et admission (22-admissions.js) : demandes d’admission, incidents et consentements d’exemple */
  for(const [k,c] of [['admissions','admissions'],['incidents','incidents-confidentialite']]) for(const d of S.data[k]||[]) if(d.exemple) fns.push(()=>col(c).doc(d.id).delete());
  for(const [id,z] of Object.entries(S.data.consent||{})) if(z&&z.exemple) fns.push(()=>col('consentements').doc(id).delete());
  /* documents à signer et signatures d’exemple (22-signatures.js) : une vraie signature ne s’efface jamais */
  for(const [k,c] of [['sgSigs','signatures'],['sgDocs','documents-signer']]) for(const d of S.data[k]||[]) if(d.exemple) fns.push(()=>col(c).doc(d.id).delete());
  /* santé et sécurité (22-sst.js) : événements et expositions d’exemple */
  for(const [k,c] of [['sstEv','sst-evenements'],['sstExpo','sst-expositions']]) for(const d of S.data[k]||[]) if(d.exemple) fns.push(()=>col(c).doc(d.id).delete());
  for(const c of ['conversations','messages']){try{const q=await col(c).where('exemple','==',true).get();for(const d of q.docs)fns.push(()=>col(c).doc(d.id).delete());}catch(e){}}
  for(const [id,z] of Object.entries(S.data.staffPres)) if(z&&z.exemple) fns.push(()=>col('presences-personnel').doc(id).delete());
  try{const q=await col('presences').where('exemple','==',true).get();for(const d of q.docs)fns.push(()=>col('presences').doc(d.id).delete());}catch(e){}
  for(const c of optEx()) for(const d of c.docs) fns.push(()=>col(c.col).doc(d.id).delete());
  if(S.data.config&&S.data.config.exemple){const c=configDoc();c.nom='';c.exemple=false;fns.push(cfgJob(c));}
  S.confirmClear=false;
  await runAll(fns,'Données d’exemple effacées');
}

