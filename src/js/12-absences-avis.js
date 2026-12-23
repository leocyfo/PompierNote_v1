/* ---------- Absences, remplacements et avis de changement ----------
   Une absence : profs-absents/<date>.ids (l’administration), ou la déclaration d’un enseignant : une demande dans
   remplacements/<séance__enseignant> pour chacune de ses séances, avec abs : l’identifiant de la déclaration.
   Une fois l’enseignant remplacé, sa demande reste, réglée (regle : true) et sans la raison : elle dit encore qu’il est absent
   ce jour-là. La raison peut être sensible : elle ne va jamais dans l’Historique ni sur la séance.
   Sur la séance (cours/<id>.seances.<séance>), lisibles par l’élève, qui ne lit pas les candidatures :
     profs : [identifiants] — les enseignants attribués, quand ce ne sont pas seulement le titulaire du cours (absent : le titulaire)
     modif : { le, quoi : ['date'|'heure'|'local'|'ens'], de : { date, debut, fin, salle } } — le dernier changement */
const AV_JOURS=14, AB_MAX=120;
let _abI=null;
function abIdx(){
  const a=S.data.remplacements;
  if(!_abI||_abI.a!==a) _abI={a,m:new Set(a.filter(d=>d.abs).map(d=>d.date+'|'+d.enseignant))};
  return _abI.m;
}
/* noté absent par l’administration ; abAbsent : ou qui a déclaré une absence ce jour-là */
const abNote=(tid,ds)=>((S.data.absProfs||{})[ds]||[]).includes(tid);
const abAbsent=(tid,ds)=>abNote(tid,ds)||abIdx().has(ds+'|'+tid);
/* jamais proposé : absent ce jour-là, a demandé à être remplacé pour cette séance, ou en a été retiré */
const abExclu=(tid,s)=>abAbsent(tid,s.date)||!!affIdx().rp[s.key+'|'+tid]||(affIdx().by[s.key]||[]).some(d=>d.enseignant===tid&&d.statut==='retire');
const abConnu=t=>!!t&&!!byId(S.data.enseignants,t);
const abVenir=x=>x.date>todayISO()||(x.date===todayISO()&&toMin(x.debut)>nowMin());
/* Une demande dont l’enseignant vient d’être libéré : effacée, ou gardée sans la raison si elle vient d’une absence déclarée */
const abSolde=rp=>rp.abs?col('remplacements').doc(rp.id).update({regle:true,motif:null,maj:new Date().toISOString()}):col('remplacements').doc(rp.id).delete();

