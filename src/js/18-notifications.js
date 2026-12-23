/* ---------- Notifications (la cloche) ----------
   Rien de plus n’est enregistré : la liste se déduit de ce que la personne peut déjà lire — ses candidatures,
   les demandes de remplacement, les séances annulées. Ce qui a été vu est noté dans le navigateur.
   Le courriel viendra avec la connexion Firebase (il faut un serveur pour l’envoyer). */
const whoAmI=()=>(S.me&&S.me.name)||'';
const ago=t=>{if(!t)return '';const m=Math.round((Date.now()-new Date(t).getTime())/60000);if(isNaN(m))return '';if(m<1)return 'à l’instant';if(m<60)return `il y a ${m} min`;const h=Math.round(m/60);if(h<24)return `il y a ${h} h`;const d=Math.round(h/24);return d===1?'hier':d<14?`il y a ${d} jours`:shortDate(new Date(t));};
let _nf=null;
function notifs(){
  const D=S.data, who=S.role==='teacher'?S.teacher:S.role==='student'?S.group:'', day=todayISO(), k=S.role+'|'+who+'|'+day+'|'+new Date().getHours();
  /* les données des modules comptent aussi : un changement dans l’une d’elles refait la liste */
  const X=optCols().map(c=>c.cle&&D[c.cle]);
  if(_nf&&_nf.X.length===X.length&&_nf.X.every((v,i)=>v===X[i])&&_nf.c===D.cours&&_nf.a===D.candidatures&&_nf.r===D.remplacements&&_nf.g===D.config&&_nf.st===D.stock&&_nf.cp===D.compta&&_nf.ev===D.evals&&_nf.ce===D.certs&&_nf.bl===D.blancs&&_nf.tt===D.tentatives&&_nf.p===D.presences&&_nf.pt===D.presTerm&&_nf.x===D.examens&&_nf.el===D.eleves&&_nf.q===D.qualifs&&_nf.cd===D.cond&&_nf.sg===D.stages&&_nf.sh===D.stHeures&&_nf.cv===D.convs&&_nf.ss===D.sstEv&&_nf.sx===D.sstExpo&&_nf.ab===D.absProfs&&_nf.en===D.enseignants&&_nf.k===k) return _nf.out;
  const out=[], recent=iso(addDays(new Date(),-7));
  const info=(date,key)=>{const s=findSess(date,key);return s?{s,txt:`${s.c.code?s.c.code+' ':''}${s.c.titre} · ${gName(s.grp)}, ${dayLabel(parse(s.date)).toLowerCase()}`}:null;};
  /* séances annulées à venir : pour l’enseignant qui les donnait, ou pour la classe */
  const cancelled=(match,pre)=>{
    for(const c of D.cours) for(const tag of c.annulees||[]){
      const [date,sid]=String(tag).split('@');if(!sid||date<day) continue;
      const x=info(date,`${c.id}_${sid}_${date}`);if(!x||!x.s.cancelled||x.s.movedX||!match(x.s)) continue;
      const a=(c.annule||{})[tag]||{};
      out.push({id:`a:${pre}:${x.s.key}`,t:a.le||'',tone:'bad',title:W('Séance annulée','Cours annulé'),text:x.txt+'.',go:{k:'sess',key:x.s.key,date}});
    }
  };
  if(S.role==='teacher'&&who){
    if(nfOn('aff')) for(const d of D.candidatures){
      if(d.enseignant!==who||d.date<recent||(d.auto&&d.statut==='retire')) continue;
      const T={approuve:d.par==='admin'?['ok','Séance attribuée','Vous donnez ']:['ok','Candidature approuvée','Vous donnez '],refuse:['bad','Candidature refusée','Pour '],retire:['warn','Séance retirée','Vous ne donnez plus ']}[d.statut], x=T&&info(d.date,d.seance);
      if(x) out.push({id:`c:${d.id}:${d.statut}`,t:d.maj||'',tone:T[0],title:T[1],text:T[2]+x.txt+'.',go:{k:'mes',tab:d.statut==='approuve'?'mine':'open'}});
    }
    if(nfOn('modifT')) out.push(...avNotifs(who));
    if(nfOn('annulT')) cancelled(s=>(s.tch||[]).includes(who),'t:'+who);
  }else if(S.role==='student'&&who){if(nfOn('annulE')) cancelled(s=>s.grp===who,'g:'+who);}
  else if(S.role==='admin'){
    if(nfOn('remp')) for(const d of D.remplacements){
      if(d.date<day) continue;const x=info(d.date,d.seance);
      if(x&&!x.s.cancelled&&(x.s.tch||[]).includes(d.enseignant)) out.push({id:`r:${d.id}`,t:d.maj||'',tone:'warn',title:'Remplacement demandé',text:`${tName(d.enseignant)} · ${x.txt}.${d.motif?' Raison : '+d.motif:''}`,go:{k:'aff',tab:'remp'}});
    }
    if(nfOn('cand')) for(const d of D.candidatures){
      if(d.statut!=='attente'||d.date<day) continue;const x=info(d.date,d.seance);
      if(x&&!x.s.cancelled&&byId(D.enseignants,d.enseignant)) out.push({id:`c:${d.id}:attente`,t:d.maj||'',tone:'info',title:'Nouvelle candidature',text:`${tName(d.enseignant)} · ${x.txt}.`,go:{k:'aff',tab:'cand'}});
    }
  }
  /* présences en retard (cette semaine), séances à combler (14 jours), examens sans résultats : un élément par sorte, avec le nombre */
  if(S.role==='admin'||(S.role==='teacher'&&who)){
    const late=nfOn(S.role==='admin'?'retard':'retardT')&&(S.role==='admin'||permOn('pres'))?lateSess():[];
    if(late.length) out.push({id:`late:${who}:${late.length}:${day}`,t:day+'T07:00',tone:'warn',title:'Présences en retard',text:`${pl(late.length,W('séance passée','cours passé'),W('séances passées','cours passés'))} cette semaine sans les présences.`,go:late.length===1?{k:'sess',key:late[0].key,date:late[0].date}:{k:'nav',page:S.role==='admin'?'classes':'calendar'}});
  }
  if(S.role==='admin'&&nfOn('combler')){
    const n=upcomingSessions(14).filter(s=>staffing(s).open>0).length;
    if(n) out.push({id:`comb:${n}:${day}`,t:day+'T07:00',tone:'warn',title:W('Séances à combler','Cours à combler'),text:`${pl(n,W('séance cherche','cours cherche'),W('séances cherchent','cours cherchent'))} encore un enseignant d’ici 14 jours.`,go:{k:'aff',tab:'open',hz:14}});
  }
  out.push(...optListe('notifs',D,day,who));
  /* l’importance d’abord (urgent, à surveiller, puis le reste), puis la date */
  const rank=x=>x.tone==='bad'?0:x.tone==='warn'?1:2;
  out.sort((a,b)=>rank(a)-rank(b)||(b.t||'').localeCompare(a.t||''));
  _nf={c:D.cours,a:D.candidatures,r:D.remplacements,g:D.config,st:D.stock,cp:D.compta,ev:D.evals,ce:D.certs,bl:D.blancs,tt:D.tentatives,p:D.presences,pt:D.presTerm,x:D.examens,el:D.eleves,q:D.qualifs,cd:D.cond,sg:D.stages,sh:D.stHeures,cv:D.convs,ss:D.sstEv,sx:D.sstExpo,ab:D.absProfs,en:D.enseignants,X,k,out};
  return out;
}
const nfNew=()=>{const seen=new Set(S.nfSeen||[]);return notifs().filter(n=>!seen.has(n.id));};
function bellHTML(){
  if(S.conn!=='shared'||!allLoaded()) return '';
  const n=nfNew().length;
  return `<button type="button" class="bell" id="nf-bell" data-act="nf-open" aria-label="${n?pl(n,'nouvelle notification','nouvelles notifications'):'Notifications'}" title="Notifications">${icon('bell')}${n?`<i class="bell-n" id="nf-n">${n>9?'9+':n}</i>`:''}</button>`;
}
function notifDrawer(){
  const d=S.dr, list=notifs(), fresh=new Set(d.fresh||[]), n=list.filter(x=>fresh.has(x.id)).length;
  const empty=S.role==='admin'?'Les demandes de remplacement, les nouvelles candidatures, les présences en retard et les séances à combler apparaîtront ici.':S.role==='teacher'?'Vos candidatures approuvées ou refusées, vos séances annulées ou modifiées, vos présences en retard et les résultats à entrer apparaîtront ici.':'Les séances annulées de votre classe apparaîtront ici.';
  const rows=list.map((x,i)=>`<li><button type="button" class="nf-row${fresh.has(x.id)?' new':''}" data-act="nf-go" data-i="${i}"><span class="nf-h"><span class="chip ${x.tone}">${esc(x.title)}</span><small>${esc(ago(x.t))}</small></span><span class="nf-tx">${esc(x.text)}</span></button></li>`).join('');
  return dTop('Notifications',!list.length?'Rien pour l’instant':n?pl(n,'nouvelle','nouvelles'):'Tout est vu','')
    +`<div class="dr-body">${list.length?`<ul class="nf-list">${rows}</ul>`:`<p class="help">${empty}</p>`}</div>`;
}

