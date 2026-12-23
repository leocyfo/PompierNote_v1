/* ---------- Disponibilités : semaine type, heures maximales, charge du personnel ----------
   disponibilites/<enseignant> : { jours : { '2026-10-13' : 'J' | 'AM' | 'PM' | 'N' }, maxH : 20 }
     'N' : non disponible, dit par l’enseignant ; un jour absent : pas encore répondu ; maxH absent : pas de maximum. */
const dsMax=tid=>{const n=+((S.data.dispos[tid]||{}).maxH);return n>0?n:null;};
/* Une séance que l’enseignant ne peut pas donner, d’après ce qu’il a répondu ; sans réponse, on ne sait pas */
const dsRefuse=(tid,s)=>{const v=dispoOf(tid,s.date);return !!v&&!dispoCovers(v,s);};
/* Heures prévues dans la semaine (lundi) d’une date : séances non annulées, données ou à venir, comme dans Personnel › Heures.
   sauf : la clé d’une séance à ne pas compter */
function dsHeures(tid,date,sauf){
  const m=monday(parse(date));let h=0;
  for(let i=0;i<5;i++) for(const o of sessionsOn(iso(addDays(m,i)))) if(!o.cancelled&&o.key!==sauf&&o.tch.includes(tid)) h+=sHours(o);
  if(optAll().some(o=>o.occupe)) for(let i=0;i<7;i++) for(const o of occDuJour(iso(addDays(m,i)))) if(o.ens.includes(tid)) h+=(o.end-o.start)/60;
  return h;
}
/* Pourquoi ne pas proposer cet enseignant pour cette séance ('' : rien ne l’empêche).
   extra : { enseignant : [séances déjà proposées dans le même lot] } */
function dsBloque(tid,s,extra){
  if(dsRefuse(tid,s)) return 'non disponible à ce moment';
  const max=dsMax(tid);if(!max) return '';
  const w=iso(monday(parse(s.date)));let h=dsHeures(tid,s.date,s.key)+sHours(s);
  for(const o of (extra||{})[tid]||[]) if(o.key!==s.key&&!o.tch.includes(tid)&&iso(monday(parse(o.date)))===w) h+=sHours(o);
  return h>max+.001?`${hrFmt(h)} h cette semaine-là, maximum ${hrFmt(max)} h`:'';
}
/* Attribuer à la main ou approuver reste permis : on avertit seulement */
const dsAvis=(tid,s)=>{const r=s?[dsBloque(tid,s),ensAvis(tid,s)].filter(Boolean).join(', '):'';return r?' · Attention : '+r:'';};
const dsEtat=(tid,s)=>dsBloque(tid,s)||(dispoCovers(dispoOf(tid,s.date),s)?'disponible':'disponibilité non indiquée');