/* ---- Enseignant : déclarer une absence ---- */
function abSeances(tid,du,au){
  const t=todayISO(), a=du<t?t:du, b=au&&au>du?au:du;
  if(!tid||!du||b<a||daysBetween(a,b)>AB_MAX) return [];
  return sessionsBetween(a,b).filter(s=>s.kind==='cours'&&!s.cancelled&&!isPast(s)&&s.tch.includes(tid));
}
const abBtn=()=>permOn('remp')&&S.conn==='shared'&&!S.archive?`<button class="btn" type="button" id="ab-open" data-act="ab-open">${icon('cal')}Déclarer une absence</button>`:'';
const abJours=(du,au)=>du===au||!au?'le '+longDate(parse(du)):`du ${longDate(parse(du))} au ${longDate(parse(au))}`;
function abDrawer(){
  const d=S.dr, f=d.draft, tid=S.teacher, I=affIdx(), L=abSeances(tid,f.du,f.au), deja=s=>!!(I.rp[s.key+'|'+tid]||{}).abs, n=L.filter(s=>!deja(s)).length;
  const list=!f.du?'<p class="help">Choisissez la date : les séances touchées s’affichent ici avant l’envoi.</p>'
    :L.length?`<p class="sb-h3">${pl(L.length,W('séance touchée','cours touché'),W('séances touchées','cours touchés'))}</p><ul class="plist" id="ab-list">${L.map(s=>`<li><span><b>${sTitle(s)}</b> <span class="muted">${esc(sDay(s))} · ${esc(momentOf(s))} · ${esc(gName(s.grp))}</span></span>${deja(s)?'<span class="chip warn">Déjà demandé</span>':''}</li>`).join('')}</ul>`
    :`<p class="help" id="ab-none">${W('Aucune de vos séances','Aucun de vos cours')} à venir ces jours-là : rien à déclarer. Indiquez plutôt vos jours libres dans Mes disponibilités.</p>`;
  return dTop(W('Mes séances','Mes cours'),'Déclarer une absence')+`<div class="dr-body"><form id="ab-form" data-form="ab-dec" novalidate>
      <div class="grid2"><label class="field"><span>Date (ou premier jour)</span><input type="date" id="ab-du" data-ab="du" min="${todayISO()}" value="${esc(f.du)}" required></label><label class="field"><span>Dernier jour (facultatif)</span><input type="date" id="ab-au" data-ab="au" min="${esc(f.du||todayISO())}" value="${esc(f.au)}"></label></div>
      <label class="field"><span>Raison (facultatif)</span><input id="ab-motif" data-ab="motif" maxlength="140" autocomplete="off" value="${esc(f.motif)}" placeholder="Ex. garde en caserne" aria-describedby="ab-aide"></label>
      <p class="help" id="ab-aide">N’écrivez aucun détail médical : « raison personnelle » suffit. L’administration et les autres enseignants peuvent lire cette raison.</p>
      ${list}${d.err?`<p class="form-err" role="alert">${esc(d.err)}</p>`:''}</form></div>
    <div class="dr-foot"><button class="btn primary" type="submit" form="ab-form" id="ab-go"${n&&!S.busy?'':' disabled'}>${n?`Envoyer ${pl(n,'demande','demandes')} de remplacement`:'Envoyer'}</button><button class="btn ghost" type="button" data-act="close">Annuler</button></div>`;
}
async function abEnvoyer(){
  const d=S.dr, tid=S.teacher;if(!d||d.kind!=='abs'||S.busy||!tid) return;
  const f=d.draft, err=m=>{d.err=m;renderDrawer();};
  if(!permOn('remp')) return err('L’administration a fermé les demandes de remplacement.');
  if(!f.du) return err('Indiquez la date de votre absence.');
  if((f.au||f.du)<todayISO()) return err('Cette date est déjà passée.');
  if(f.au&&f.au<f.du) return err('Le dernier jour précède le premier.');
  if(daysBetween(f.du,f.au||f.du)>AB_MAX) return err(`Une absence de plus de ${AB_MAX} jours se règle avec l’administration.`);
  const I=affIdx(), id=genId('abs'), maj=new Date().toISOString(), motif=String(f.motif||'').trim().slice(0,140);
  const L=abSeances(tid,f.du,f.au).filter(s=>!(I.rp[s.key+'|'+tid]||{}).abs);
  if(!L.length) return err('Il n’y a aucune nouvelle demande à envoyer pour ces jours-là.');
  S.dr=null;
  /* une demande déjà faite pour une seule séance garde sa raison et rejoint l’absence (seul : elle redevient seule si l’absence est annulée) */
  const ok=await runAll(L.map(s=>()=>{const r=I.rp[s.key+'|'+tid], ref=col('remplacements').doc(candId(s.key,tid));
    return r?ref.update({abs:id,seul:true,maj}):ref.set({seance:s.key,cours:s.c.id,groupe:s.grp||'',date:s.date,enseignant:tid,motif,abs:id,maj});}),`Absence déclarée : ${pl(L.length,'demande envoyée','demandes envoyées')}`);
  if(ok) logEv('aff','a déclaré une absence',`${abJours(f.du,f.au)} · ${pl(L.length,W('séance','cours'),W('séances','cours'))}`);
}
/* Les absences déclarées à venir, sous les tuiles de Mes séances : chacune s’annule d’un clic. Une séance déplacée depuis, ou
   refaite par le générateur, n’attend plus de remplaçant. */
