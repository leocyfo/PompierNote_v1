/* ---------- Pages : calendrier scolaire ---------- */
function keyDates(){
  const c=cfg(), out=[];
  if(c.debut) out.push({date:c.debut,label:'Premier jour de classe',chip:['ok','Rentrée']});
  for(const e of c.etapes||[]){if(e.du)out.push({date:e.du,label:'Début : '+(e.nom||'Étape'),chip:['info','Étape']});if(e.au)out.push({date:e.au,label:'Fin : '+(e.nom||'Étape'),chip:['info','Étape']});}
  for(const k of c.conges||[]) if(k.du) out.push({date:k.du,end:k.au&&k.au!==k.du?k.au:'',label:k.nom||'Congé',chip:['warn','Congé']});
  if(c.fin) out.push({date:c.fin,label:'Dernier jour de classe',chip:['ok','Fin']});
  return out.sort((a,b)=>a.date.localeCompare(b.date));
}
function yearPage(){
  const c=cfg(), t=todayISO(), st=S.pg, all=!!st.all, adm=isAdmin();
  let head='';
  if(c.debut&&c.fin){
    const tot=Math.max(1,daysBetween(c.debut,c.fin)), el=Math.min(tot,Math.max(0,daysBetween(c.debut,t))), p=Math.round(el/tot*100);
    const cur=(c.etapes||[]).find(e=>e.du<=t&&t<=e.au), nx=(c.conges||[]).filter(k=>k.du>=t).sort((a,b)=>a.du.localeCompare(b.du))[0];
    head=`<div class="kpis"><div class="kpi"><span>Année scolaire</span><b>${esc(c.annee||c.debut.slice(0,4))}</b><small>Du ${esc(longDate(parse(c.debut)))} au ${esc(longDate(parse(c.fin)))}</small></div><div class="kpi"><span>Étape en cours</span><b>${esc(cur?cur.nom:'—')}</b><small>${cur?'Jusqu’au '+esc(longDate(parse(cur.au))):'Aucune étape en cours'}</small></div><div class="kpi"><span>Année écoulée</span><b>${p} %</b><div class="meter u-m8-0-0"><i style="width:${p}%"></i></div></div><div class="kpi"><span>Prochain congé</span><b class="u-fs125">${esc(nx?nx.nom:'—')}</b><small>${nx?esc(longDate(parse(nx.du)))+' · dans '+pl(daysBetween(t,nx.du),'jour','jours'):''}</small></div></div>`;
  }else if(adm) head='<div class="notice warn"><p>Indiquez le premier et le dernier jour de classe dans Paramètres pour afficher l’avancement de l’année.</p></div>';
  const items=keyDates().filter(x=>all||(x.end||x.date)>=t);
  const tl=items.length?`<ul class="tl">${items.map(x=>{const d=parse(x.date), past=(x.end||x.date)<t;
    return `<li class="${past?'past':''}">${xDate({date:x.date},'')}<span class="t">${x.exam?`<button class="link" type="button" data-act="exam" data-id="${esc(x.exam)}">${esc(x.label)}</button>`:`<b>${esc(x.label)}</b>`}<span>${esc(WD[d.getDay()]+' '+dn(d)+' '+fMonth.format(d))}${x.end?' au '+esc(shortDate(parse(x.end))):''}${x.sub?' · '+esc(x.sub):''}</span></span><span class="chip ${x.chip[0]}">${x.chip[1]}</span></li>`;}).join('')}</ul>`:'<p class="help">Aucune date à venir.</p>';
  const et=(c.etapes||[]).map((e,i)=>({e,i})).sort((a,b)=>String(a.e.du).localeCompare(String(b.e.du)));
  const cg=(c.conges||[]).map((k,i)=>({k,i})).sort((a,b)=>String(a.k.du).localeCompare(String(b.k.du)));
  const rng=(a,b)=>b&&b!==a?`${shortDate(parse(a))} au ${shortDate(parse(b))}`:shortDate(parse(a));
  return head+`<div class="two"><section class="panel"><div class="t-head u-mb6"><h2 class="u-m0">Dates importantes</h2><button class="btn sm ghost" type="button" data-act="pg-set" data-k="all" data-v="${all?'':'1'}">${all?'Masquer les dates passées':'Voir toute l’année'}</button></div>${tl}</section>
    <div class="stackp">${(()=>{const mine=x=>S.role==='teacher'?x.tch.includes(S.teacher):S.role==='student'?x.grp===S.group:true, up=allExamItems().filter(x=>x.date>=t&&mine(x)).sort((a,b)=>a.date.localeCompare(b.date)||a.start-b.start), ex=up, d0=ex[0]&&parse(ex[0].date);
      return `<section class="panel" id="yr-exams"><h2>Examens</h2><p class="help u-mb8">${ex.length?`<b>${ex.length}</b> ${ex.length>1?'examens à venir':'examen à venir'}. Prochain : ${esc(dayLabel(d0).toLowerCase())}.`:'Aucun examen à venir.'}</p><div class="row"><button class="btn sm" type="button" data-act="nav" data-page="examens">Voir les examens</button></div></section>`;})()}<section class="panel"><h2>Étapes</h2>${et.length?`<ul class="plist">${et.map(({e,i})=>`<li><span><b>${esc(e.nom||'Étape')}</b> <span class="muted">${esc(rng(e.du,e.au))}</span></span>${adm?`<button type="button" class="x" data-act="p-del-etape" data-i="${i}" aria-label="${esc('Retirer '+(e.nom||'cette étape'))}"${dis()}>×</button>`:''}</li>`).join('')}</ul>`:'<p class="help">Aucune étape inscrite.</p>'}
      ${adm?`<form class="inline-add u-mt10" data-form="p-add-etape"><label class="field"><span>Nom</span><input id="p-enom" maxlength="40" placeholder="Étape 1" autocomplete="off"></label><label class="field u-f0-150"><span>Du</span><input type="date" id="p-edu"></label><label class="field u-f0-150"><span>Au</span><input type="date" id="p-eau"></label><button class="btn" type="submit"${dis()}>Ajouter</button></form>`:''}</section>
    <section class="panel"><h2>Congés et journées pédagogiques</h2><p class="help u-mb8">Aucun cours n’est affiché ces jours-là.</p>${cg.length?`<ul class="plist">${cg.map(({k,i})=>`<li><span><b>${esc(k.nom||'Congé')}</b> <span class="muted">${esc(rng(k.du,k.au))}</span></span>${adm?`<button type="button" class="x" data-act="p-del-conge" data-i="${i}" aria-label="${esc('Retirer '+(k.nom||'ce congé'))}"${dis()}>×</button>`:''}</li>`).join('')}</ul>`:'<p class="help">Aucun congé inscrit.</p>'}
      ${adm?`<form class="inline-add u-mt10" data-form="p-add-conge"><label class="field"><span>Nom</span><input id="p-cnom" maxlength="60" placeholder="Journée pédagogique" autocomplete="off"></label><label class="field u-f0-150"><span>Du</span><input type="date" id="p-cdu"></label><label class="field u-f0-150"><span>Au</span><input type="date" id="p-cau"></label><button class="btn" type="submit"${dis()}>Ajouter</button></form>`:''}</section></div></div>`;
}

