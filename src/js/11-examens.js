/* ---------- Pages : examens ----------
   Les examens planifiés (fiches) et les séances « Examen » de l’horaire, à venir, par classe.
   Les résultats, les notes et les reprises ne sont plus gérés dans le site. */
/* Permis d’entrer ou de modifier un examen (fiche) */
function canEditExam(e){
  if(S.role==='admin') return S.canAdmin!==false;
  if(S.role==='teacher'){if(!permOn('notes'))return false;if(!e)return true;const c=byId(S.data.cours,e.cours);return (c&&c.enseignant===S.teacher)||e.surveillant===S.teacher;}
  return false;
}
const elNum=e=>e&&e.numero!=null&&e.numero!==''&&!isNaN(+e.numero)?+e.numero:1e9;
const byElNum=(a,b)=>elNum(a)-elNum(b)||collator.compare(a.nom||'',b.nom||'');
const examSort=(a,b)=>a.date.localeCompare(b.date)||a.start-b.start;
const xNum=g=>String(gName(g)).replace(/^(Classe|Groupe)\s+/i,'').slice(0,4);
const xDate=(x,cls)=>{const d=parse(x.date);return `<span class="xm-d${cls?' '+cls:''}" aria-hidden="true"><small>${WD[d.getDay()].slice(0,3)}</small><b>${d.getDate()}</b><small>${fMonthS.format(d).replace('.','')}</small></span>`;};
const xTitle=x=>`${x.c?codeOf(x.c):''}${esc(x.c?x.c.titre:x.e.titre||'Examen')}`;
const xSub=x=>esc([x.c&&x.e.titre&&x.e.titre!=='Examen'?x.e.titre:'',x.salle?'Local '+x.salle:'',x.e.surveillant?'Surveillance : '+shortName(tName(x.e.surveillant)):''].filter(Boolean).join(' · '));
const xWhen=x=>{const k=daysBetween(todayISO(),x.date);return `<span class="chip ${k<=2?'exam':'off'}">${k<=0?'Aujourd’hui':k===1?'Demain':k<14?'Dans '+k+' jours':'Dans '+Math.round(k/7)+' semaines'}</span>`;};
const xCls=x=>`<span class="cl-num sm" title="${esc(gName(x.grp))}">${esc(xNum(x.grp))}</span>`;
/* Rangée cliquable : un bouton pour le clavier et les lecteurs d’écran. Si la rangée contient déjà des boutons ou des champs,
   le bouton est un élément à part (invisible, encadré au focus) : pas de contrôle dans un autre (WCAG 4.1.2). */
const hasCtl=h=>/<(button|as|input|select|textarea)|tabindex="0"/.test(h);
const rowOpen=(act,label)=>`<button type="button" class="row-open" ${act} aria-label="${esc(label)}"></button>`;
const xRow=(cls,act,cells,label)=>!act?`<article class="xm-row xm-cols ${cls}">${cells}</article>`
  :hasCtl(cells)?`<div class="xm-row xm-cols ${cls} go" ${act}>${rowOpen(act,label)}${cells}</div>`
  :`<div class="xm-row xm-cols ${cls} go" ${act} tabindex="0" role="button" aria-label="${esc(label)}">${cells}</div>`;
/* head : [libellé, classe, sans libellé dans les cartes (Moment, Quand : la valeur se lit seule)] */
const xList=(cls,head,rows)=>`<div class="cl-list xm-list"><div class="xm-hd xm-cols ${cls}" aria-hidden="true">${head.map(h=>`<span${h[1]?` class="${h[1]}"`:''}${h[2]?' data-nl':''}>${h[0]}</span>`).join('')}</div>${rows}</div>`;
const xLabel=x=>`${x.c?x.c.titre:x.e.titre||'Examen'} · ${dayLabel(parse(x.date))} · ${gName(x.grp)}`;
/* Une rangée d’examen à venir (page, fiche de classe, fiche d’élève, espace élève) */
const examRowUp=(x,cls)=>{const cl=cls==='xm-up';const k=daysBetween(todayISO(),x.date);
  return xRow(cls,examAct(x),`${xDate(x,k<=2?'hot':'')}<div class="xm-t"><b>${xTitle(x)}</b>${xSub(x)?`<small>${xSub(x)}</small>`:''}</div>${cl?xCls(x):''}<span class="xm-m">${esc(momentOf(x))}</span><div class="xm-end">${xWhen(x)}</div>`,xLabel(x));};

function examsPage(){
  if(S.role==='student') return studentExams();
  const g=S.pg.g||'';
  const filter=S.role==='teacher'?x=>x.tch.includes(S.teacher):g?x=>x.grp===g:()=>true;
  const up=allExamItems().filter(filter).filter(x=>!isPast(x)).sort(examSort);
  const sel=S.role==='admin'?`<select id="x-g" aria-label="Classe"><option value="">Toutes les classes</option>${groups().map(x=>`<option value="${esc(x.id)}"${g===x.id?' selected':''}>${esc(x.nom)}</option>`).join('')}</select>`:identitySelect();
  const can=canEditExam(null)&&S.conn==='shared';
  const tb=`<div class="toolbar">${sel}<span class="grow"></span>${can?`<button class="btn primary" type="button" data-act="new-exam">${icon('plus')}Planifier un examen</button>`:''}</div>`;
  const lim=+S.pg.lim||25, list=up.slice(0,lim);
  const body=list.length?xList('xm-up',[['Date'],['Examen'],['Classe'],['Moment','',1],['','r']],list.map(x=>examRowUp(x,'xm-up')).join(''))
      +(up.length>lim?`<div class="row u-mt12"><button class="btn" type="button" data-act="pg-set" data-k="lim" data-v="${lim+25}">Afficher plus (${up.length-lim})</button></div>`:'')
    :`<section class="panel"><p class="help">Aucun examen à venir.</p></section>`;
  return tb+body;
}
/* Élève : ses prochains examens */
function studentExams(){
  const up=allExamItems().filter(x=>x.grp===S.group&&!isPast(x)).sort(examSort).slice(0,6);
  const tb=`<div class="toolbar">${identitySelect()}</div>`;
  const upH=up.length?xList('xm-me',[['Date'],['Examen'],['Moment','',1],['','r']],up.map(x=>examRowUp(x,'xm-me')).join('')):`<section class="panel"><p class="help">Les examens de votre classe apparaîtront ici dès qu’ils seront planifiés.</p></section>`;
  return tb+`<h2 class="xm-h">Prochains examens</h2>${upH}`;
}

/* Onglet Examens d’une fiche d’élève : ses prochains examens */
function studentExamsTab(e){
  const up=allExamItems().filter(x=>x.grp===e.groupe&&!isPast(x)).sort(examSort).slice(0,5);
  const upH=up.length?xList('xm-me',[['Date'],['Examen'],['Moment','',1],['','r']],up.map(x=>examRowUp(x,'xm-me')).join('')):'<section class="panel"><p class="help">Aucun examen prévu.</p></section>';
  return `<h2 class="xm-h">À venir</h2>${upH}`;
}
/* Onglet Examens d’une fiche de classe : les prochains examens */
function classExamsTab(g){
  const up=allExamItems().filter(x=>x.grp===g.id&&!isPast(x)).sort(examSort).slice(0,5);
  const upH=up.length?xList('xm-me',[['Date'],['Examen'],['Moment','',1],['','r']],up.map(x=>examRowUp(x,'xm-me')).join('')):'<section class="panel"><p class="help">Aucun examen prévu.</p></section>';
  return `<h2 class="xm-h">Prochains examens</h2>${upH}`;
}