function abMiennes(tid){
  const t=todayISO(), G=new Map();
  for(const r of S.data.remplacements) if(r.abs&&r.enseignant===tid&&r.date>=t){if(!G.has(r.abs))G.set(r.abs,[]);G.get(r.abs).push(r);}
  return [...G].map(([id,L])=>{const ds=L.map(r=>r.date).sort();return {id,L,du:ds[0],au:ds[ds.length-1],regle:L.filter(r=>r.regle||!findSess(r.date,r.seance)).length};}).sort((a,b)=>a.du.localeCompare(b.du));
}
function abPanneau(tid){
  const A=abMiennes(tid);if(!A.length) return '';
  return `<section class="panel" id="ab-mes"><h2>Mes absences déclarées</h2><ul class="plist u-mt8">${A.map(a=>`<li><span><b>${esc(abJours(a.du,a.au).replace(/^./,c=>c.toUpperCase()))}</b> <span class="muted">${pl(a.L.length,W('séance','cours'),W('séances','cours'))} · ${a.regle?pl(a.regle,'remplacement réglé','remplacements réglés'):'en attente d’un remplaçant'}</span></span>${S.conn==='shared'?`<button class="btn sm ghost" type="button" data-act="ab-annuler" data-id="${esc(a.id)}"${dis()} aria-label="${esc('Annuler l’absence '+abJours(a.du,a.au))}">Annuler l’absence</button>`:''}</li>`).join('')}</ul>${A.some(a=>a.regle)?`<p class="help">${W('Une séance déjà confiée','Un cours déjà confié')} à un remplaçant ne vous revient pas si vous annulez : voyez l’administration.</p>`:''}</section>`;
}
async function abAnnuler(id){
  const a=abMiennes(S.teacher).find(x=>x.id===id);if(!a||S.busy) return;
  if(await runAll(a.L.map(r=>()=>{const ref=col('remplacements').doc(r.id);return r.seul&&!r.regle?ref.update({abs:null,seul:null}):ref.delete();}),'Absence annulée')) logEv('aff','a annulé son absence',abJours(a.du,a.au));
}

/* ---- Administration : remplacer un absent d’un seul geste, ou choisir une autre date ---- */
function abRemplHTML(s,a){
  const out=a.remp.concat(a.absent), L=afSuggest(s,a).slice(0,3);
  if(L.length) return out.map(x=>`<div class="af-sugg ab-rempl"><p class="sb-h3">Pour remplacer ${esc(tName(x))}</p><ul class="af-list">${L.map(o=>`<li>${avHTML(o.t.nom,o.t.photo||'')}<span class="nm">${esc(o.t.nom)}<small>${esc(afWhy(o))}</small></span><span class="af-btns"><button class="btn sm yes" type="button" data-act="ab-rempl" data-tid="${esc(o.t.id)}" data-abs="${esc(x)}" ${sAt(s)} aria-label="${esc(`Attribuer à ${o.t.nom} et libérer ${tName(x)}`)}"${dis()}>Attribuer et libérer</button></span></li>`).join('')}</ul></div>`).join('');
  const D=abDates(s,5);
  return `<div class="af-sugg ab-rempl" id="ab-dates"><p class="sb-h3">Aucun remplaçant libre avec ce module</p>${D.length?`<p class="help">${W('Déplacer la séance','Déplacer le cours')} ? Prochains jours libres pour la classe et l’enseignant, au même moment :</p><div class="row">${D.map(x=>`<button class="btn sm" type="button" data-act="ab-date" ${sAt(s)} data-to="${x.ds}"${dis()}>${esc(dayLabel(parse(x.ds)))}${x.dispo?' · disponible':''}</button>`).join('')}</div>${daysBetween(s.date,D[0].ds)>30?'<p class="help">L’horaire de la classe est plein d’ici là. Vous pouvez aussi échanger deux séances en glissant l’une sur l’autre dans le calendrier.</p>':''}`:`<p class="help">Aucune date libre d’ici la fin de l’année scolaire : la classe ou l’enseignant ont déjà une séance chaque jour à ce moment. Vous pouvez échanger deux séances en glissant l’une sur l’autre dans le calendrier.</p>`}</div>`;
}
/* Les n prochains jours de classe où la classe, ses enseignants et ses locaux sont libres au même moment */
function abDates(s,n){
  const ts=s.tch.filter(abConnu), res=ressOf(s), out=[], t=todayISO();
  if(ts.some(x=>onLeave(byId(S.data.enseignants,x)))) return out;
  /* jusqu’à la fin de l’année scolaire : l’horaire d’une classe est souvent plein pour des mois */
  let d=parse(s.date>t?s.date:t);const fin=cfg().fin;
  for(let i=0;i<300&&out.length<n&&!(fin&&iso(d)>=fin);i++){
    d=addDays(d,1);const ds=iso(d), j=d.getDay();
    if(j===0||j===6||offDay(ds)||ts.some(x=>abAbsent(x,ds)||dispoOf(x,ds)==='N')) continue;
    if(sessionsOn(ds).some(o=>o.key!==s.key&&!o.cancelled&&o.start<s.end&&s.start<o.end&&(o.grp===s.grp||(!sameMod(o.c,s.c)&&(o.tch.some(x=>ts.includes(x))||ressOf(o).some(r=>res.includes(r))))))) continue;
    if(res.some(r=>ressIndispo(r,ds))||occPendant(ds,s.start,s.end).some(o=>o.ens.some(x=>ts.includes(x))||o.ress.some(r=>res.includes(r)))) continue;
    if(S.data.examens.some(e=>!e.seance&&e.date===ds&&(e.groupe===s.grp||ts.includes(e.surveillant))&&toMin(e.debut)<s.end&&s.start<toMin(e.fin))) continue;
    out.push({ds,dispo:ts.length>0&&ts.every(x=>dispoCovers(dispoOf(x,ds),s))});
  }
  return out;
}
/* Le remplaçant d’abord, puis l’absent : la séance n’est jamais sans personne si une écriture échoue */
async function abRemplacer(s,tid,absent){
  if(!isAdmin()||S.busy) return;
  const a=staffing(s), rp=affIdx().rp[s.key+'|'+absent];
  if(!a.assigned.includes(absent)||!afSuggest(s,a).some(o=>o.t.id===tid)){toast('La situation a changé : cet enseignant n’est plus libre.','bad');render();return;}
  const ok=await affWrite(async()=>{
    await col('candidatures').doc(candId(s.key,tid)).set(Object.assign(candDoc(s,tid,'approuve'),{par:'admin'}));
    await col('candidatures').doc(candId(s.key,absent)).set(candDoc(s,absent,'retire'));
    if(rp) await abSolde(rp);
  },`${tName(tid)} remplace ${tName(absent)}`);
  if(ok) logEv('aff',`a confié la séance à ${tName(tid)}, en remplacement de ${tName(absent)}`,sObj(s),s);
}

