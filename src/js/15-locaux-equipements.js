/* ---------- Locaux et équipements (salles, camions, tour, bassin…) ----------
   Le catalogue est dans config/ecole.ressources : { id, nom, type } — type : local | equip.
   Chaque cours d’un module peut en demander (cours[].ress), pour toutes les classes ; une séance peut avoir les siens (x.ress).
   Deux séances au même moment avec le même local ou équipement sont en conflit, sauf si c’est le même module
   (les classes sont alors réunies), comme pour les enseignants. */
const RES_T={local:'Local',equip:'Équipement'};
/* Un module peut en ajouter (resources) : ils se réservent comme les autres, sans paraître dans les réglages (mod : son nom) */
const ressCat=()=>{const L=cfg().ressources||[], X=optListe('resources');return X.length?L.concat(X.map(r=>Object.assign({mod:true},r))):L;};
const ressAll=()=>ressCat().slice().sort((a,b)=>(a.type===b.type?0:a.type==='local'?-1:1)||collator.compare(a.nom||'',b.nom||''));
const ressName=id=>{const r=ressCat().find(x=>x.id===id);return r?r.nom:'';};
const ressNames=ids=>ids.map(ressName).filter(Boolean).join(', ');
function ressOf(s){
  if(!s||s.kind!=='cours'||!ressCat().length) return [];
  const x=s.extra||{};
  if(Array.isArray(x.ress)) return x.ress.filter(ressName);
  const out=[];for(const c of xCours(modOf(s.c),x)) for(const id of c.ress||[]) if(ressName(id)&&!out.includes(id)) out.push(id);
  return out;
}
/* Ce qui est vraiment enregistré pour la séance : ce qui vient d’un module absent reste, même sans nom à montrer */
const ressBrut=s=>Array.isArray((s.extra||{}).ress)?s.extra.ress:ressOf(s);
function ressClash(s){
  const mine=ressOf(s);if(!mine.length||s.cancelled) return [];
  const out=[];
  for(const o of sessionsOn(s.date)){
    if(o.key===s.key||o.cancelled||o.kind!=='cours'||!(o.start<s.end&&s.start<o.end)||sameMod(o.c,s.c)) continue;
    const theirs=ressOf(o);for(const id of mine) if(theirs.includes(id)) out.push({id,o});
  }
  /* pris par un module (location, cours externe) : o.ext, avec o.libelle */
  for(const o of occPendant(s.date,s.start,s.end)) for(const id of mine) if(o.ress.includes(id)) out.push({id,o});
  return out;
}
const ressClashLbl=cl=>{const types=new Set(cl.map(x=>(ressCat().find(r=>r.id===x.id)||{}).type));return types.size===1&&types.has('local')?'Conflit de local':types.size===1?'Conflit d’équipement':'Conflit de local et d’équipement';};
/* Cases à cocher des locaux et équipements (dans la fenêtre d’une séance, ou pour un cours du module) */
const ressPicks=(ids,attrs)=>ressAll().map(r=>`<label class="pk"><input type="checkbox" value="${esc(r.id)}" ${attrs}${ids.includes(r.id)?' checked':''}${dis()}><span>${esc(r.nom)}<small>${RES_T[r.type]||''}</small></span></label>`).join('');
/* Dans la fenêtre d’une séance : ce qu’elle utilise, les conflits, et la modification pour cette séance seulement */
function ressBoxHTML(s){
  const all=ressAll(), ids=ressOf(s);
  if(!all.length) return '';
  const cl=isPast(s)?[]:ressClash(s), can=isAdmin()&&S.conn==='shared'&&!!s.extra, own=Array.isArray((s.extra||{}).ress), ed=!!(S.dr&&S.dr.ressEd)&&can;
  const li=ids.map(id=>{const c=cl.filter(x=>x.id===id), hs=isPast(s)?'':ressIndispo(id,s.date);return `<li><span class="chip ${c.length||hs?'bad':'off'}">${esc(ressName(id))}</span>${hs?`<span class="bad-t">${esc(hs)}</span>`:''}${c.length?`<span class="bad-t">aussi pour ${esc(c.map(x=>x.o.ext?x.o.libelle:gName(x.o.grp)+(x.o.c.code?' ('+x.o.c.code+')':'')).join(', '))} à ce moment</span>`:''}</li>`;}).join('');
  return `<section class="af-box" id="rs-box"><div class="af-box-h"><h3 class="sb-h3">Locaux et équipements${cl.length?' <span class="chip bad" id="rs-clash">Conflit</span>':''}</h3>${can?`<button class="btn sm ghost" type="button" id="rs-edit" data-act="rs-edit">${ed?'Terminer':'Modifier'}</button>`:''}</div>
    ${ids.length?`<ul class="rs-list">${li}</ul>`:'<p class="help" id="rs-none">Aucun pour cette séance.</p>'}
    ${ed?`<div class="pk-list u-mt10" id="rs-picks">${ressPicks(ids,`data-rs="1" ${sAt(s)}`)}</div>${own&&linkedX(s)?`<div class="row u-mt8"><button class="btn sm ghost" type="button" id="rs-reset" data-act="rs-reset" ${sAt(s)}${dis()}>Revenir à ceux du cours du module</button></div>`:''}`
      :!own&&ids.length&&linkedX(s)?'<p class="help u-mt6">Selon le cours du module.</p>':own&&linkedX(s)?'<p class="help u-mt6">Choisis pour cette séance seulement.</p>':''}</section>`;
}
/* Enregistre les locaux et équipements d’une séance (null : revenir à ceux du cours du module) */
async function saveSessRess(s,ids){
  const c=byId(S.data.cours,s.c.id);if(!c||!s.extra||S.busy) return false;
  const doc=courseDoc(c), x=doc.extras.find(e=>e.id===s.extra.id);if(!x) return false;
  const av=avLocaux(s);
  if(ids) x.ress=ids; else delete x.ress;
  avLocal(x,av,avLocaux(Object.assign({},s,{extra:x})));
  S.busy=true;renderDrawer();
  const ok=await write(()=>putCours(c.id,doc),ids?'Locaux et équipements enregistrés':'Locaux et équipements du module repris');
  S.busy=false;render();
  return ok;
}
/* Paramètres : la liste des locaux et des équipements de l’école */
function ressPanel(){
  const all=ressAll().filter(r=>!r.mod), can=isAdmin()&&S.conn==='shared';
  const used=id=>comps().some(k=>(k.cours||[]).some(c=>(c.ress||[]).includes(id)));
  return `<section class="dr-sec" id="p-ress"><h2 class="sec-title">Locaux et équipements</h2>
    <p class="help">Les salles, camions, tours ou bassins que les séances se partagent. On les relie aux cours dans le menu Modules ; deux séances qui veulent le même au même moment sont signalées.</p>
    ${all.length?`<ul class="plist u-mt8" id="p-ress-list">${all.map(r=>`<li><span><b>${esc(r.nom)}</b> <span class="muted sm">${RES_T[r.type]||''}${used(r.id)?' · relié à des cours':''}</span></span>${can?`<button type="button" class="x" data-act="p-del-res" data-id="${esc(r.id)}" aria-label="${esc('Retirer '+r.nom)}" title="Retirer"${dis()}>×</button>`:''}</li>`).join('')}</ul>`:''}
    ${can?`<form class="inline-add u-mt10" data-form="p-add-res"><label class="field u-f2-200"><span>Nom</span><input id="p-rnom" maxlength="50" autocomplete="off" placeholder="Ex. Tour d’entraînement"></label><label class="field u-f0-160"><span>Type</span><select id="p-rtype"><option value="equip">Équipement</option><option value="local">Local</option></select></label><button class="btn" type="submit"${dis()}>Ajouter</button></form>`:''}</section>`;
}