/* ---------- Pages : paramètres ----------
   Douze sections, en trois groupes (dans le menu de gauche ; 4e élément de PS_TABS : le groupe qui commence là). Chaque réglage est gardé dans config/ecole et agit vraiment sur le site ;
   un champ absent garde le fonctionnement par défaut.
   École : nom, nomCourt, resp, programme, web, adresse, tel, courriel   Annonces : annonces [] (voir 21-annonces.js)
   Année : annee, debut, fin   Horaire : moments { am, pm }, requisDef, horizon, vueCal, menage
   Présences : presOk, presWarn, motivePresent, retardPresent
   Élèves : grades [{ nom, c }]   Personnel : fonctions []   Droits : perms { cand, auto, remp, pres, notes }
   Menu : couleur, couleurPerso, vueDefaut, ouverture, menuMasque [], menuNoms {}   Notifications : notifs { … }
   Impression : impLogo, impCoord, impDate, pied, impSign
   Lieux (section École) : lieux [{ role, adresse }], et adresse (le texte des lieux, pour les feuilles imprimées)
   Élèves, deuxième formulaire : admission { ouverte, du, au, texte, frais, documents } (22-admissions.js) */
const PS_TABS=[['ecole','École','gear','Établissement'],['annee','Année scolaire','year'],['horaire','Horaire','cal'],['listes','Listes','clip'],['resultats','Présences','exam','Personnes'],['eleves','Élèves','users'],['personnel','Personnel','user'],['acces','Droits et accès','key'],['menu','Menu et affichage','layers','Site'],['notifs','Notifications','bell'],['impression','Impression','print'],['donnees','Données','down']];
const COULEURS=[['','Rouge pompier','#C62F2A','#AD2722'],['orange','Orange','#C2410C','#9A3412'],['vert','Vert','#15803D','#166534'],['bleu','Bleu','#1D4ED8','#1E40AF'],['bordeaux','Bordeaux','#9F1239','#881337'],['ardoise','Ardoise','#334155','#1E293B']];
/* Entrées du menu que l’administration peut masquer ou renommer (le calendrier, les paramètres et les nouveautés restent toujours) */
const MENU_OPT=[['affectations','Affectations'],['classes','Classes'],['eleves','Élèves et personnel'],['modules','Modules et examens'],['comptes','Comptes'],['historique','Historique']];
const NF_OPT=[['cand','Administration','Les nouvelles candidatures des enseignants'],['remp','Administration','Les demandes de remplacement'],['retard','Administration','Les présences en retard de la semaine'],['combler','Administration','Les séances à combler des 14 prochains jours'],['compta','Administration','La compta : élèves en retard de paiement, paie à approuver'],['aff','Enseignants','Leurs candidatures approuvées ou refusées, les séances qu’on leur attribue ou retire'],['annulT','Enseignants','Leurs séances annulées'],['retardT','Enseignants','Leurs présences en retard'],['notesT','Enseignants','Leurs examens passés sans tous les résultats'],['annulE','Élèves','Les séances annulées de leur classe'],['qualifs','Administration','Les qualifications des instructeurs expirées ou qui expirent bientôt'],['suivi','Administration','Les élèves à suivre (présence, examens, grilles, préalables)'],['qualifsT','Enseignants','Leurs qualifications expirées ou qui expirent bientôt'],['suiviT','Enseignants','Les élèves à suivre de leur classe (enseignant principal)'],['modifT','Enseignants','Leurs séances déplacées, ou dont le local ou l’enseignant change'],['modifE','Élèves','Les séances de leur classe déplacées, ou dont le local ou l’enseignant change']];
/* Ce que les enseignants peuvent faire (tout est permis par défaut, sauf l’approbation automatique) */
const PERM_OPT=[['cand','Postuler aux séances à pourvoir','Les séances qui cherchent un enseignant leur sont proposées selon leurs disponibilités.'],['auto','Candidatures approuvées automatiquement','S’il reste une place, la séance est attribuée sans attendre l’administration.'],['remp','Demander un remplacement','Pour une séance qui leur est attribuée.'],['pres','Prendre les présences de leurs séances',''],['notes','Saisir les résultats des examens qu’ils donnent ou surveillent',''],['paieEns','Voir leurs relevés de paie','Dans leur profil : chaque mois approuvé, les heures et le montant.']];
const PERM_EL=[['equipEl','Leur équipement attribué','Dans leur profil, avec leur feuille de dotation.'],];
/* Grades des élèves dans la classe, du plus haut au plus bas ; la couleur sert aux cartes et aux étiquettes */
const GRADE_C=[['cap','Rouge foncé','#9F2D35'],['lt','Marine','#1E3A5F'],['vert','Vert forêt','#1F5F45'],['or','Doré','#8A6416'],['gris','Gris','#4B5563']];
const GRADES_DEF=[{nom:'Capitaine',c:'cap'},{nom:'Lieutenant 1',c:'lt'},{nom:'Lieutenant 2',c:'lt'}];
const FONCTIONS_DEF=FONCTIONS.slice();
/* Listes de choix modifiables par l’administration (Paramètres › Listes), sans toucher au code : config/ecole.listes
   { <clé> : [{ k, l }] ou [texte], anciens : { <clé> : { k : libellé } } }. Les constantes des autres fichiers gardent la liste de
   départ ; applyConfig() les remplit sur place. Une option ajoute les siennes avec LISTES.push(…). Réglages d’une liste, en 5e :
   vide (elle peut être vide), gardes (clés dont le site a besoin : on les renomme, on ne les retire pas), objet ({ clé : nom } à tenir à jour),
   exact (une majuscule changée fait un nouveau choix), refus(nom) (message si le nom est impossible), apres(anciens). Un choix retiré garde son nom dans « anciens » : les fiches qui l’ont restent lisibles. */