/* ---- Les enseignants attribués, copiés sur la séance pour l’élève (x.profs) ---- */
/* Côté élève, les candidatures sont refusées : les enseignants viennent de la séance. null : le titulaire. */
function abProfs(c,key){
  if(S.loaded.candidatures) return null;
  const m=/_(\d{4}-\d{2}-\d{2})$/.exec(String(key||''));if(!m) return null;
  const x=(c.extras||[]).find(e=>e.id===String(key).slice(String(c.id).length+1,m.index));
  return x&&Array.isArray(x.profs)?[...x.profs]:null;
}
const abMeme=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
/* Ce qu’il faut écrire sur la séance x pour qu’elle suive ses candidatures cs ; null : rien à changer.
   La date du changement (modif.le) vient des données : deux administrateurs écrivent la même chose, et un changement ancien
   ne fait pas d’avis. Un premier enseignant ou un enseignant de plus n’est pas un changement ; un enseignant qui part, oui. */
function abEcart(c,x,cs){
  const key=`${c.id}_${x.id}_${x.date}`, t=ensAt(c,sessWhen(c,key)), tit=[t].filter(abConnu);
  const nu=(cs.length?tchDe(t,cs):[t]).filter(abConnu), old=Array.isArray(x.profs)?x.profs:tit;
  if(abMeme(old,nu)) return null;
  const p={profs:abMeme(nu,tit)?null:nu};
  if(abVenir(x)&&old.some(i=>!nu.includes(i))){
    const h=avCharge(c,x.date+'T'+x.debut), le=cs.map(d=>d.maj||'').concat(h||'').sort().pop()||new Date().toISOString();
    if(avRecent(le)) p.modif=avNote(x,'ens',{},le);
  }
  return p;
}
/* Rattrapage, depuis un compte d’administration : après chaque changement (attribution, chargé de cours, approbation automatique)
   et pour les données d’avant. Rien ne s’écrit quand tout concorde, et le même écart est tenté trois fois au plus :
   il s’arrête seul, même si une écriture est refusée ou défaite ailleurs. Les documents touchés sont relus avant d’écrire, pour ne pas suivre une copie en retard. */