/* ---- Semaine type : S.pg.dsw = { v : [lundi…vendredi], du, au, rem } ; S.pg.dso : ouverte ('1') ou fermée ('0') ---- */
const dsFin=()=>{const f=cfg().fin;if(f) return f;const y=yearStart();return (+y.slice(0,4)+1)+'-06-30';};
function dsType(){
  const t=todayISO(), deb=cfg().debut||'';
  return S.pg.dsw||(S.pg.dsw={v:['','','','',''],du:deb>t?deb:t,au:dsFin(),rem:false});
}
/* Ouverte tant qu’aucun jour à venir n’a de réponse enregistrée */
const dsOuvert=tid=>S.pg.dso?S.pg.dso==='1':!Object.entries((S.data.dispos[tid]||{}).jours||{}).some(([d,v])=>v&&d>=todayISO());
function dsTypeHTML(tid,dr){
  const w=dsType(), on=dsOuvert(tid), msg=S.pg.dsm&&S.pg.dsm.tid===tid?S.pg.dsm.t:'';
  const opts=v=>[['','Ne pas changer'],...Object.entries(DISPO)].map(([k,l])=>`<option value="${k}"${k===v?' selected':''}>${l}</option>`).join('');
  return `<div class="dsx"><div class="dsx-h"><button type="button" class="btn" id="ds-open" data-act="pg-set" data-k="dso" data-v="${on?'0':'1'}" aria-expanded="${on}" aria-controls="ds-type">${icon('calok')}Semaine type</button><span class="muted sm">Remplissez toute l’année en une fois.</span></div>
    ${on?`<div class="dsx-b" id="ds-type"><div class="dsx-days">${DAYS.map((nm,i)=>`<label class="field"><span>${nm}</span><select id="ds-v${i}" data-ds="${i}">${opts(w.v[i])}</select></label>`).join('')}</div>
      <div class="row dsx-r"><label class="field"><span>Du</span><input type="date" id="ds-du" data-f="ds" data-ds="du" value="${esc(w.du)}" min="${todayISO()}"></label><label class="field"><span>Au</span><input type="date" id="ds-au" data-f="ds" data-ds="au" value="${esc(w.au)}" min="${todayISO()}"></label>
        <fieldset class="dsx-k"><legend>Jours déjà remplis</legend><label class="ck"><input type="radio" name="ds-rem" id="ds-garde" data-ds="garde"${w.rem?'':' checked'}><span>Les garder</span></label><label class="ck"><input type="radio" name="ds-rem" id="ds-remplace" data-ds="remplace"${w.rem?' checked':''}><span>Les remplacer</span></label></fieldset></div>
      <div class="row"><button type="button" class="btn" id="ds-apply" data-act="ds-apply">Appliquer au calendrier</button><span class="muted sm">Les congés et les jours passés sont sautés.</span></div></div>`:''}
    <p class="dsx-m" id="ds-msg" role="status">${esc(msg)}</p>
    <label class="field dsx-max"><span>Heures maximales par semaine (facultatif)</span><input id="ds-max-${esc(tid)}" data-f="ds" data-ds="max" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="Ex. 20" value="${esc(dr.maxH)}"></label></div>`;
}
/* Applique la semaine type au brouillon ; renvoie [jours changés, jours déjà remplis gardés, premier jour changé] */
function dsApplique(dr,w){
  let n=0, k=0, un='', d=parse(w.du<todayISO()?todayISO():w.du);
  for(let i=0;i<400&&iso(d)<=w.au;i++,d=addDays(d,1)){
    const x=iso(d), v=w.v[(d.getDay()+6)%7], cur=dr.jours[x];
    if(!v||dispoLocked(x)||cur===v) continue;
    if(cur&&!w.rem){k++;continue;}
    dr.jours[x]=v;n++;un=un||x;
  }
  if(n) dr.dirty=true;
  return [n,k,un];
}
/* Écrit seulement ce qui a changé par-dessus ce que la base contient : ni maxH ni les jours remplis ailleurs ne se perdent.
   Une fiche d’exemple enregistrée devient une vraie fiche ; les jours de plus de 45 jours sont retirés. */
function dsDoc(cur,dr){
  const lim=iso(addDays(new Date(),-45)), jours=Object.assign({},cur.jours);
  for(const k of new Set([...Object.keys(dr.base),...Object.keys(dr.jours)])) if(dr.base[k]!==dr.jours[k]){if(dr.jours[k])jours[k]=dr.jours[k];else delete jours[k];}
  for(const k of Object.keys(jours)) if(k<lim||!DISPO[jours[k]]) delete jours[k];
  const doc=Object.assign({},cur,{jours,maj:new Date().toISOString()});delete doc.exemple;
  if(dr.maxH!==dr.baseH){const n=dsNum(dr.maxH);if(n)doc.maxH=n;else delete doc.maxH;}
  return doc;
}
const dsNum=v=>{const t=String(v||'').trim().replace(',','.');return t===''?null:Math.round(+t*10)/10;};
async function dsSave(dr){
  if(!dr||!dr.dirty||S.busy) return;
  const n=dsNum(dr.maxH);
  if(n!==null&&!(n>=1&&n<=80)){toast('Heures maximales : un nombre de 1 à 80, ou rien.','bad');const f=document.getElementById('ds-max-'+dr.tid);if(f)f.focus();return;}
  S.busy=true;render();
  const ok=await write(async()=>{
    const r=col('disponibilites').doc(dr.tid);let cur=S.data.dispos[dr.tid]||{};
    if(!S.offline) try{const x=await r.get();if(x.exists)cur=x.data();}catch(e){}
    await r.set(dsDoc(cur,dr));
  },'Disponibilités enregistrées');
  S.busy=false;if(ok){dr.dirty=false;S.pg.dsm=null;}render();
}
document.addEventListener('change',e=>{
  const k=e.target.dataset&&e.target.dataset.ds;if(k==null||k==='max') return;
  const w=dsType(), v=e.target.value;
  if(k==='du'||k==='au') w[k]=v;else if(k==='garde'||k==='remplace') w.rem=k==='remplace';else w.v[+k]=v;
});
document.addEventListener('input',e=>{
  const t=e.target, dr=S.pg.dd;if(!t.dataset||t.dataset.ds!=='max'||!dr) return;
  dr.maxH=t.value;if(!dr.dirty){dr.dirty=true;render();}
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act="ds-apply"]'), dr=S.pg.dd;if(!b||!dr) return;
  const w=dsType();
  if(!w.v.some(Boolean)){toast('Choisissez au moins un jour de la semaine type.','bad');return;}
  if(!w.du||!w.au||w.au<w.du){toast('Vérifiez les dates : la fin vient après le début.','bad');return;}
  const [n,k,un]=dsApplique(dr,w);
  /* le mois affiché n’a peut-être aucun jour changé (vacances) : on montre le premier qui en a */
  if(un&&un.slice(0,7)>(S.pg.dm||todayISO().slice(0,7))) S.pg.dm=un.slice(0,7);
  S.pg.dsm={tid:dr.tid,t:[n?pl(n,'jour changé','jours changés'):'Aucun jour à changer dans cette période',k?pl(k,'jour déjà rempli, gardé','jours déjà remplis, gardés'):'',n?'Enregistrez pour confirmer':''].filter(Boolean).join(' · ')};
  render();
});

