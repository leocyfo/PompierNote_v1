/* ---------- Impression (et PDF) ----------
   La page prépare une feuille, puis ouvre la fenêtre d’impression du navigateur, qui sait aussi enregistrer en PDF.
   Si cette fenêtre ne peut pas s’ouvrir (page intégrée dans une autre), la feuille est remise en fichier à ouvrir et à imprimer.
   Les feuilles : l’horaire de la semaine (toutes les classes sur une page, ou une page par classe ou par enseignant) et la
   feuille de présences d’une classe. Rien n’y dépend de la couleur ni d’un fond, que le navigateur retire souvent :
   un examen est encadré et porte son type en capitales, la corvée de ménage est écrite dans un cadre. */
/* La couleur du module, comme --bar à l’écran ; écrite ici parce que la feuille remise en fichier n’a pas les styles du site */
const PR_TONS={k0:'#7AA9E3',k1:'#E5A84B',k2:'#A982DB',k3:'#DA7BA8',k4:'#C2B04A',k5:'#4DB3A5',k6:'#56B486',k7:'#9AA8BD'};
const prCSS=land=>`@page{size:letter ${land?'landscape':'portrait'};margin:12mm}
.pr-doc{font-family:Barlow,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#111;font-size:10.5pt;line-height:1.3;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pr-page{break-after:page;page-break-after:always}
.pr-page:last-child{break-after:auto;page-break-after:auto}
.pr-head{display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:2px solid #111;padding-bottom:5px;margin-bottom:8px}
.pr-head h1{margin:0;font-size:17pt;line-height:1.15}
.pr-head p{margin:2px 0 0;font-size:11pt;color:#222}
.pr-org{text-align:right;font-size:9.5pt;color:#222;max-width:45%}
.pr-court .pr-ad{display:none}
.pr-ad span{white-space:nowrap}
.pr-ad{margin:-4px 0 8px;font-size:9pt;color:#333}
.pr-pied{margin:0 0 8px;font-size:9pt;font-style:italic;color:#333}
.pr-logo{height:13mm;width:auto;flex:none}
.pr-head>div:first-of-type{flex:1 1 auto;min-width:45mm}
.pr-t{width:100%;border-collapse:collapse;table-layout:fixed}
.pr-t thead{display:table-header-group}
.pr-t tr{break-inside:avoid;page-break-inside:avoid}
.pr-t th,.pr-t td{border:1px solid #666;padding:5px 6px;vertical-align:top;text-align:left;overflow-wrap:break-word}
.pr-t thead th{background:#e8e8e8;font-size:10pt;border-bottom:2px solid #111}
.pr-t th small{display:block;font-weight:400;font-size:9pt}
.pr-wk .pr-m{width:21mm;background:#f3f3f3;font-size:10pt;vertical-align:middle}
.pr-wk tbody .pr-m{height:60mm}
.pr-s{margin-bottom:6px;padding-left:6px;border-left:4px solid #999;break-inside:avoid;page-break-inside:avoid}
.pr-s:last-child{margin-bottom:0}
.pr-s b{display:block;font-size:12pt;line-height:1.2}
.pr-s span{display:block;font-size:10.5pt;color:#222}
.pr-s i{display:block;font-size:10.5pt;font-weight:700}
${Object.entries(PR_TONS).map(([k,c])=>`.pr-s.${k}{border-left-color:${c}}`).join('')}
.pr-s.ex{border:2px solid #9F2D35;border-left-width:6px;padding:3px 5px}
.pr-s.ex .pr-k{font-weight:700;text-transform:uppercase;letter-spacing:.03em;color:#9F2D35}
.pr-s.off b,.pr-s.off span{text-decoration:line-through;color:#555}
.pr-t .pr-ch{display:block;width:fit-content;margin:3px 0 0;padding:0 5px;border:1.5px solid #111;font-size:9pt;font-weight:700;color:#111}
.pr-t .pr-ch.maybe{border-style:dashed;font-weight:400}
.pr-off{background:#f0f0f0;text-align:center!important;vertical-align:middle!important;font-weight:700;color:#222}
.pr-none{color:#666}
.pr-all .pr-m{width:20mm;font-size:12pt}
.pr-all tbody .pr-m{height:23mm}
.pr-all td{padding:3px 4px}
.pr-all .pr-s{margin-bottom:3px;padding-left:4px;line-height:1.2}
.pr-all .pr-s.ex{padding:1px 3px}
.pr-all .pr-s b{font-size:9.5pt;line-height:1.15}
.pr-all .pr-s span,.pr-all .pr-s i{font-size:9pt}
.pr-all .pr-s span{display:inline}
.pr-all .pr-s span+span::before{content:' · ';font-weight:400}
.pr-all .pr-ch{margin:0 0 3px}
.pr-att th,.pr-att td{padding:2px 5px;font-size:10.5pt}
.pr-att .n{width:9mm;text-align:center}
.pr-att .nm{width:50mm}
.pr-att .c{text-align:center}
.pr-att.peu .c{width:38mm}
.pr-att thead th{vertical-align:bottom;font-size:10.5pt}
.pr-att thead th.c{font-weight:400;font-size:9pt;line-height:1.2}
.pr-att thead th.c b{display:block;font-size:10.5pt}
.pr-att thead th.c .pr-x{display:block;width:fit-content;margin:2px auto;padding:0 5px;border:1.5px solid #9F2D35;color:#9F2D35;font-weight:700;text-transform:uppercase}
.pr-att tbody td{height:var(--h,8mm);vertical-align:middle}
.pr-att td.c{font-weight:700}
.pr-att .pr-sg{break-before:avoid;page-break-before:avoid}
.pr-att .pr-sg th,.pr-att .pr-sg td{height:12mm;border-top:2px solid #111;vertical-align:middle}
.pr-res td,.pr-res th{font-size:10.5pt;padding:6px 8px}
.pr-sum{margin:10px 0 0;font-size:10.5pt}
.pr-foot{display:flex;justify-content:space-between;gap:20px;margin-top:7px;font-size:10pt;color:#222}
.pr-sign{width:70mm;margin:12mm 0 0 auto;padding-top:3px;border-top:1px solid #111;font-size:9.5pt;color:#222;text-align:center;break-inside:avoid;page-break-inside:avoid}
`;
const prSlug=v=>String(v||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').toLowerCase()||'feuille';
/* Ligne de signature au bas de chaque page (Paramètres > Impression) */
const prFoot=()=>{const x=String(cfg().impSign||'').trim();return x?`<p class="pr-sign">${esc(x)}</p>`:'';};
/* Le logo de l’Académie (site/logo.svg) : adresse complète, pour qu’il paraisse aussi dans la feuille remise en fichier */
const prLogo=()=>cfg().impLogo===false?'':`<img class="pr-logo" src="${esc(new URL('site/logo.svg',location.href).href)}" alt="" width="893" height="335">`;
/* En-tête : logo, titre, école ; les coordonnées tiennent sur leur propre ligne, pleine largeur, pour laisser la page à la feuille */
function prHead(title,sub){const c=cfg(), co=c.impCoord!==false, ad=[c.adresse?esc(c.adresse):''].concat([c.tel,c.courriel,String(c.web||'').replace(/^https?:\/\//,'')].map(x=>x?`<span>${esc(x)}</span>`:'')).filter(Boolean);
  return `<header class="pr-head">${prLogo()}<div><h1>${esc(title)}</h1><p>${sub}</p></div><div class="pr-org"><b>${esc(c.nom||'')}</b>${c.annee?' · '+esc(c.annee):''}${c.programme?'<br>'+esc(c.programme):''}${co&&c.resp?'<br>'+esc(c.resp):''}${c.impDate===true?'<br>Imprimé le '+esc(longDate(new Date())):''}</div></header>${co&&ad.length?`<p class="pr-ad">${ad.join(' · ')}</p>`:''}${c.pied?`<p class="pr-pied">${esc(c.pied)}</p>`:''}`;}
const prWeekLbl=mon=>{const a=mon, b=addDays(mon,4);return a.getMonth()===b.getMonth()?`${dn(a)} au ${dn(b)} ${fMonth.format(b)} ${b.getFullYear()}`:`${dn(a)} ${fMonth.format(a)} au ${dn(b)} ${fMonth.format(b)} ${b.getFullYear()}`;};
/* Tout ce qui est à l’horaire d’une semaine (du lundi au vendredi) */
function weekItemsOf(mon){
  let out=[];for(let i=0;i<5;i++) out=out.concat(sessionsOn(iso(addDays(mon,i))));
  const a=iso(mon), b=iso(addDays(mon,4));
  return out.concat(S.data.examens.filter(e=>!e.seance&&e.date>=a&&e.date<=b).map(examItem));
}
/* « Toute la journée » s’écrit sur la feuille : contrairement à l’écran, on ne peut pas ouvrir la séance pour le savoir.
   all : la page de toutes les classes, sans lignes avant-midi et après-midi ; chaque séance y dit son moment. */
function prSess(s,who,all){
  const where=who==='g'?(s.tch||[]).filter(id=>id&&byId(S.data.enseignants,id)).map(id=>shortName(tName(id))).join(', '):gName(s.grp);
  const exam=s.kind==='exam', tn=exam?'kx':sessTone(s), ex=tn==='kx', kind=exam?'Examen':cardKind(tagsOf(s)).kind, mo=momentOf(s);
  const ti=s.c?(s.c.code?s.c.code+' ':'')+s.c.titre:(s.e.titre||'Examen'), lbl=exam?(s.c?s.e.titre:''):sessLabel(s);
  const top=[all||mo==='Toute la journée'?`<span>${mo}</span>`:'',kind&&kind!==ti?`<span class="pr-k">${esc(kind)}</span>`:''], sub=[lbl,where,s.salle?'Local '+s.salle:'',exam?'':ressNames(ressOf(s))].filter(Boolean);
  return `<div class="pr-s ${ex?'ex':tn}${s.cancelled?' off':''}">${s.cancelled?`<i>${W('Séance annulée','Cours annulé')}</i>`:''}<b>${esc(ti)}</b><div>${top.join('')}</div><div>${sub.map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>`;
}
const prChore=k=>k?`<small class="pr-ch${k==='maybe'?' maybe':''}">Corvée de ménage${k==='maybe'?' à confirmer':''}</small>`:'';
const prDay=d=>`${esc(WD[d.getDay()])} ${dn(d)} ${esc(fMonthS.format(d))}`;
/* Toutes les classes sur une page : une classe par ligne, comme au calendrier. S’il y en a trop, la suite passe à la page
   suivante entre deux classes, sous les mêmes jours. */
function prAllPage(items,mon,wk){
  const days=[0,1,2,3,4].map(i=>addDays(mon,i));
  const rows=groups().map(g=>`<tr><th class="pr-m">${esc(g.nom)}</th>${days.map(d=>{const ds=iso(d), o=offDay(ds);if(o) return `<td class="pr-off">${esc(o)}</td>`;
    const l=items.filter(s=>s.grp===g.id&&s.date===ds).sort((a,b)=>a.start-b.start);
    return `<td>${prChore(choreDay(g.id,ds))}${l.map(s=>prSess(s,'g',true)).join('')||'<span class="pr-none">—</span>'}</td>`;}).join('')}</tr>`).join('');
  return rows?`<section class="pr-page" data-fit="1">${prHead('Horaire · Toutes les classes',wk)}<table class="pr-t pr-wk pr-all"><thead><tr><th class="pr-m">Classe</th>${days.map(d=>`<th>${prDay(d)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>${prFoot()}</section>`:'';
}
/* Une page : les cinq jours en colonnes, l’avant-midi et l’après-midi en lignes ; une journée complète occupe les deux */
function prWeekPage(title,sub,items,mon,who,gid){
  const days=[0,1,2,3,4].map(i=>{const d=addDays(mon,i), ds=iso(d), list=items.filter(s=>s.date===ds).sort((a,b)=>a.start-b.start), part=k=>list.filter(s=>moment(s.start,s.end)===k);
    return {d,off:offDay(ds),full:part('Toute la journée'),am:part('Avant-midi'),pm:part('Après-midi'),chore:gid?choreDay(gid,ds):''};});
  const lines=a=>a.map(s=>prSess(s,who)).join('')||'<span class="pr-none">—</span>';
  const span=x=>x.off||(x.full.length&&!x.am.length&&!x.pm.length);
  const head=days.map(x=>`<th>${prDay(x.d)}${prChore(x.chore)}</th>`).join('');
  const am=days.map(x=>x.off?`<td rowspan="2" class="pr-off">${esc(x.off)}</td>`:span(x)?`<td rowspan="2">${lines(x.full)}</td>`:`<td>${lines(x.full.concat(x.am))}</td>`).join('');
  const pm=days.map(x=>span(x)?'':`<td>${lines(x.full.concat(x.pm))}</td>`).join('');
  return `<section class="pr-page" data-fit="1">${prHead(title,sub)}<table class="pr-t pr-wk"><thead><tr><th class="pr-m"></th>${head}</tr></thead><tbody><tr><th class="pr-m">Avant-midi</th>${am}</tr><tr><th class="pr-m">Après-midi</th>${pm}</tr></tbody></table>${prFoot()}</section>`;
}
/* Pour qui on imprime : la classe ou l’enseignant choisi, sinon toutes les classes ; un enseignant ou un élève imprime le sien */
function printTargets(d){
  if(S.role==='student') return S.group?[{k:'g',id:S.group}]:[];
  if(S.role==='teacher') return S.teacher?[{k:'t',id:S.teacher}]:[];
  if(d.t) return [{k:'t',id:d.t}];
  return (d.g?[d.g]:groups().map(g=>g.id)).map(id=>({k:'g',id}));
}
const prMain=gid=>principalOf(gid)?'<br>Enseignant principal : '+esc(tName(principalOf(gid))):'';
function weekSheet(d){
  const mon=parse(d.week), items=weekItemsOf(mon), wk='Semaine du '+esc(prWeekLbl(mon));
  if(d.doc==='ensemble'&&S.role==='admin') return prAllPage(items,mon,wk);
  return printTargets(d).map(t=>t.k==='g'
    ?prWeekPage('Horaire · '+gName(t.id),wk+prMain(t.id),items.filter(s=>s.grp===t.id),mon,'g',t.id)
    :prWeekPage('Horaire · '+tName(t.id),wk,items.filter(s=>(s.tch||[]).includes(t.id)),mon,'t','')).join('');
}
/* Feuille de présences : une page par classe, les élèves en lignes, les séances de la semaine en colonnes, avec
   leur module et leur enseignant, et une case de signature sous chacune (ce n’est pas toujours le même enseignant).
   Les présences déjà prises y sont inscrites ; le reste est à cocher à la main. */
function attSheet(d){
  const mon=parse(d.week), tid=S.role==='teacher'?S.teacher:(d.t||''), wk='Semaine du '+esc(prWeekLbl(mon));
  const items=weekItemsOf(mon).filter(s=>s.kind==='cours'&&!s.cancelled&&!isActivity(s.c)&&(!tid||(s.tch||[]).includes(tid)));
  const gs=tid?groups().map(g=>g.id).filter(id=>items.some(s=>s.grp===id)):(d.g?[d.g]:groups().map(g=>g.id));
  return gs.map(gid=>{
    const ss=items.filter(s=>s.grp===gid).sort((a,b)=>a.date.localeCompare(b.date)||a.start-b.start), els=studentsOf(gid);
    if(!ss.length||!els.length) return '';
    const th=ss.map(s=>{const dd=parse(s.date), who=(s.tch||[]).filter(t=>t&&byId(S.data.enseignants,t)).map(t=>shortName(tName(t))).join(', '), k=sessTone(s)==='kx'?cardKind(tagsOf(s)).kind:'';
      return `<th class="c"><b>${esc(WD[dd.getDay()].slice(0,3))} ${dn(dd)} ${esc(fMonthS.format(dd))}</b>${esc(momentShort(s))}${k?`<span class="pr-x">${esc(k)}</span>`:'<br>'}${esc((s.c.code?s.c.code+' ':'')+s.c.titre)}${sessLabel(s)?'<br>'+esc(sessLabel(s)):''}${who?'<br>'+esc(who):''}</th>`;}).join('');
    const rows=els.map(e=>`<tr><td class="n">${e.numero!=null&&e.numero!==''?esc(e.numero):''}</td><td class="nm">${esc(e.nom)}</td>${ss.map(s=>{const p=presDoc(s.key), v=p&&p.statuts&&p.statuts[e.id];return `<td class="c">${v&&LBL[v]?v:''}</td>`;}).join('')}<td></td></tr>`).join('');
    return `<section class="pr-page" data-fit="lignes">${prHead('Feuille de présences · '+gName(gid),wk+(tid?'<br>Enseignant : '+esc(tName(tid)):prMain(gid)))}<table class="pr-t pr-att${ss.length<4?' peu':''}"><thead><tr><th class="n">N°</th><th class="nm">Élève</th>${th}<th>Remarques</th></tr></thead><tbody>${rows}<tr class="pr-sg"><th colspan="2">Signature de l’enseignant</th>${ss.map(()=>'<td class="c"></td>').join('')}<td></td></tr></tbody></table>
      <div class="pr-foot"><span>P : présent · A : absent · R : retard · M : absence motivée</span></div>${prFoot()}</section>`;
  }).join('');
}
/* Chaque feuille doit tenir sur sa page Letter en largeur (192 mm sans les marges) : on la mesure hors de l’écran, puis on
   baisse les lignes à remplir (10 mm, jamais sous 6,5 mm), on retire les coordonnées de l’école, et enfin on réduit jusqu’à 85 %.
   Plus longue encore, elle continue sur une autre page, entre deux lignes et sous le même en-tête de tableau. */
function prFit(root){
  const L=[...root.querySelectorAll('[data-fit]')];if(!L.length) return;
  root.style.cssText='display:block;position:absolute;left:-9999px;top:0;visibility:hidden;width:255mm';
  const max=190*96/25.4, Z=[.95,.9,.85];
  for(const el of L){
    const pas=el.dataset.fit==='lignes'?[[10],[9],[8],[7],[8,1],[7,1],[6.5,1]].concat(Z.map(z=>[6.5,1,z])):[[0],[0,1]].concat(Z.map(z=>[0,1,z]));
    const met=([h,court,z])=>{if(h)el.style.setProperty('--h',h+'mm');el.classList.toggle('pr-court',!!court);el.style.zoom=z||'';};
    if(!pas.some(x=>{met(x);return el.getBoundingClientRect().height<=max;})) met(pas.find(x=>x[1]));
  }
  root.style.cssText='';
}
async function printDoc(title,body,land,file){
  const root=$('#print-root'), css=prCSS(land), t0=document.title;
  let shown=false, done=false;
  const clean=()=>{if(done)return;done=true;window.removeEventListener('afterprint',clean);document.title=t0;document.body.classList.remove('printing');root.innerHTML='';};
  const on=()=>{shown=true;};
  root.innerHTML=`<style>${css}</style><div class="pr-doc">${body}</div>`;
  document.body.classList.add('printing');document.title=title;
  /* le logo d’abord (sinon il manque à la première impression) ; cette attente laisse aussi la page se traduire en anglais */
  await Promise.race([Promise.all([...root.querySelectorAll('img')].map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,1500))]);
  await new Promise(r=>setTimeout(r,0));
  if(land) prFit(root);
  const feuille=root.querySelector('.pr-doc').innerHTML;
  window.addEventListener('beforeprint',on);window.addEventListener('afterprint',clean);
  try{window.print();}catch(e){}
  await new Promise(r=>setTimeout(r,350));
  window.removeEventListener('beforeprint',on);
  if(shown){setTimeout(clean,120000);return true;}
  clean();
  /* la fenêtre d’impression ne s’est pas ouverte : la feuille part en fichier */
  const ok=await saveFile(file+'.html',`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${css}body{margin:0}</style></head><body><div class="pr-doc">${feuille}</div></body></html>`);
  if(ok) toast('Ouvrez ce fichier, puis imprimez-le (Ctrl+P).');
  return ok;
}
/* Fenêtre « Imprimer » : la semaine, pour qui, et la feuille voulue */
function openPrint(preset){
  const f=S.role==='admin'?S.filtre:'';
  openDrawer(Object.assign({kind:'print',week:iso(S.week),g:f.startsWith('g:')?f.slice(2):'',t:f.startsWith('e:')?f.slice(2):''},preset||{}));
}
function printDrawer(){
  const d=S.dr, mon=parse(d.week), cur=d.t?'e:'+d.t:d.g?'g:'+d.g:'';
  const who=S.role!=='admin'?'':`<label class="field"><span>Pour</span><select id="pr-who" data-pr="who"><option value="">Toutes les classes</option>${groups().map(g=>`<option value="g:${esc(g.id)}"${cur==='g:'+g.id?' selected':''}>${esc(g.nom)}</option>`).join('')}<optgroup label="Enseignants">${teachers().map(t=>`<option value="e:${esc(t.id)}"${cur==='e:'+t.id?' selected':''}>${esc(t.nom)}</option>`).join('')}</optgroup></select></label>`;
  const sub=S.role==='student'?esc(gName(S.group)):S.role==='teacher'?esc(tName(S.teacher)):d.t?esc(tName(d.t)):d.g?esc(gName(d.g)):'Toutes les classes';
  /* un bouton par feuille ; la première est celle qu’on veut le plus souvent, selon le choix « Pour » */
  const all=S.role==='admin'&&!d.g&&!d.t, un=S.role==='teacher'||!!d.t, btn=(id,doc,t,h,pri)=>`<button class="btn pr-b${pri?' primary':''}" type="button" id="${id}" data-act="pr-go" data-doc="${doc}">${icon('print')}<span><b>${t}</b><small>${h}</small></span></button>`;
  const nav=(n,l,ic)=>`<button type="button" class="icon-btn" id="pr-w${n<0?'p':'n'}" data-prw="${n}" aria-label="${l}" title="${l}">${icon(ic)}</button>`;
  return dTop('Imprimer','Semaine du '+esc(prWeekLbl(mon)),sub)+`<div class="dr-body"><div class="stackf">
    <div class="pr-wrow"><label class="field"><span>Semaine du</span><input type="date" id="pr-week" data-pr="week" data-f="week" value="${esc(d.week)}"></label>${nav(-7,'Semaine précédente','left')}${nav(7,'Semaine suivante','right')}</div>${who}
    <div class="pr-btns" role="group" aria-label="Feuille à imprimer">${all?btn('pr-ensemble','ensemble','Horaire de toutes les classes','Une seule page, une classe par ligne',true):''}${btn('pr-horaire','horaire',all?'Horaire, une page par classe':'Horaire de la semaine',all?'À afficher dans chaque classe':'Une page',!all)}${S.role==='student'?'':btn('pr-feuille','feuille','Feuille de présences',all||un?'Une page par classe, à remplir et à signer':'Une page, à remplir et à signer')}</div>
    <p class="help">Format Letter, en largeur. La fenêtre d’impression permet aussi d’enregistrer en PDF.</p></div></div>`;
}
/* La feuille demandée est notée avant que « pr-go » (26-evenements) ne prépare l’impression ; les flèches changent la semaine */
document.addEventListener('click',e=>{
  const d=S.dr, b=d&&d.kind==='print'&&e.target.closest&&e.target.closest('[data-act="pr-go"],[data-prw]');if(!b) return;
  if(b.dataset.prw){d.week=iso(addDays(parse(d.week),+b.dataset.prw));renderDrawer();}
  else d.doc=b.dataset.doc;
},true);