let _abS={}, _abT=0, _abRun=false;const _abSig=new Map();
function abSync(){
  const D=S.data;
  if(S.canAdmin!==true||!DB||S.archive||S.offline||S.conn!=='shared'||!allLoaded()||!S.loaded.candidatures) return;
  if(_abS.c===D.cours&&_abS.g===D.config&&_abS.a===D.candidatures&&_abS.e===D.enseignants) return;
  _abS={c:D.cours,g:D.config,a:D.candidatures,e:D.enseignants};
  clearTimeout(_abT);_abT=setTimeout(abSyncGo,1200);
}
function abEcarts(c,by){
  const p={};for(const x of c.extras||[]){if(!x.date||!x.debut) continue;const e=abEcart(c,x,by[`${c.id}_${x.id}_${x.date}`]||[]);if(e)p[x.id]=e;}
  return Object.keys(p).length?p:null;
}
async function abSyncGo(){
  if(S.canAdmin!==true||S.archive||S.offline||!DB) return;
  if(S.busy||_abRun){_abT=setTimeout(abSyncGo,800);return;}
  _abRun=true;
  try{
    for(const c of S.data.cours.filter(c=>abEcarts(c,affIdx().by))){
      const [r,q]=await Promise.all([col('cours').doc(c.id).get(),col('candidatures').where('cours','==',c.id).get()]);
      if(!r.exists||(r.metadata||{}).fromCache||(q.metadata||{}).fromCache) continue;
      const by={};for(const d of q.docs){const v=d.data();(by[v.seance]||(by[v.seance]=[])).push(v);}
      const p=abEcarts(normCours([coursIn(Object.assign({},r.data(),{id:c.id}))])[0],by), sig=JSON.stringify(p);
      const k=c.id+sig, n=_abSig.get(k)||0;if(!p||n>=3) continue;
      _abSig.set(k,n+1);
      await jrSys(()=>col('cours').doc(c.id).update({seances:p}));
    }
  }catch(e){}
  _abRun=false;
}

/* ---- Les changements récents d’une séance : mention « Modifié » et avis ---- */
const avRecent=le=>{const n=Date.now()-new Date(le).getTime();return n>-864e5&&n<AV_JOURS*864e5;};
/* La note de changement à écrire sur la séance x : elle s’ajoute à celle qui est encore récente */
function avNote(x,quoi,de,le){
  const m=x.modif&&x.modif.le&&avRecent(x.modif.le)?x.modif:{};
  return {le:le||new Date().toISOString(),quoi:[...new Set((m.quoi||[]).concat(quoi))],de:Object.assign({},m.de,de)};
}
/* Les locaux d’une séance, en texte : le local inscrit, puis ceux du catalogue */
const avLocaux=s=>[s.salle].concat(ressOf(s).filter(id=>(ressCat().find(r=>r.id===id)||{}).type==='local').map(ressName)).filter(Boolean).join(', ');
/* Le local de la séance x passe de « avant » à « apres ». Revenir au local d’avant retire la note : une case cochée par erreur ne fait pas d’avis. */
function avLocal(x,avant,apres){
  if(avant===apres||!abVenir(x)) return;
  const m=x.modif&&avRecent(x.modif.le)?x.modif:null, deja=!!m&&(m.quoi||[]).includes('local'), de=deja&&m.de&&m.de.salle!=null?m.de.salle:avant;
  if(deja&&de===apres){const q=m.quoi.filter(k=>k!=='local');if(q.length)x.modif=Object.assign({},m,{quoi:q});else delete x.modif;return;}
  x.modif=avNote(x,'local',{salle:de});
}
/* Le chargé de cours (ou le responsable) a changé récemment et cette séance est touchée : la date du changement, sinon ''.
   Rien n’est écrit sur les séances : l’historique du module (chargeHist) le dit déjà, et l’élève le lit. */
function avCharge(c,when){
  const m=modOf(c), L=ensHistL(m?m.chargeHist:c.ensHist), z=L[L.length-1], p=L[L.length-2], t=ensAt(c,when);
  return p&&z.du&&p.ens&&t&&p.ens!==t&&when>=z.du&&avRecent(z.du)?new Date(z.du).toISOString():'';
}
function avModif(s){
  if(!s||s.kind!=='cours'||s.cancelled||isPast(s)) return null;
  const x=(s.extra||{}).modif, m=x&&x.le&&Array.isArray(x.quoi)&&x.quoi.length&&avRecent(x.le)?{le:x.le,quoi:[...x.quoi],de:x.de||{}}:null;
  if(m&&m.quoi.includes('ens')) return m;
  const le=avCharge(s.c,sWhen(s));
  if(!le||!s.tch.includes(ensAt(s.c,sWhen(s)))) return m;
  return m?{le:m.le>le?m.le:le,quoi:m.quoi.concat('ens'),de:m.de}:{le,quoi:['ens'],de:{}};
}
const avTitre=q=>[q.includes('date')||q.includes('heure')?W('Séance déplacée','Cours déplacé'):'',q.includes('local')?'Local changé':'',q.includes('ens')?'Enseignant changé':''].filter(Boolean).join(' · ')||'Modifié';
function avTexte(s,m){
  const de=m.de||{}, q=m.quoi, out=[];
  const per=de.debut&&de.fin?momentIn(toMin(de.debut),toMin(de.fin)):'';
  if(q.includes('date')&&de.date) out.push(`Avant : ${dayLabel(parse(de.date)).toLowerCase()}${per?', '+per:''}`);
  else if(q.includes('heure')&&per) out.push(`Avant : ${per}`);
  if(q.includes('local')){const l=avLocaux(s);out.push(`Local : ${l||'à confirmer'}${de.salle?` (avant : ${de.salle})`:''}`);}
  if(q.includes('ens')) out.push(`Enseignant : ${s.tch.filter(abConnu).map(tName).join(', ')||'à confirmer'}`);
  return out.join(' · ');
}
/* Dans une fenêtre de séance */
const avLigne=s=>{const m=avModif(s);return m?`<div class="notice" id="av-modif"><p><b>Modifié : ${esc(avTitre(m.quoi).toLowerCase())}.</b> ${esc(avTexte(s,m))}</p></div>`:'';};
/* Les séances à venir changées récemment. f(s, m) rend ce qui intéresse la personne dans m.quoi, ou null.
   Un même changement fait à plusieurs séances d’un cours (nouveau chargé, nouveau local) donne un seul avis. */