/* ---------- Administration : disponibilités et charge (Affectations) ----------
   Les 30 prochains jours : qui n’a pas répondu, les heures prévues de chaque semaine et le maximum de chacun. */
function dsCharge(){
  const t=todayISO(), fin=iso(addDays(new Date(),30)), jours=[], sem=[];
  for(let d=parse(t);iso(d)<=fin;d=addDays(d,1)) if((d.getDay()+6)%7<5&&!offDay(iso(d))) jours.push(iso(d));
  for(let m=baseMonday();iso(m)<=fin;m=addDays(m,7)) sem.push(iso(m));
  return {jours,sem,L:teachers().map(p=>{
    const n=jours.filter(d=>dispoOf(p.id,d)).length, max=dsMax(p.id), h=sem.map(m=>dsHeures(p.id,m)), conge=onLeave(p);
    return {p,n,max,h,conge,muet:!conge&&jours.length>0&&!n,trop:max?h.filter(x=>x>max+.001).length:0};
  }).sort((a,b)=>b.muet-a.muet||(b.trop>0)-(a.trop>0)||collator.compare(a.p.nom,b.p.nom))};
}
function dsChargePage(){
  const {jours,sem,L}=dsCharge(), muets=L.filter(x=>x.muet).length, trop=L.filter(x=>x.trop).length, N=jours.length;
  const tb=`<div class="toolbar"><button class="btn" type="button" id="ds-retour" data-act="pg-set" data-k="at" data-v="open">${icon('left')}Affectations</button><p class="summary u-m0"><span class="${muets?'need':''}"><b id="ds-muets">${muets}</b>sans réponse</span><span class="${trop?'need':''}"><b id="ds-trop">${trop}</b>au-dessus du maximum</span></p></div>`;
  if(!L.length) return tb+emptyBox('Aucun enseignant inscrit','L’administration ajoute les enseignants dans le menu Personnel.');
  const rep=x=>x.conge?'<span class="chip off">En congé</span>':x.muet?'<span class="chip bad">Pas répondu</span>':!N?'<span class="muted">Aucun jour de classe</span>':x.n<N?`<span class="chip warn">${pl(x.n,'jour','jours')} sur ${N}</span>`:'<span class="chip ok">Complet</span>';
  const cell=(h,x)=>{const o=x.max&&h>x.max+.001;return `<b${o?' class="bad-t"':''}>${hrFmt(h)} h</b>${o?`<small class="bad-t dsx-o">dépasse de ${hrFmt(h-x.max)} h</small>`:''}`;};
  const lbl=m=>'Semaine du '+shortDate(parse(m));
  return tb+`<h2 class="sb-h3">Disponibilités et charge</h2><p class="help u-mb10">Les réponses pour les 30 prochains jours et les heures prévues chaque semaine. Ouvrez un enseignant pour voir ou remplir ses disponibilités.</p>
    <div class="tbl-wrap"><table class="tbl stack" id="ds-tbl"><thead><tr><th>Enseignant</th><th>Réponse</th><th class="num">Maximum</th>${sem.map(m=>`<th class="num">${esc(lbl(m))}</th>`).join('')}</tr></thead><tbody>${L.map(x=>`<tr class="row-link" data-act="ds-fiche" data-id="${esc(x.p.id)}"><td><span class="tb-who">${avHTML(x.p.nom,x.p.photo||'')}<span><button class="link" type="button" data-act="ds-fiche" data-id="${esc(x.p.id)}">${esc(x.p.nom)}</button></span></span></td><td class="tb-top">${rep(x)}</td><td class="num" data-l="Maximum">${x.max?`${hrFmt(x.max)} h`:'<span class="muted">aucun</span>'}</td>${x.h.map((h,i)=>`<td class="num tb-line" data-l="${esc(lbl(sem[i]))}">${cell(h,x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act="ds-fiche"]');if(!b) return;
  openFiche('personnel',b.dataset.id);S.pg.tab='competences';render();
});