const LISTES=[
  ['activites','Types de séance ajoutés','En plus de Théorie, Pratique, Examen, Reprise, Simulation, Visite, Stage et Congé. Ex. Conférence, Compétition. Leurs heures ne comptent ni en théorie ni en pratique.',()=>ACT_PLUS,
    {vide:true,exact:true,apres:applyActivites,reserve:()=>ACT_BASE.map(x=>x.k),refus:l=>ACT_BASE.some(x=>x.label.toLowerCase()===l.toLowerCase())||ACT_TAGS0.concat([...CHORE_TAGS]).some(x=>x.toLowerCase()===l.toLowerCase())?`« ${l} » existe déjà dans le site : choisissez un autre nom.`:''}],
  ['docs','Pièces du dossier de l’élève','Les cases à cocher de l’onglet Documents d’une fiche.',()=>DOCS_ADM]
];
const LS_DEF={}, lsPaire=x=>Array.isArray(x)?x:[x.k,x.l];
const lsDef=(k,A)=>LS_DEF[k]||(LS_DEF[k]=A.slice());
const lsOff=()=>(cfg().listes||{}).anciens||{};
function applyListes(){
  const C=cfg().listes||{};
  for(const [k,,,f,o={}] of LISTES){
    const A=f(), D=lsDef(k,A), v=Array.isArray(C[k])&&C[k].length?(typeof D[0]==='string'?C[k]:C[k].map(lsPaire)):D;
    if(JSON.stringify(v)!==JSON.stringify(A)) A.splice(0,A.length,...v);
    if(o.objet) Object.assign(o.objet(),Object.fromEntries(D),lsOff()[k]||{},Object.fromEntries(A));
    if(o.apres) o.apres(lsOff()[k]);
  }
}
/* Le nom d’un choix, même retiré de la liste (null : inconnu) */
function lsNom(A,k){
  const x=A.find(y=>y[0]===k);if(x) return x[1];
  const e=LISTES.find(y=>y[3]()===A);if(!e) return null;
  const a=(lsOff()[e[0]]||{})[k], d=lsDef(e[0],A).find(y=>y[0]===k);
  return a||(d?d[1]:null);
}
/* Le choix proposé au départ : celui prévu s’il est encore dans la liste, sinon le premier */
const lsPremier=(A,k)=>A.some(x=>x[0]===k)?k:(A[0]||[''])[0];
/* Paramètres › Listes → config : un nom inchangé garde sa clé, un nouveau nom reçoit la sienne */
function lsLire(c,k,A,lignes){
  const D=lsDef(k,A), L=[], e=LISTES.find(y=>y[0]===k)||[], op=e[4]||{};
  for(const x of lignes.map(y=>y.trim().replace(/\s+/g,' ').slice(0,90)).filter(Boolean)) if(!L.some(y=>y.toLowerCase()===x.toLowerCase())) L.push(x);
  if(!L.length&&!op.vide) return 'Gardez au moins un choix dans chaque liste.';
  for(const x of L){const r=op.refus&&op.refus(x);if(r) return r;}
  const O=c.listes=Object.assign({},c.listes||{});
  if(typeof D[0]==='string'){O[k]=JSON.stringify(L)===JSON.stringify(D)?null:L;return '';}
  const an=Object.assign({},((O.anciens||{})[k])||{}), connus=[...A,...D,...Object.entries(an)], pris=new Set(connus.map(x=>x[0]).concat(op.reserve?op.reserve():[])), mis=new Set();
  const meme=(a,b)=>op.exact?a===b:a.toLowerCase()===b.toLowerCase(), trouve=l=>connus.find(x=>!mis.has(x[0])&&meme(x[1],l));
  const cles=L.map(l=>{const o=trouve(l);if(o) mis.add(o[0]);return o?o[0]:'';});
  /* un choix dont le site a besoin : un nouveau nom à la même ligne le renomme ; sinon, il reste */
  for(const g of op.gardes||[]){if(cles.includes(g)) continue;const i=A.findIndex(x=>x[0]===g);if(i>=0&&L[i]&&!cles[i]){cles[i]=g;continue;}
    return `« ${(connus.find(x=>x[0]===g)||['',g])[1]} » sert aux calculs du site : changez son nom sur sa ligne au besoin, mais gardez-le.`;}
  const out=L.map((l,i)=>{if(cles[i]) return [cles[i],l];
    const b=prSlug(l);let id=b, n=2;while(pris.has(id)) id=b+'-'+n++;pris.add(id);return [id,l];});
  for(const x of [...A,...D]) if(!out.some(y=>y[0]===x[0])) an[x[0]]=x[1];
  O[k]=JSON.stringify(out)===JSON.stringify(D)?null:out.map(([kk,l])=>({k:kk,l}));
  O.anciens=Object.assign({},O.anciens||{},{[k]:an});
  return '';
}
const ACCUEIL_OPT=[['accueil','Accueil'],['calendar','Calendrier'],['affectations','Affectations'],['classes','Classes'],['eleves','Élèves et personnel'],['modules','Modules et examens']];
const nfOn=k=>((cfg().notifs||{})[k])!==false;
const permOn=k=>{const v=(cfg().perms||{})[k];return k==='auto'?v===true:v!==false;};
const presOk=()=>{const n=+cfg().presOk;return n>=1&&n<=100?n:95;};
const presWarn=()=>{const n=cfg().presWarn;return n!==''&&n!=null&&+n>=0&&+n<=presOk()?+n:Math.min(90,presOk());};
const reqDef=()=>{const n=cfg().requisDef;return n===''||n==null||isNaN(+n)?1:Math.max(0,Math.min(9,Math.round(+n)));};
const horizonJ=()=>{const n=Math.round(+cfg().horizon);return n>=7&&n<=365?n:150;};
const gradesL=()=>{const g=cfg().grades;return Array.isArray(g)&&g.length?g.filter(x=>x&&String(x.nom||'').trim()):GRADES_DEF;};
const menuNom=k=>String((cfg().menuNoms||{})[k]||'').trim();
const okHex=h=>/^#[0-9a-f]{6}$/i.test(h||'');
/* une teinte plus foncée pour le survol d’une couleur choisie librement */
const darker=h=>'#'+[1,3,5].map(i=>pad(Math.round(parseInt(h.slice(i,i+2),16)*.82).toString(16))).join('');
/* Applique les réglages qui changent l’apparence ou les listes : heures des moments, couleur principale, fonctions du personnel */
let cfgInit=false;
function applyConfig(){
  const c=cfg(), m=c.moments, am=PERIODES[0], pm=PERIODES[1], jr=PERIODES[2];
  const ok=t=>/^\d{1,2}:\d{2}$/.test(t||'');
  am.debut=m&&m.am&&ok(m.am.debut)?m.am.debut:'08:00';am.fin=m&&m.am&&ok(m.am.fin)?m.am.fin:'11:00';
  pm.debut=m&&m.pm&&ok(m.pm.debut)?m.pm.debut:'12:00';pm.fin=m&&m.pm&&ok(m.pm.fin)?m.pm.fin:'15:00';
  jr.debut=am.debut;jr.fin=pm.fin;
  const st=document.documentElement.style, col=c.couleur==='perso'&&okHex(c.couleurPerso)?['perso','',c.couleurPerso,darker(c.couleurPerso)]:COULEURS.find(x=>x[0]===(c.couleur||''))||COULEURS[0];
  if(col[0]){st.setProperty('--accent',col[2]);st.setProperty('--accent-hover',col[3]);st.setProperty('--today',col[2]);}
  else{st.removeProperty('--accent');st.removeProperty('--accent-hover');st.removeProperty('--today');}
  const fl=Array.isArray(c.fonctions)&&c.fonctions.length?c.fonctions:FONCTIONS_DEF;
  if(fl.join('|')!==FONCTIONS.join('|')) FONCTIONS.splice(0,FONCTIONS.length,...fl);
  applyListes();
  /* à l’ouverture du site : la vue du calendrier et la page d’accueil choisies (si la personne n’a rien choisi elle-même) */
  if(!cfgInit&&S.data.config){cfgInit=true;
    if(c.vueCal==='jour'&&!prefs.view) S.view='jour';
    if(S.role==='admin'&&S.page==='accueil'&&c.ouverture&&c.ouverture!=='accueil'&&navGroup(c.ouverture)) S.page=c.ouverture;}
}
/* Durée d’un moment (minutes) : la journée compte l’avant-midi et l’après-midi */
const perMin=p=>p.k==='jour'?(toMin(PERIODES[0].fin)-toMin(PERIODES[0].debut))+(toMin(PERIODES[1].fin)-toMin(PERIODES[1].debut)):toMin(p.fin)-toMin(p.debut);
function paramsPage(){
  const c=cfg(), st=S.pg, tab=PS_TABS.some(t=>t[0]===st.ps)?st.ps:'ecole', can=isAdmin()&&S.conn==='shared', off=can?'':' disabled';
  const fld=(id,lbl,val,attrs)=>`<label class="field"><span>${lbl}</span><input id="${id}" value="${esc(val==null?'':val)}" ${attrs||''}${off}></label>`;
  const area=(id,lbl,val,attrs)=>`<label class="field"><span>${lbl}</span><textarea id="${id}" ${attrs||''}${off}>${esc(val==null?'':val)}</textarea></label>`;
  const sel=(id,lbl,opts,v,attrs)=>`<label class="field"><span>${lbl}</span><select id="${id}" ${attrs||''}${off}>${opts.map(([k,l])=>`<option value="${esc(k)}"${String(v)===k?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
  const chk=(id,lbl,on,sub,attrs)=>`<label class="ps-chk"><input type="checkbox" id="${id}" ${attrs||''}${on?' checked':''}${off}><span><b>${lbl}</b>${sub?`<small>${sub}</small>`:''}</span></label>`;
  const card=(title,body,cls)=>`<section class="panel ps-card${cls?' '+cls:''}"><h3>${title}</h3>${body}</section>`;
  /* une section = un formulaire : un titre, des cartes côte à côte, une barre Enregistrer qui reste en bas de l’écran, sous
     toute la page (16-parametres-annonces.css), et qui dit s’il reste des changements (psEtat, plus bas) */
  const form=(title,lead,cards,after)=>`<form data-form="p-save" class="ps-form" novalidate><div class="ps-top"><h2 class="ps-h">${title}</h2>${lead?`<p class="help">${lead}</p>`:''}</div><div class="ps-cards">${cards}</div>
    <div class="ps-save"><button class="btn primary" type="submit" id="ps-save"${dis()}${off}>Enregistrer</button><span class="ps-etat" id="ps-etat" role="status">${can?'Aucune modification à enregistrer':''}</span><button class="btn ghost" type="button" id="ps-annuler" data-act="ps-annuler" title="Annuler les changements de cette section" hidden>Annuler</button><span class="ps-autres" id="ps-autres" hidden></span><span class="help">${can?'Les changements s’appliquent à tout le monde dès l’enregistrement.':'Seule l’administration modifie les paramètres.'}</span></div></form>${after||''}`;
  const block=(title,lead,body)=>`<div class="ps-top"><h2 class="ps-h">${title}</h2>${lead?`<p class="help">${lead}</p>`:''}</div>${body}`;
  let body='';
  /* une section ajoutée par un module (reglages) */
  const om=optAll().find(o=>o.reglages&&(o.reglages.k||'')===tab);
  if(om){try{body=om.reglages.html(can);}catch(e){optPanne(om,'reglages',e);body='<p class="help">Cette section n’a pas pu s’afficher.</p>';}}
  else if(tab==='ecole'){
    body=form('L’école','Le nom paraît dans le menu et en tête des documents imprimés, avec les coordonnées.',
      card('Identité',`${fld('p-nom','Nom de l’établissement',c.nom,'maxlength="80" autocomplete="off"')}
        ${fld('p-court','Nom court (dans le menu, facultatif)',c.nomCourt,'maxlength="30" autocomplete="off" placeholder="Ex. Académie"')}
        ${fld('p-resp','Direction ou responsable',c.resp,'maxlength="80" autocomplete="off"')}
        ${fld('p-prog','Programme (en tête des feuilles imprimées)',c.programme,'maxlength="120" autocomplete="off" placeholder="Ex. DEP 5322 – Intervention en sécurité incendie"')}`)
      +card('Coordonnées',`<div class="grid2">${fld('p-tel','Téléphone',c.tel,'maxlength="30" autocomplete="off"')}${fld('p-courriel','Courriel',c.courriel,'type="email" maxlength="80" autocomplete="off"')}</div>
        ${fld('p-web','Site web',c.web,'maxlength="100" autocomplete="off" placeholder="https://"')}`)
,
      `<section class="panel ps-card ps-wide"><h3>Programme</h3><p class="help">${pl(comps().length,'module','modules')}. Leur nom, leurs heures de théorie et de pratique et leurs cours se gèrent dans Modules et examens.</p><div class="row"><button class="btn sm" type="button" id="p-modules" data-act="nav" data-page="modules">Ouvrir les modules</button></div></section>`);
  }else if(tab==='annee'){
    body=form('Année scolaire','Aucune séance ne peut être placée hors de ces dates.',
      card('Dates de l’année',`${fld('p-annee','Année scolaire',c.annee,'maxlength="20" placeholder="2026–2027" autocomplete="off"')}
        <div class="grid2">${fld('p-debut','Premier jour de classe',c.debut,'type="date"')}${fld('p-fin','Dernier jour de classe',c.fin,'type="date"')}</div>`)
      +card('Calendrier scolaire',`<p class="help">${pl((c.etapes||[]).length,'étape','étapes')} et ${pl((c.conges||[]).length,'congé ou journée pédagogique','congés ou journées pédagogiques')}. Aucun cours n’est affiché les jours de congé.</p>
        <div class="row"><button class="btn sm" type="button" id="p-annee-go" data-act="nav" data-page="annee">Étapes et congés</button></div>`));
  }else if(tab==='horaire'){
    body=form('Horaire','Le site parle en moments ; ces heures servent aux nouvelles séances et au calcul des heures enseignées.',
      card('Moments de la journée',`<div class="ps-times"><span class="ps-tl">Avant-midi</span>${fld('p-am-d','Début',PERIODES[0].debut,'type="time" step="900"')}${fld('p-am-f','Fin',PERIODES[0].fin,'type="time" step="900"')}
        <span class="ps-tl">Après-midi</span>${fld('p-pm-d','Début',PERIODES[1].debut,'type="time" step="900"')}${fld('p-pm-f','Fin',PERIODES[1].fin,'type="time" step="900"')}</div>
        <p class="help" id="p-jour">Toute la journée : de ${esc(PERIODES[0].debut.replace(':',' h '))} à ${esc(PERIODES[1].fin.replace(':',' h '))}.${c.moments&&can?' <button type="button" class="link" id="p-mom-reset" data-act="p-mom-reset">Revenir aux heures par défaut</button>':''}</p>`)
      +card('Séances',`${fld('p-req','Enseignants requis par défaut pour un cours',reqDef(),'type="number" min="0" max="9" step="1" inputmode="numeric"')}
        ${fld('p-horizon','Séances proposées aux enseignants jusqu’à (jours)',horizonJ(),'type="number" min="7" max="365" step="1" inputmode="numeric"')}
        ${sel('p-vuecal','Le calendrier s’ouvre sur',[['semaine','La semaine'],['jour','Une journée']],c.vueCal||'semaine')}
        <p class="help">Chaque personne peut ensuite changer de vue ; son choix reste pour elle.</p>`)
      +card('Corvées',chk('p-menage','Corvées de ménage',c.menage!==false,'Les journées de corvée de chaque classe paraissent dans l’horaire, en jaune.')),
      acad()?`<section class="panel ps-card ps-wide">${ressPanel()}</section>`:'');
  }else if(tab==='resultats'){
    body=form('Présences','Ces seuils colorent les taux de présence partout dans le site.',
      card('Couleurs des présences',`<div class="grid2">${fld('p-pres-ok','Bonne (vert) à partir de (%)',presOk(),'type="number" min="1" max="100" step="1" inputmode="numeric"')}${fld('p-pres-warn','À surveiller (orange) à partir de (%)',presWarn(),'type="number" min="0" max="100" step="1" inputmode="numeric"')}</div>
        <p class="help">Sous le seuil orange, le taux est en rouge.</p>`)
      +card('Calcul du taux de présence',`${chk('p-retard','Les retards comptent comme des présences',c.retardPresent!==false,'Un retard (R) ne fait pas baisser le taux.')}
        ${chk('p-motive','Les absences motivées comptent comme des présences',c.motivePresent===true,'Une absence motivée (M) ne fait plus baisser le taux.')}`));
  }else if(tab==='eleves'){
    const gs=gradesL(), rows=gs.concat(Array.from({length:Math.max(2,8-gs.length)},()=>({nom:'',c:'gris'}))).slice(0,10);
    body=form('Élèves','Les grades qu’un élève peut avoir dans sa classe.',
      card('Grades dans la classe',`<div class="ps-grades">${rows.map((g,i)=>`<div class="ps-grade"><span class="ps-gi">${i+1}</span>
          <label class="field"><span class="vh">Grade ${i+1}</span><input id="p-grade-${i}" data-grade="${i}" value="${esc(g.nom)}" maxlength="30" autocomplete="off" placeholder="${i<gs.length?'':'Nouveau grade'}"${off}></label>
          <label class="field"><span class="vh">Couleur du grade ${i+1}</span><select id="p-grade-c-${i}" data-grade-c="${i}"${off}>${GRADE_C.map(([k,l])=>`<option value="${k}"${(g.c||'gris')===k?' selected':''}>${l}</option>`).join('')}</select></label>
          <span class="ps-gs" style="background:${(GRADE_C.find(x=>x[0]===g.c)||GRADE_C[4])[2]}" aria-hidden="true"></span></div>`).join('')}</div>
        <p class="help">Du plus haut au plus bas : l’ordre sert au tri par grade. Laissez une ligne vide pour retirer un grade ; les élèves qui l’ont le gardent jusqu’à ce qu’on modifie leur fiche.</p>`,'ps-wide'));
  }else if(tab==='personnel'){
    body=form('Personnel','Les fonctions proposées dans le dossier d’un membre du personnel.',
      card('Fonctions du personnel',`${area('p-fonctions','Une fonction par ligne',FONCTIONS.join('\n'),'rows="8" maxlength="600"')}
        <p class="help">La première est proposée par défaut. Une fonction retirée reste au dossier des personnes qui l’ont.</p>
        ${can&&Array.isArray(c.fonctions)?'<div class="row"><button type="button" class="link" id="p-fn-reset" data-act="p-fn-reset">Revenir aux fonctions par défaut</button></div>':''}`)
      +card('Le personnel en chiffres',`<dl class="facts"><div><dt>Membres</dt><dd>${staff().length}</dd></div><div><dt>Enseignants</dt><dd>${teachers().length}</dd></div></dl>
        <div class="row u-mt10"><button class="btn sm" type="button" data-act="nav" data-page="personnel">Ouvrir le personnel</button></div>`));
  }else if(tab==='listes'){
    body=form('Listes','Les choix proposés dans les formulaires du site : un par ligne, dans l’ordre où ils s’affichent. Ajoutez, renommez ou retirez ce que vous voulez.',
      LISTES.map(([k,l,s,f,o={}])=>{const A=f(), perso=Array.isArray((c.listes||{})[k]);
        return card(l,`${area('ls-'+k,o.vide?'Un choix par ligne (facultatif)':'Un choix par ligne',A.map(x=>typeof x==='string'?x:x[1]).join('\n'),'rows="7" maxlength="3000" data-ls="'+k+'"')}${s?`<p class="help">${s}</p>`:''}
        ${can&&perso?`<div class="row"><button type="button" class="link" id="ls-reset-${k}" data-act="ls-reset" data-v="${k}">Revenir à la liste de départ</button></div>`:''}`);}).join(''),
      `<p class="help u-mt8">Un choix retiré n’est plus proposé, mais les fiches déjà remplies gardent son nom.</p>
      <div class="ps-cards"><section class="panel ps-card"><h3>Ailleurs dans le site</h3><ul class="access"><li><b>Fonctions du personnel, grades</b><span>Paramètres › Personnel et Paramètres › Élèves.</span></li></ul></section></div>`);
  }else if(tab==='acces'){
    const nA=(S.data.comptes||[]).length, nD=(S.data.demandes||[]).filter(d=>d.statut==='en attente'||!d.statut).length;
    body=form('Droits et accès','Ce que les enseignants peuvent faire eux-mêmes. L’administration garde toujours tous les droits.',
      card('Les enseignants peuvent',`<div class="ps-list">${PERM_OPT.filter(x=>optRow(x[0])).map(([k,l,s])=>chk('p-perm-'+k,l,permOn(k),s,'data-perm="'+k+'"')).join('')}</div>`,'ps-wide')
      +(PERM_EL.some(x=>optRow(x[0]))?card('Les élèves voient',`<div class="ps-list">${PERM_EL.filter(x=>optRow(x[0])).map(([k,l,s])=>chk('p-perm-'+k,l,permOn(k),s,'data-perm="'+k+'"')).join('')}</div>`,'ps-wide'):''),
      `<div class="ps-cards"><section class="panel ps-card"><h3>Comptes</h3><dl class="facts"><div><dt>Comptes</dt><dd>${nA}</dd></div><div><dt>Demandes en attente</dt><dd class="${nD?'need-t':''}">${nD}</dd></div></dl>
        <div class="row u-mt10"><button class="btn sm" type="button" id="p-comptes" data-act="nav" data-page="comptes">Gérer les comptes</button></div></section>
      <section class="panel ps-card"><h3>Qui voit quoi</h3>${siteMode()?'<p class="help">Chaque personne a son compte sur le site, approuvé dans le menu Comptes. Son rôle décide de ce qu’elle voit.</p>':'<p class="help">Chaque profil suit le niveau de partage de cette page dans claude.ai : Éditeur, Contributeur ou Lecteur.</p>'}
        <ul class="access"><li><b>Administrateur</b><span>Tous les menus, y compris les comptes, les dossiers et les présences du personnel, et ces paramètres.</span></li><li><b>Enseignant</b><span>Son horaire, ses disponibilités, les séances à pourvoir et ses candidatures, ainsi que les présences et les examens de ses séances (selon les droits ci-dessus).</span></li><li><b>Élève</b><span>L’horaire et les examens de sa classe, ses propres résultats et le calendrier scolaire.</span></li></ul></section></div>`);
  }else if(tab==='menu'){
    const cur=c.couleur==='perso'&&okHex(c.couleurPerso)?'perso':c.couleur||'', ph=okHex(c.couleurPerso)?c.couleurPerso:'#C62F2A';
    body=form('Menu et affichage','La couleur principale sert aux boutons, à la page ouverte du menu et aux repères du jour.',
      card('Couleur principale',`<div class="ps-colors">${COULEURS.map(([k,l,h])=>`<label class="ps-color"><input type="radio" name="p-couleur" id="p-col-${k||'rouge'}" value="${k}"${cur===k?' checked':''}${off}><span class="ps-sw" style="background:${h}"></span><span>${l}</span></label>`).join('')}
        <label class="ps-color"><input type="radio" name="p-couleur" id="p-col-perso" value="perso"${cur==='perso'?' checked':''}${off}><span>Autre</span><input type="color" id="p-col-hex" value="${esc(ph)}" aria-label="Choisir une autre couleur"${off}></label></div>`,'ps-wide')
      +card('Ouverture et listes',`<div class="grid2">${sel('p-ouverture','Page d’ouverture de l’administration',ACCUEIL_OPT,c.ouverture||'accueil')}
        ${sel('p-vue','Affichage des listes par défaut',VIEW_M.map(([k,l])=>[k,l]),c.vueDefaut||'list')}</div>
        <p class="help">Chaque personne peut changer l’affichage d’une liste avec les boutons à côté de la cloche ; son choix reste pour elle.</p>`)
      +card('Entrées du menu de l’administration',`<div class="ps-menu">${MENU_OPT.filter(x=>optRow(x[0])).map(([k,l])=>`<div class="ps-mrow"><label class="ps-mchk"><input type="checkbox" id="p-menu-${k}" data-menu="${k}"${!(c.menuMasque||[]).includes(k)?' checked':''}${off}><span>${l}</span></label>
          <label class="field"><span class="vh">Nom affiché pour ${l}</span><input id="p-mnom-${k}" data-menu-nom="${k}" value="${esc(menuNom(k))}" maxlength="28" autocomplete="off" placeholder="${esc(l)}"${off}></label></div>`).join('')}</div>
        <p class="help">Décochez pour masquer une entrée ; écrivez un autre nom pour la renommer. Le calendrier, les paramètres et les nouveautés restent toujours.</p>`,'ps-wide'));
  }else if(tab==='notifs'){
    const grp=w=>`<div class="ps-list">${NF_OPT.filter(x=>x[1]===w&&optRow(x[0])).map(([k,,l])=>chk('p-nf-'+k,l,nfOn(k),'','data-nf="'+k+'"')).join('')}</div>`;
    body=form('Notifications','Ce que la cloche annonce. Une notification coupée n’apparaît plus pour personne.',
      card('Pour l’administration',grp('Administration'))+card('Pour les enseignants',grp('Enseignants'))+card('Pour les élèves',grp('Élèves')));
  }else if(tab==='impression'){
    body=form('Impression','L’horaire de la semaine, les feuilles de présences.',
      card('En-tête',`${chk('p-imp-logo','Le logo de l’Académie',c.impLogo!==false,'À gauche du titre.')}
        ${chk('p-imp-coord','Les coordonnées de l’école',c.impCoord!==false,'Direction, adresse, téléphone et courriel, à droite du titre.')}
        ${chk('p-imp-date','La date d’impression',c.impDate===true,'« Imprimé le … », sous le nom de l’école.')}`)
      +card('Bas de page',`${fld('p-pied','Mention sous l’en-tête',c.pied,'maxlength="140" autocomplete="off" placeholder="Ex. Document confidentiel — usage interne"')}
        ${fld('p-sign','Ligne de signature au bas de chaque page',c.impSign,'maxlength="60" autocomplete="off" placeholder="Ex. Signature de la direction"')}`));
  }else{
    const n=S.conn==='shared'?exampleCount():0, ask=!!st.reset;
    const exp=(id,v,t,s)=>`<div><b>${t}</b><small>${s}</small><button class="btn sm" type="button" id="${id}" data-act="p-export" data-v="${v}">${icon('down')}Exporter</button></div>`;
    body=block('Données','Des copies à garder en sauvegarde ou à ouvrir dans Excel, la restauration d’une sauvegarde et la remise à zéro des réglages.',
      `<div class="ps-cards"><section class="panel ps-card ps-wide"><h3>Exporter</h3><div class="ps-exp">
        ${exp('p-exp-json','json','Toutes les données','Sauvegarde complète de la base : réglages, classes, élèves, personnel, horaire, présences, formation, comptes, historique, archives, stock et compta (fichier JSON, à restaurer plus bas).')}
        ${exp('p-exp-el','eleves','Liste des élèves','Numéro, nom, classe, grade, courriel, téléphone (CSV pour Excel).')}
        ${exp('p-exp-pers','personnel','Liste du personnel','Nom, fonction, statut, courriel, téléphone (CSV pour Excel).')}
        ${exp('p-exp-seances','seances','Horaire de l’année','Chaque séance : date, heures, classe, cours, enseignants, annulée ou non (CSV pour Excel).')}
      </div></section></div>
      <div class="ps-top ps-zone"><h3 class="ps-h" id="ps-zone">Actions délicates</h3><p class="help">Elles changent ou effacent des données pour toute l’école. Une confirmation est toujours demandée. Exportez d’abord « Toutes les données ».</p></div>
      <div class="ps-cards" role="group" aria-labelledby="ps-zone">${sgRestoreHTML(can)}
      <section class="panel ps-card ps-risque"><h3>Réglages par défaut</h3><p class="help">Remet la couleur, le menu, l’ouverture, les droits des enseignants, les notifications et l’impression comme au départ. L’école, l’année, l’horaire, les grades et les fonctions ne changent pas.</p><p class="ps-suite"><b>Conséquence :</b> vos choix actuels pour ces réglages sont perdus, pour tout le monde.</p>
        ${can?ask?`<div class="row"><button class="btn sm danger" type="button" id="p-reset-go" data-act="p-reset">Oui, tout remettre</button><button class="btn sm ghost" type="button" data-act="pg-set" data-k="reset" data-v="">Annuler</button></div>`:'<div class="row"><button class="btn sm" type="button" id="p-reset" data-act="pg-set" data-k="reset" data-v="1">Remettre les réglages par défaut</button></div>':''}</section>
      <section class="panel ps-card ps-risque"><h3>Données d’exemple</h3><p class="help">${n?`${pl(n,'élément d’exemple est encore présent','éléments d’exemple sont encore présents')}. Les effacer laisse ce que vous avez ajouté vous-même.`:'Aucune donnée d’exemple.'}</p>${n&&can?'<p class="ps-suite"><b>Conséquence :</b> les éléments effacés ne reviennent pas.</p>':''}${n&&can?'<div class="row"><button class="btn sm danger" type="button" id="p-clear-ex" data-act="clear-ex">Effacer les exemples</button></div>':''}</section></div>`);
  }
  return `<div class="ps-body">${body}</div>`;
}
/* ---- Changements pas encore enregistrés ----
   PS_BR : { <section> : { <id du champ> : valeur ou coché } }, en mémoire seulement (jamais dans la base ni le navigateur).
   Un champ est « changé » s’il diffère de ce que la page a affiché (defaultValue, defaultChecked). On peut passer d’une section
   à l’autre, ou quitter les Paramètres et y revenir : la saisie est remise en place après chaque dessin (psApres). */
let PS_BR={}, psQui='';
const psTab=()=>PS_TABS.some(t=>t[0]===S.pg.ps)?S.pg.ps:'ecole';
const psForm=()=>S.page==='params'?document.querySelector('#main form[data-form="p-save"]'):null;
const psChamps=f=>[...f.querySelectorAll('input[id],select[id],textarea[id]')];
const psCase=x=>x.type==='checkbox'||x.type==='radio';
const psVal=x=>psCase(x)?x.checked:x.value;
function psDef(x){
  if(psCase(x)) return x.defaultChecked;
  if(x.tagName==='SELECT'){const o=[...x.options].find(y=>y.defaultSelected)||x.options[0];return o?o.value:'';}
  return x.type==='color'?x.defaultValue.toLowerCase():x.defaultValue;
}
/* une pastille de grade suit sa couleur */
const psPastilles=f=>f.querySelectorAll('[data-grade-c]').forEach(x=>{const s=x.closest('.ps-grade').querySelector('.ps-gs');if(s)s.style.background=(GRADE_C.find(g=>g[0]===x.value)||GRADE_C[4])[2];});
/* le nombre de réglages changés : la couleur (boutons radio) compte une fois, l’ancien choix décoché ne compte pas */
const psN=k=>Object.entries(PS_BR[k]||{}).filter(([id,v])=>!(v===false&&/^p-col-/.test(id))).length;
function psEtat(){
  const f=psForm(), e=f&&f.querySelector('#ps-etat');if(!e||!isAdmin()) return;
  const k=psTab(), n=psN(k), autres=PS_TABS.filter(t=>t[0]!==k&&PS_BR[t[0]]).map(t=>t[1]), a=f.querySelector('#ps-autres');
  const t=n?pl(n,'modification non enregistrée','modifications non enregistrées'):'Aucune modification à enregistrer';
  if(e._t!==t){e._t=t;e.textContent=t;}
  /* les autres sections où il reste une saisie (sur téléphone, la pastille de leur onglet le dit) */
  const ta=autres.length?`À enregistrer aussi : ${autres.join(', ')}`:'';if(a._t!==ta){a._t=ta;a.textContent=ta;}a.hidden=!ta;
  f.querySelector('.ps-save').classList.toggle('reste',!!n);
  f.querySelector('#ps-annuler').hidden=!n;
}
/* relit le formulaire ouvert ; le menu ne se redessine que si le nombre de changements n’est plus le même */
function psLire(){
  const f=psForm();if(!f||!isAdmin()) return;
  const k=psTab(), avant=psN(k), b={};
  for(const x of psChamps(f)) if(psVal(x)!==psDef(x)) b[x.id]=psVal(x);
  if(Object.keys(b).length) PS_BR[k]=b;else delete PS_BR[k];
  psEtat();if(avant!==psN(k)) renderSide();
}
/* après chaque dessin de la page (renderMain, 23-cadre.js) */
function psApres(){
  const qui=(S.me&&S.me.id)||'';if(qui!==psQui){psQui=qui;PS_BR={};}
  const f=psForm(), b=PS_BR[psTab()];if(!f) return;
  if(b){for(const x of psChamps(f)) if(x.id in b&&psVal(x)!==b[x.id]){if(psCase(x))x.checked=b[x.id];else x.value=b[x.id];}psPastilles(f);}
  psEtat();
}
/* oublie la saisie d’une section (ou les seuls champs dont l’id correspond à re) ; remet=true : les champs reprennent la valeur affichée au départ */
function psOublie(k,re,remet){
  const b=PS_BR[k], f=psTab()===k?psForm():null;
  if(b){for(const id of Object.keys(b)) if(!re||re.test(id)) delete b[id];if(!Object.keys(b).length) delete PS_BR[k];}
  if(f&&remet){f.reset();psPastilles(f);}
  renderSide();psApres();
}
/* Enregistré pour vrai : la saisie gardée ne sert plus. Un refus ou une panne la laisse en place. */
const PS_REPRIS={'Liste de départ reprise':[['listes']],'Fonctions par défaut reprises':[['personnel']],'Heures par défaut reprises':[['horaire',/^p-[ap]m-/]],'Réglages par défaut repris':[['menu'],['acces'],['notifs'],['impression']]};
{const _sc=saveConfig;saveConfig=async function(c,msg){
  const L=msg==='Paramètres enregistrés'?[[psTab()]]:PS_REPRIS[msg]||[], v=cfgVer(), ok=await _sc(c,msg);
  /* hors ligne, les réglages affichés peuvent encore être les anciens : on ne remet alors pas les champs */
  if(ok) for(const [k,re] of L) psOublie(k,re,cfgVer()!==v);
  return ok;
};}
for(const ev of ['input','change']) document.addEventListener(ev,e=>{
  const f=e.target.closest&&e.target.closest('form[data-form="p-save"]');if(!f) return;
  psLire();
  /* choisir une couleur libre coche « Autre » juste après (26-evenements.js) */
  if(e.target.id==='p-col-hex') setTimeout(psLire,0);
});
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-act="ps-annuler"]');if(!b) return;
  psOublie(psTab(),null,true);const s=document.getElementById('ps-save');if(s)s.focus({preventScroll:true});
});
/* Les réglages que « Remettre les réglages par défaut » efface */
const PS_RESET=['couleur','couleurPerso','vueDefaut','ouverture','menuMasque','menuNoms','perms','notifs','impLogo','impCoord','impDate','impSign','pied'];
/* Exports de la page Données */
async function exportData(kind){
  const D=S.data, day=todayISO();
  /* la sauvegarde complète de la base, à restaurer ici même (21-sauvegarde.js) */
  if(kind==='json') return sgExporter();
  if(kind==='eleves') return saveFile(`pompiernote-eleves-${day}.csv`,new Blob([csvText([['Numéro','Nom','Classe','Grade','Courriel','Téléphone','Date de naissance','Contact d’urgence']].concat(sortElsByClass(D.eleves).map(e=>[e.numero,e.nom,gName(e.groupe),e.fonction,e.courriel,e.telephone,e.naissance,e.parent])))],{type:'text/csv'}));
  if(kind==='seances'){
    const c=cfg(), a=c.debut||yearStart(), b=c.fin||iso(addDays(parse(a),365));
    const rows=sessionsBetween(a,b).filter(s=>s.kind==='cours').sort((x,y)=>x.date.localeCompare(y.date)||x.start-y.start||gName(x.grp).localeCompare(gName(y.grp)));
    const hm=v=>pad(Math.floor(v/60))+':'+pad(v%60);
    return saveFile(`pompiernote-horaire-${day}.csv`,new Blob([csvText([['Date','Début','Fin','Moment','Classe','Code','Cours','Enseignants','Annulée']].concat(rows.map(s=>[s.date,hm(s.start),hm(s.end),momentOf(s),gName(s.grp),s.c.code||'',s.c.titre||'',(s.tch||[]).map(tName).join(', '),s.cancelled?'Oui':''])))],{type:'text/csv'}));
  }
  return saveFile(`pompiernote-personnel-${day}.csv`,new Blob([csvText([['Nom','Fonction','Statut','Courriel','Téléphone']].concat(staff().map(p=>[p.nom,p.fonction||'Enseignant',p.statut||'Actif',p.courriel,(D.dossiers[p.id]||{}).telephone])))],{type:'text/csv'}));
}