function avListe(f){
  const t=todayISO(), G=new Map();
  for(const c of S.data.cours){
    const h=((modOf(c)||c).chargeHist||c.ensHist||[]).length>1;
    for(const x of c.extras||[]){
      if(!x.date||x.date<t||(!x.modif&&!h)) continue;
      const s=findSess(x.date,`${c.id}_${x.id}_${x.date}`), m=avModif(s), q=m&&f(s,m);if(!q||!q.length) continue;
      const k=[c.id,m.le,q.join()].join('|'), v=G.get(k);
      if(v){v.n++;if(sWhen(s)<sWhen(v.s))v.s=s;}else G.set(k,{s,m:Object.assign({},m,{quoi:q}),n:1});
    }
  }
  return [...G.values()].map(v=>({s:v.s,n:v.n,le:v.m.le,quoi:v.m.quoi,titre:avTitre(v.m.quoi),
    texte:v.n>1?avTexte(v.s,Object.assign({},v.m,{de:{salle:v.m.de.salle}})):avTexte(v.s,v.m)})).sort((a,b)=>sWhen(a.s).localeCompare(sWhen(b.s)));
}
/* Dans la cloche. L’enseignant dont la candidature vient d’être approuvée le sait déjà. */
function avNotifs(who){
  const by=affIdx().by;
  return avListe((s,m)=>{
    if(!s.tch.includes(who)) return null;
    return (by[s.key]||[]).some(d=>d.enseignant===who&&d.statut==='approuve')?m.quoi.filter(k=>k!=='ens'):m.quoi;
  }).map(a=>({id:`m:${a.s.key}:${a.le}:${a.quoi.join('-')}${a.quoi.includes('ens')?':'+a.s.tch.join('-'):''}`,t:a.le,tone:/date|heure/.test(a.quoi.join())?'warn':'info',title:a.titre,
    text:`${a.s.c.code?a.s.c.code+' ':''}${a.s.c.titre} · ${gName(a.s.grp)}, ${a.n>1?pl(a.n,W('séance','cours'),W('séances','cours'))+' à venir, dès le ':''}${dayLabel(parse(a.s.date)).toLowerCase()}. ${a.texte}.`,go:{k:'sess',key:a.s.key,date:a.s.date}}));
}

document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b||b.disabled||!/^ab-/.test(b.dataset.act)) return;
  const a=b.dataset.act;
  if(a==='ab-open') openDrawer({kind:'abs',draft:{du:'',au:'',motif:''},err:''});
  else if(a==='ab-annuler') await abAnnuler(b.dataset.id);
  else if(a==='ab-rempl'){const s=findSess(b.dataset.date,b.dataset.key);if(s) await abRemplacer(s,b.dataset.tid,b.dataset.abs);}
  else if(a==='ab-date') openMove(b.dataset.key,b.dataset.date,b.dataset.to,null);
});
document.addEventListener('submit',e=>{if(e.target.dataset&&e.target.dataset.form==='ab-dec'){e.preventDefault();abEnvoyer();}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.ab&&S.dr&&S.dr.kind==='abs')S.dr.draft[t.dataset.ab]=t.value;});
document.addEventListener('change',e=>{
  const t=e.target;if(!t.dataset||!t.dataset.ab||!S.dr||S.dr.kind!=='abs') return;
  S.dr.draft[t.dataset.ab]=t.value;S.dr.err='';if(t.dataset.ab!=='motif') renderDrawer();
});
