(async()=>{
const R=[];const ok=(name,cond,info)=>R.push((cond?'PASS ':'FAIL ')+name+(info!==undefined?' :: '+info:''));
const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];
const S_page=()=>($('#nav [aria-current=page]')||{}).dataset?$('#nav [aria-current=page]').dataset.page:'';
const click=el=>{if(!el)throw new Error('missing element');el.click();};
const navBtn=p=>{if(p!=='params'&&!$('#nav-'+p)&&$('#nav .nav-back'))click($('#nav .nav-back'));const b=$('#nav-'+p);if(b)return b;const g={annee:'calendar',personnel:'eleves',examens:'modules',dispos:'calendar',formation:'examens',sondages:'signatures'}[p];if(g&&$('#nav-'+g))click($('#nav-'+g));return $('#tab-'+p);};
const ptr=(type,x,y,target)=>(target||window).dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,button:0,buttons:type==='pointerup'?0:1,pointerType:'mouse',isPrimary:true}));
const center=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+Math.min(r.height/2,30)];};
const freePoint=cell=>{const r=cell.getBoundingClientRect(),x=r.left+r.width/2;for(let y=Math.min(r.bottom-4,innerHeight-70);y>r.top;y-=8){const el=document.elementFromPoint(x,y);if(el&&el.closest('.wk-cell')===cell&&!el.closest('.cc'))return [x,y];}return [x,r.top+4];};
const dragTo=async(src,target,isCell)=>{src.scrollIntoView({block:'center'});await wait(30);const [x0,y0]=center(src);ptr('pointerdown',x0,y0,src);ptr('pointermove',x0+12,y0+8);const p=isCell?freePoint(target):center(target);ptr('pointermove',p[0],p[1]);return p;};
const pick0=(sel,v)=>{const x=$(sel);x.value=v;x.dispatchEvent(new Event('change',{bubbles:true}));};
const typeIn=(id,v)=>{const i=$(id);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));};
/* Séances d’un cours telles que la page les voit : tableau extras d’origine + carte seances */
const XS=id=>{const d=window.__store.get('cours/'+id)||{},m=new Map((d.extras||[]).map(x=>[x.id,x]));for(const [k,v] of Object.entries(d.seances||{})){if(!v)m.delete(k);else{const o=Object.assign({},m.get(k),v,{id:k});for(const f of Object.keys(o))if(o[f]===null)delete o[f];m.set(k,o);}}return [...m.values()];};
/* L’espace élève (27-eleve.js) est dans une ombre : eq/eqq y cherchent ; eleve() choisit l’élève de l’aperçu, onglet() ouvre un onglet */
const EE=()=>$('#ee')&&$('#ee').shadowRoot, eq=s=>EE()?EE().querySelector(s):null, eqq=s=>EE()?[...EE().querySelectorAll(s)]:[];
const eleve=async id=>{const x=eq('#ap-eleve');if(!x)throw new Error('missing element');x.value=id;x.dispatchEvent(new Event('change',{bubbles:true}));await wait(150);};
const onglet=async k=>{click(eq('[data-vue='+k+']'));await wait(80);};
/* une partie qui s’arrête compte comme un échec (ERROR), mais la suite de la page se vérifie quand même */
const bloc=async(nom,f)=>{try{await f();}catch(e){R.push('ERROR '+nom+' : '+e.message+' '+e.stack);}};
try{
await wait(600);
ok('brand',/ACADÉMIE|Académie/.test($('#brand-text').textContent)&&/pompiers/i.test($('#brand-text').textContent),$('#brand-text').textContent);
/* la bulle rouge du menu : sur la page ouverte, puis elle glisse jusqu’à la page choisie (menu ouvert et menu réduit) */
{const at=()=>{const sb=$('.sidebar'),b=$('#nav [aria-current=page]').getBoundingClientRect();return b.top-sb.getBoundingClientRect().top+sb.scrollTop+b.height/2;}, y=()=>{const m=/translate\((-?[\d.]+)px, *(-?[\d.]+)px\)/.exec($('#nav-bulle').style.transform);return m?+m[2]+parseFloat($('#nav-bulle').style.height)/2:NaN;};
 ok('red bubble on the open page',$('#nav-bulle').classList.contains('on')&&Math.abs(y()-at())<1.5&&getComputedStyle($('#nav-bulle')).backgroundColor==='rgb(198, 47, 42)'&&!!$('.brand-icon img[src$="embleme-blanc.svg"]'),Math.round(y())+' / '+Math.round(at()));
 const y0=y();click(navBtn('historique'));await wait(120);
 ok('red bubble slides to the new page',Math.abs(y()-at())<1.5&&y()>y0+100&&!$('#nav-bulle').classList.contains('still')&&/transform/.test(getComputedStyle($('#nav-bulle')).transitionProperty),Math.round(y0)+' -> '+Math.round(y())+' / '+Math.round(at()));
 click($('#side-toggle'));await wait(150);$('.app').dispatchEvent(new Event('transitionend'));await wait(30);
 ok('collapsed menu: bubble the size of the logo',$('#nav-bulle').style.width==='36px'&&$('#nav-bulle').style.height==='36px'&&Math.abs(y()-at())<1.5,$('#nav-bulle').style.cssText);
 click($('#side-toggle'));await wait(150);click(navBtn('calendar'));await wait(120);}
ok('5 class rows',$$('#main .wk-class').length===5,$$('#main .wk-class').map(x=>x.textContent).join('|'));
/* Revue d’ergonomie : à faire classé par importance, retards et séances à combler, accords, saisies protégées */
{const N=notifs(), rk=x=>x.tone==='bad'?0:x.tone==='warn'?1:2;
 ok('to-do sorted by importance',N.every((x,i)=>!i||rk(N[i-1])<=rk(x)),N.map(x=>x.tone).join(','));
 const L=lateSess().length, nl=N.find(x=>x.title==='Présences en retard');
 ok('a session still going is never late',lateSess().every(s=>s.date<todayISO()||s.end<=nowMin()));
 ok('late attendance in the bell, same number as home',L?!!nl&&nl.text.startsWith(L+' ')&&homeLate()===L:!nl,L+' '+(nl&&nl.text));
 const nc=upcomingSessions(14).filter(s=>staffing(s).open>0).length, nb=N.find(x=>/à combler/.test(x.title));
 ok('sessions to staff in the bell',nc?!!nb&&nb.text.startsWith(nc+' ')&&nb.go.hz===14:!nb,nc+' '+(nb&&nb.text));
 ok('elision and agreement',deNom('Alexandre')==='d’Alexandre'&&deNom('Hélène')==='d’Hélène'&&deNom('Marie')==='de Marie'&&accord({},'Prêt','Prête')==='Prêt(e)'&&accord({genre:'f'},'Prêt','Prête')==='Prête'&&accord({genre:'h'},'Prêt','Prête')==='Prêt');
 ok('program total from one source',progH()===comps().reduce((n,k)=>n+modTot(k),0)&&new RegExp(progH()+' h au programme').test((()=>{const d=document.createElement('div');d.innerHTML=homeYear();return d.textContent;})()));
 ok('no lone question mark on chores',!$$('#main .chore-chip,#main .cell-chore b').some(x=>/\?\s*$/.test(x.textContent)));
 click($('#new-course'));await wait(120);
 ok('add form starts on the day shown',!!S.dr&&S.dr.kind==='addc'&&S.dr.draft.date===iso(addDays(S.week,+S.day||0)),S.dr&&S.dr.draft.date);
 closeDrawer(true);await wait(60);
 const s0=weekItems().find(s=>s.kind!=='exam'&&!s.cancelled&&studentsOf(s.grp).length);
 openDrawer({kind:'att',key:s0.key,coursId:s0.c.id,slotId:s0.sl.id,date:s0.date,dirty:false,draft:{statuts:{},note:''}});await wait(100);
 ok('attendance key P A R M',!!$('#att-key')&&/P présent/.test($('#att-key').textContent)&&/M absence motivée/.test($('#att-key').textContent)&&$$('#drawer .att-btns .ab-P').every(b=>b.getAttribute('aria-label')==='Présent'));
 closeDrawer(true);await wait(60);
 ok('instructor sees which sessions need someone',teachers().every(t=>Array.isArray(teacherBoard(t.id).noDispo)));
}
click($('#pick-c120'));await wait(80);
ok('row pick',$$('#main .wk-class').length===1&&/120/.test($('#main .wk-class').textContent)&&!!$('#class-token')&&/Classe 120/.test($('#class-token').textContent)&&/← Toutes/.test($('#main .wk-class').textContent),$$('#main .wk-class').map(x=>x.textContent).join('|'));
click($('#pick-c120'));await wait(80);
ok('row unpick',$$('#main .wk-class').length===5&&!$('.fchip')&&!$('#class-token'));
click($('#fm-e'));await wait(40);click($('#pick-c121'));await wait(80);
ok('row pick from teacher mode',$$('#main .wk-class').length===1&&$('#fm-g').getAttribute('aria-pressed')==='true');
click($('#pick-c121'));await wait(80);
ok('cards this week',$$('#main .week button.cc').length>=25,$$('#main .week button.cc').length);
ok('type tags',$$('#main .week .cc-kind').some(x=>x.textContent==='Théorie')&&$$('#main .week .cc-kind').some(x=>x.textContent==='Pratique'));
ok('one line per card top',$$('#main .week button.cc').every(x=>x.querySelectorAll('.cc-top').length===1&&!x.querySelector('.chip')));
ok('status in foot',!!$('#main .week .cc-foot .cc-st.warn')&&$$('#main .week .cell-chore').some(x=>/Corvée de ménage/.test(x.textContent)));
ok('menage tag',/Corvée de ménage/.test($('#main .week').textContent));
const am=$('.cc[data-key="k119-m08_a20261006am_2026-10-06"]');
{const c=$('.cc[data-key="k119-m08_a20261006am_2026-10-06"]');ok('card moment + code',!!c&&c.querySelector('.cc-time').textContent==='Toute la journée'&&/^M8 /.test(c.querySelector('strong').textContent)&&!/\d h/.test(c.querySelector('.cc-top').textContent),c&&c.querySelector('strong').textContent);}
ok('card session label',/Cours 8\.1 et 8\.2/.test(($('.cc[data-key="k119-m08_a20261006am_2026-10-06"] .cc-meta')||{}).textContent||''));
ok('119 AM today',!!am&&/9\/12 marqués/.test(am.textContent),am&&am.textContent.replace(/\s+/g,' ').slice(0,120));
{const ex=$$('#main .week .cc.kx:not(.has-badge)'),th=$('#main .week .cc.k0');ok('exams dark',ex.length>2&&ex.every(x=>getComputedStyle(x).backgroundColor==='rgb(159, 45, 53)')&&!!th&&getComputedStyle(th).backgroundColor!=='rgb(159, 45, 53)',ex.length);}
// course drawer of a dated course
click(am);await wait(50);
ok('day window',!$('#c-form')&&!!$('#af-box')&&!!$('#c-open-mod')&&/Modifier cette séance/.test($('#drawer').textContent)&&!/Supprimer le cours/.test($('#drawer').textContent)&&/Supprimer cette séance/.test($('#drawer').textContent)&&/Séance/.test($('#drawer .eyebrow').textContent));
ok('linked session: type and requis come from the module',!$('#sb-act')&&!!$('#af-req-ro')&&!$('#af-req-p')&&$('#af-req-n').textContent==='1'&&/Chargé de cours/.test($('#af-box').textContent)&&/Olivier Bouchard/.test($('#af-box').textContent),$('#af-box').textContent.slice(0,120));
if(!$('#drawer').hidden){click($('#dr-close'));await wait(30);}
// drag a dated session to Thursday (once)
const src=$('.cc[data-key="k119-m08_a20261006am_2026-10-06"]');const cell=$('.wk-cell[data-date="2026-10-08"][data-grp="c119"]');
const pt=await dragTo(src,cell,true);ptr('pointerup',pt[0],pt[1]);await wait(40);
ok('move dialog no weekly',!!$('#drawer.sh-bottom')&&!$('input[name=mv-scope][value=weekly]'));
click($('[data-act=mv-apply]'));await wait(150);
ok('dated moved',XS('k119-m08').some(x=>x.id==='a20261006am'&&x.date==='2026-10-08'));
click($$('.toast button').pop());await wait(150);
ok('undo dated move',XS('k119-m08').some(x=>x.id==='a20261006am'&&x.date==='2026-10-06'));
// next week: Action de grâce
click($('#w-next'));await wait(60);
ok('thanksgiving off',$$('#main .cc.offday strong').some(x=>x.textContent==='Action de grâce'));
click($('#w-today'));await wait(60);
// compact
click($('#sz-c'));await wait(400);
ok('compact',!!$('#main .week.compact'));
click($('#sz-d'));await wait(400);
/* BADGE */
click($('.cc[data-key="k120-m04_a20261005am_2026-10-05"]')||$('#main .week .cc[data-act=sess]'));await wait(60);
click($('[data-act=s-cancel]'));await wait(150);click($('#dr-close'));await wait(40);
ok('cancel badge',$$('#main .week .cc-badge.bad').some(x=>x.textContent==='Séance annulée'));
click($('#main .week .cc.cancelled'));await wait(60);click($('[data-act=s-cancel]'));await wait(150);click($('#dr-close'));await wait(40);
ok('cancel badge removed',!$$('#main .week .cc-badge').some(x=>x.textContent==='Séance annulée'));
/* PRÉSENCES : seulement la période affichée, et à la demande pour une séance ancienne */
{const term=()=>(window.__subs||[]).filter(x=>/^presences\?date>=.*&date<=2026-10-09$/.test(x));
 ok('year attendance not loaded at start',term().length===0,(window.__subs||[]).filter(x=>x.startsWith('presences')).join(' | '));
 /* une séance d’une semaine passée, ouverte sans changer de semaine (comme data-act=sess-at) */
 openCourse('k119-m03',{key:'k119-m03_a20260928am_2026-09-28',date:'2026-09-28',slotId:'a20260928am'});await wait(250);
 ok('old session loads its attendance on demand',/[1-9]\d? \/ 12/.test($('.sb-facts').textContent)&&!/à prendre/.test($('.sb-facts').textContent)&&term().length===0,$('.sb-facts').textContent.replace(/\s+/g,' ').slice(0,120));
 click($('#dr-close'));await wait(40);
 click(navBtn('classes'));await wait(150);
 ok('classes page loads the month only',term().length===1&&/date>=2026-10-01&/.test(term()[0])&&/%/.test($('#cl-c119 .cl-rate').textContent),term().join(' | '));
 click(navBtn('eleves'));await wait(150);
 ok('students page has the same periods',!!$('#pp-mois')&&$('#pp-mois').getAttribute('aria-pressed')==='true'&&/depuis le 1er octobre 2026/.test($('.summary').textContent)&&term().length===1,$('.summary').textContent);
 click($('#pp-annee'));await wait(150);
 ok('since the start of the year loads the year',term().length===2&&/date>=2026-08-/.test(term()[1])&&/août 2026/.test($('.summary').textContent),term().join(' | '));
 click(navBtn('calendar'));await wait(100);}
/* l’année des présences est chargée : l’espace élève et les fiches comptent la présence pareil */
{ {const st0=S.student, r0=S.role;const s0=weekItems().find(s=>s.kind!=='exam'&&!s.cancelled&&studentsOf(s.grp).length);S.student=studentsOf(s0.grp)[0].id;const D=eeDonnees();S.student=st0;S.role=r0;
  const ps=D.pres, taux=ps.length?Math.round(ps.filter(p=>p.st==='P'||p.st==='R').length/ps.length*100):null, ss=studentStats(yearStart(),todayISO())[studentsOf(s0.grp)[0].id];
  ok('student space: program hours, no exam results',D.ecole.progH===progH()&&!('res' in D)&&!('attente' in D));
  ok('same attendance rate in the student space and the student file',taux===rateOf(ss),taux+' '+rateOf(ss));}
}
/* SIDE */
document.head.insertAdjacentHTML('beforeend','<style id="no-tr">.app{transition:none!important}</style>');
click($('#side-toggle'));await wait(400);
ok('side collapsed',$('.app').classList.contains('side-mini')&&$('.sidebar').getBoundingClientRect().width<=80&&$('#side-toggle').getAttribute('aria-expanded')==='false',Math.round($('.sidebar').getBoundingClientRect().width));
ok('nav labels hidden but named',getComputedStyle($('#nav-classes span')).position==='absolute'&&$('#nav-classes').title==='Classes'&&$('#nav-classes').textContent.includes('Classes'));
click(navBtn('classes'));await wait(60);
ok('nav works collapsed',/Classes/.test($('#heading').textContent)&&$('.app').classList.contains('side-mini'));
click(navBtn('calendar'));await wait(60);
click($('#side-toggle'));await wait(400);
ok('side expanded',!$('.app').classList.contains('side-mini')&&$('.sidebar').getBoundingClientRect().width>200,Math.round($('.sidebar').getBoundingClientRect().width));
$('#no-tr').remove();
/* COMPS */
click($('[data-act=new-course]'));await wait(60);
ok('add course drawer',!!$('#ac-form')&&$$('#ac-m option').length===27&&!$('#c-form')&&/Ajouter une séance/.test($('#drawer').textContent)&&$('#ac-g').value==='c119');
{const m=$('#ac-m');m.value='__act';m.dispatchEvent(new Event('input',{bubbles:true}));}await wait(40);
ok('activity name field',!!$('#ac-titre')&&$('#ac-m').value==='__act');
ok('type list',$$('#ac-type option').length===11&&$$('#ac-type option').some(o=>o.textContent==='Visite')&&$('#ac-type').value==='activite'&&$('#ac-per').value==='jour'&&!$('#ac-picks'));
$('#ac-form').requestSubmit();await wait(80);
ok('add course needs a name',/nom de l’activité/.test($('#drawer').textContent)&&!$('#drawer').hidden);
{const m=$('#ac-m');m.value='7';m.dispatchEvent(new Event('input',{bubbles:true}));}await wait(40);
ok('module chosen',/Autopompe/.test($('#dr-title').textContent)&&$('#ac-m').value==='7'&&!$('#ac-titre')&&!$('#ac-type'));
ok('module courses to tick',$$('#ac-picks input').length===7&&!/Reprise/.test($('#ac-picks').textContent)&&$$('#ac-picks .pk.done').length===7&&/7\.1/.test($('#ac-picks').textContent)&&/Examen 7\.6/.test($('#ac-picks').textContent),$$('#ac-picks input').length+' '+$$('#ac-picks .pk.done').length);
typeIn('#ac-date','2026-10-10');await wait(40);$('#ac-form').requestSubmit();await wait(80);
ok('add session needs a course',/Cochez le cours/.test($('#drawer').textContent)&&!$('#drawer').hidden);
click($('#ac-picks input'));await wait(40);
$('#ac-form').requestSubmit();await wait(80);
ok('add course weekend refused',/fin de semaine/.test($('#drawer').textContent));
typeIn('#ac-date','2026-10-13');await wait(40);$('#ac-form').requestSubmit();await wait(80);
ok('add course clash refused',/a déjà/.test($('#drawer').textContent)&&!$('#drawer').hidden);
click($('#dr-close'));await wait(40);
click($('#nav-params'));await wait(60);
ok('params modules link',!!$('#p-modules')&&!$('#p-kcode')&&/25 modules/.test($('#main').textContent));
click(navBtn('calendar'));await wait(60);
/* PERIODE */
click($('.cc[data-key="k119-m08_a20261006am_2026-10-06"]'));await wait(60);
ok('session period',!!$('#sb-per')&&$('#sb-per').value==='jour'&&!$('#sb-act')&&/Toute la journée/.test($('#sb-per').selectedOptions[0].textContent),($('#sb-per')||{}).value);
const xpm=()=>XS('k119-m08').find(x=>x.id==='a20261006am');
const nM8=XS('k119-m08').length;
{const sp=$('#sb-per');sp.value='pm';sp.dispatchEvent(new Event('change',{bubbles:true}));}await wait(150);
// la séance s’enregistre seule : les autres séances du module ne sont pas réécrites
ok('period saved',xpm().debut==='12:00'&&xpm().fin==='15:00'&&xpm().tags[0]==='Théorie'&&xpm().cours.length===2&&XS('k119-m08').length===nM8&&!window.__store.get('cours/k119-m08').extras,JSON.stringify(xpm()));
click($('#dr-close'));await wait(40);
ok('card shows afternoon',/Théorie/.test(($('.cc[data-key="k119-m08_a20261006am_2026-10-06"]')||{}).textContent||'')&&/Après-midi/.test(($('.cc[data-key="k119-m08_a20261006am_2026-10-06"] .cc-time')||{}).textContent||''));
// remettre la séance comme avant : toute la journée
click($('.cc[data-key="k119-m08_a20261006am_2026-10-06"]'));await wait(60);
{const sp=$('#sb-per');sp.value='jour';sp.dispatchEvent(new Event('change',{bubbles:true}));}await wait(150);
ok('session restored',xpm().tags[0]==='Théorie'&&xpm().debut==='08:00'&&xpm().fin==='15:00');
click($('#dr-close'));await wait(40);
// classes
click(navBtn('classes'));await wait(50);
ok('5 classes',$$('.cl-row').length===5);
ok('class rows',$$('.cl-row').length===5&&$('#cl-c119 .cl-n').textContent.trim()==='12'&&!!$('#cl-c119 .cl-adv .meter')&&!!$('#m-pr-c119')&&$('#cl-c120 .cl-n').textContent.trim()==='10'&&/séances prises sur/.test($('#cl-c119 .cl-rate').textContent));
click($('#cl-c119'));await wait(80);
ok('class fiche',/Classe 119/.test($('#fi-name').textContent)&&$$('.fiche-tabs button').length===5&&$$('.fh-stats>div').length===5&&$$('.fiche-list .fl-item').length===5);
ok('roles in class list',/Capitaine/.test($('#main').textContent)&&$$('.st-row').length===12);
ok('students by number',$$('.st-row .st-num').slice(0,3).map(x=>x.textContent).join(',')==='1,2,3',$$('.st-row .st-num').slice(0,3).map(x=>x.textContent).join(','));
ok('enrol form hidden',!$('[data-form=m-add-els]')&&!!$('#m-enrol-open'));
click($('#m-enrol-open'));await wait(60);
ok('enrol form opens',!!$('[data-form=m-add-els]')&&!$('#m-enrol-open'));
click($('[data-form=m-add-els] [data-act=pg-set]'));await wait(60);
ok('enrol form closes',!$('[data-form=m-add-els]'));
click($('#fi-tab-examens'));await wait(80);
ok('class exams tab: next exams only',/Prochains examens/.test($('.fiche-body').textContent)&&$$('.fiche-body .xm-me.xm-row[data-act=sess-at]').length>=1&&!$('.xg')&&!/réussite/.test($('.fiche-body').textContent),$$('.fiche-body .xm-row').length);
click($('#fi-tab-cours'));await wait(60);
ok('hours column',$$('.tbl td .chip').some(x=>/\/ 75 h/.test(x.textContent)),$$('.tbl td .chip').slice(0,3).map(x=>x.textContent).join('|'));
click($('#fi-tab-reglages'));await wait(60);
$('#m-gdesc').value='Intervention en sécurité incendie (groupe A)';
$('[data-form=m-save-group]').requestSubmit();await wait(250);
ok('class saved',window.__store.get('groupes/c119').description==='Intervention en sécurité incendie (groupe A)');
click($('#fi-back'));await wait(300);
click($('#m-add-open'));await wait(60);
$('#m-gname').value='Classe 124';$('[data-form=m-add-group]').requestSubmit();await wait(300);
ok('class added opens fiche',/Classe 124/.test(($('#fi-name')||{}).textContent||''));
ok('empty class shows enrol form',!!$('[data-form=m-add-els]'));
click($('#fi-tab-reglages'));await wait(60);click($('[data-act=m-ask]'));await wait(60);click($('[data-act=m-del-g]'));await wait(350);
ok('class deleted',!$$('.cl-row').some(x=>/Classe 124/.test(x.textContent))&&![...window.__store.keys()].some(k=>k.startsWith('groupes/')&&window.__store.get(k).nom==='Classe 124')&&$$('.cl-row').length===5);
// élèves
click(navBtn('eleves'));await wait(80);
ok('52 students',$$('#main tbody tr').length===52&&/Téléphone/.test($('#main thead').textContent)&&!/Parent/.test($('#main thead').textContent)&&$$('#main tbody tr').slice(0,3).map(r=>r.querySelector('.st-num').textContent).join(',')==='1,2,3');
ok('captain chip',$$('#main .role-chip').some(x=>x.textContent==='Capitaine'));
{const tr=$('#main tr.row-link[data-id="el-119-08"]');click(tr&&tr.children[4]);}await wait(450);
ok('row click opens fiche',/Juliette Lavoie/.test(($('#fi-name')||{}).textContent||''));
click($('#fi-back'));await wait(80);
window.scrollTo(0,300);await wait(30);const listY=window.scrollY;
click($$('#main tbody .link').find(x=>/Camille/.test(x.textContent)));await wait(80);
ok('student fiche',/Camille Bergeron/.test($('#fi-name').textContent)&&/Classe 119 · n° 2/.test($('.fiche-head').textContent)&&/Lieutenant 1/.test($('.fiche-head').textContent)&&!$('.fiche-list')&&$('#fi-tab-identite').getAttribute('aria-pressed')==='true');
ok('fiche simple',$$('.fiche-tabs button').map(b=>b.dataset.v).join(',')==='identite,presences,examens,documents'&&!!$('.fiche-head .ph-pick')&&['Téléphone','Courriel','Contact d’urgence','Date de naissance'].every(l=>$('.fiche-body').textContent.includes(l))&&$$('.fh-stats dt').map(d=>d.textContent).join()==='Présence,Retards,Prochain examen,Documents'&&!!$('#fi-edit')&&!!$('#fi-more')&&/[0-9]\/7/.test($('#fi-tab-documents').textContent)&&!/Semaine de la classe/.test($('#main').textContent));
/* ce qui manque est nommé une fois, avec un bouton ; un champ rempli quitte la liste */
{const base=await window.claude.use('db'), el='eleves/el-119-02', o=window.__store.get(el)||{}, keep={parent:o.parent||'',naissance:o.naissance||''};
 await base.doc(el).update({parent:'',naissance:'2005-03-04'});await wait(250);
 const m=$('#fi-miss'), dts=()=>$$('.fiche-body .facts dt').map(d=>d.textContent);
 ok('missing fields grouped',!!m&&m.classList.contains('warn')&&/À compléter/.test(m.textContent)&&/Contact d’urgence/.test(m.textContent)&&!/Date de naissance/.test(m.textContent)&&dts().includes('Date de naissance')&&!dts().includes('Contact d’urgence')&&!/—/.test($('.fiche-body').textContent),m&&m.textContent);
 click($('#fi-fill'));await wait(80);
 ok('missing fields button opens the form',!$('#drawer').hidden&&$('#st-nom').value==='Camille Bergeron');
 click($('#dr-close'));await wait(60);
 await base.doc(el).update({parent:'Line B.',telephone:'514 555 0101',courriel:'c@ecole.example'});await wait(250);
 ok('complete file has no reminder',!$('#fi-miss')&&/Line B\./.test($('.fiche-body').textContent));
 await base.doc(el).update({...keep,telephone:o.telephone||'',courriel:o.courriel||''});await wait(250);}
ok('pager names the neighbours',/Alexandre Beaulieu/.test($('#fi-prev').getAttribute('aria-label'))&&/Thomas Bouchard/.test($('#fi-next').getAttribute('aria-label'))&&/2 sur 52/.test($('.fi-pager').textContent));
click($('#fi-tab-presences'));await wait(80);
ok('tab presences',/Camille Bergeron/.test($('#fi-name').textContent)&&/Retards/.test($('.fiche-body').textContent)&&!/Absences/.test($('.fiche-body').textContent)&&/Par module/.test($('.fiche-body').textContent)&&!/Parent ou tuteur/.test($('.fiche-body').textContent));
click($('#fi-tab-examens'));await wait(80);
ok('tab examens',/À venir/.test($('.fiche-body').textContent)&&$$('.fiche-body .xm-me.xm-row[data-act=sess-at]').length>=1&&!/Résultats|réussite/.test($('.fiche-body').textContent)&&!$('#pr-releve'),$$('.fiche-body .xm-row').length);
click($('#fi-tab-documents'));await wait(60);
{const W=()=>window.__store.get('eleves/el-119-02')||{}, all=$$('.dos-docs input[data-doc]'), cb=all.find(x=>!x.checked)||all[0], k=cb.dataset.doc, was=cb.checked;
 ok('documents tab',all.length===7&&/sur 7 reçues/.test($('.fiche-body').textContent));
 cb.checked=!was;cb.dispatchEvent(new Event('change',{bubbles:true}));await wait(300);
 ok('document checked',was?!(W().docs||{})[k]:(W().docs||{})[k]==='2026-10-09',JSON.stringify(W().docs));}
click($('#fi-more'));await wait(40);
ok('account in the menu',$('.sf-more').open&&/Modifier le compte/.test($('#fi-acct-btn').textContent)&&/Horaire de la classe/.test($('.sf-menu').textContent));
click($('#fi-name'));await wait(20);
ok('menu closes elsewhere',!$('.sf-more').open);
click($('#fi-tab-presences'));await wait(60);
click($('#fi-next'));await wait(80);
ok('fiche next',/Thomas Bouchard/.test($('#fi-name').textContent)&&/3 sur 52/.test($('.fiche-nav').textContent));
click($('#fi-next'));await wait(80);
ok('tab kept when switching',$('#fi-tab-presences').getAttribute('aria-pressed')==='true'&&/Retards/.test($('.fiche-body').textContent));
click($('#fi-prev'));await wait(60);
document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));await wait(80);
ok('fiche arrow key',/Camille Bergeron/.test($('#fi-name').textContent));
click($('#fi-back'));await wait(150);click($$('#main tbody .link').find(x=>/Léa Tremblay/.test(x.textContent)));await wait(150);
ok('fiche from the list',/Léa Tremblay/.test($('#fi-name').textContent)&&!$('#fi-next').disabled);
click($('#fi-back'));await wait(150);click($$('#main tbody .link').find(x=>/Wendy Jacques/.test(x.textContent)));await wait(150);
ok('fiche last',/Wendy Jacques/.test($('#fi-name').textContent)&&$('#fi-next').disabled&&/52 sur 52/.test($('.fiche-nav').textContent));
click($('#fi-edit'));await wait(60);
ok('edit from fiche',!$('#drawer').hidden&&$('#st-nom').value==='Wendy Jacques'&&/urgence/.test($('#drawer').textContent)&&!/parent/i.test($('#drawer').textContent));
click($('#dr-close'));await wait(40);
document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await wait(80);
ok('fiche escape back',!$('.dos')&&$$('#main tbody tr').length===52&&Math.abs(window.scrollY-listY)<5&&listY>0,Math.round(listY)+' -> '+Math.round(window.scrollY));
// personnel
click(navBtn('personnel'));await wait(80);
click($$('#main tbody .link').find(x=>/Marie Leduc/.test(x.textContent)));await wait(80);
ok('staff fiche',/Marie Leduc/.test($('#fi-name').textContent)&&/responsable de la classe 119/.test($('.fiche-body').textContent)&&+(l=>{const d=[...document.querySelectorAll('.fh-stats>div')].find(x=>x.querySelector('dt').textContent===l);return d?d.querySelector('dd').textContent:'';})('Modules')===3&&(l=>{const d=[...document.querySelectorAll('.fh-stats>div')].find(x=>x.querySelector('dt').textContent===l);return d?d.querySelector('dd').textContent:'';})('Classes')==='5');
click($('#fi-tab-cours'));await wait(80);
ok('staff modules tab',$$('#sf-mods li').length===3&&/M9/.test($('#sf-mods').textContent)&&/Chargé de cours/.test($('.fiche-body').textContent)&&/Activités par classe/.test($('.fiche-body').textContent)&&$$('.cg-head').length===1&&/Modules/.test($('#fi-tab-cours').textContent),$$('#sf-mods li').length+' '+$$('.cg-head').length);
click($('#cg-c119'));await wait(80);
ok('staff courses by class',$('#cg-c119').getAttribute('aria-expanded')==='true'&&$$('.cg-body li').length>5);
click($('#fi-next'));await wait(80);
ok('staff fiche next',/Nadia Pelletier/.test($('#fi-name').textContent));
click($$('.fiche-act button').find(x=>/Son horaire/.test(x.textContent)));await wait(150);
ok('staff to schedule',S_page()==='calendar'&&$('#fm-e').getAttribute('aria-pressed')==='true'&&$('#fc-e-npelletier').getAttribute('aria-pressed')==='true'&&/^\d+$/.test($('#fc-e-npelletier small').textContent)&&+$('#fc-e-npelletier small').textContent<12);
{const mid=e=>{const r=e.getBoundingClientRect();return r.top+r.height/2;}, h=$('#heading #w-prev'), parts=[$('#heading #vw-jour'),$('#heading #fm-e'),$('#heading #sz-c'),$('#heading #new-course')];
 ok('teacher mode keeps one toolbar line',parts.every(Boolean)&&mid(h)>mid($('#heading .pg-tabs'))+10&&Math.abs(mid($('#heading #nf-bell'))-mid($('#heading .pg-tabs')))<8&&parts.every(p=>Math.abs(mid(p)-mid(h))<8)&&!$('#heading .fchip')&&!!$('#main .tch-row #fc-e-npelletier'),parts.map(p=>p?Math.round(mid(p)):'-').join(',')+' / '+Math.round(mid(h)));}
click($('#fc-all'));await wait(60);click($('#fm-g'));await wait(60);
click(navBtn('eleves'));await wait(80);
// examens
click(navBtn('examens'));await wait(60);
ok('exams list',$$('#main [data-act=sess-at]').length>0,($('.summary')||{}).textContent);
click($('#main [data-act=sess-at]'));await wait(50);
ok('session exam opens day window',!!$('#af-box')&&!$('#c-form'));
click($('#dr-close'));await wait(30);
// les examens à venir seulement : ni résultats à entrer, ni résultats inscrits
ok('upcoming exams only',!!$('.xm-hd')&&!$('.xm-tile')&&!$('#main [data-act=x-open]')&&!/[Rr]ésultat/.test($('#main').textContent)&&$$('#main .xm-up.xm-row').every(r=>r.dataset.date>='2026-10-09'),$$('#main .xm-up.xm-row').length);
pick0('#x-g','c119');await wait(100);
ok('each exam shows its class',$$('#main .xm-up.xm-row').every(r=>/^\d+$/.test((r.querySelector('.cl-num')||{}).textContent||''))&&$$('#main .xm-up.xm-row').every(r=>r.children.length===$('#main .xm-hd.xm-up').children.length));
ok('exams of one class',$$('#main .xm-up.xm-row').length>=1&&$$('#main .xm-up.xm-row').every(r=>/^k119-/.test(r.dataset.key)),$$('#main .xm-up.xm-row').length);
// ---- affectation des enseignants : parcours complet (requis → compétences → disponibilité → candidature → approbation → remplacement) ----
const DBX=await window.claude.use('db');
const SK=k=>[...window.__store.keys()].filter(x=>x.startsWith(k+'/'));
const pick=(sel,v)=>{const x=$(sel);x.value=v;x.dispatchEvent(new Event('change',{bubbles:true}));};
click(navBtn('affectations'));await wait(150);
ok('aff page',$$('.xm-tile').length===4&&!!$('#at-open')&&!!$('#af-hz')&&$('#at-open').getAttribute('aria-pressed')==='true');
pick('#af-hz','90');await wait(150);
// un chargé de cours par module : personne n’est dans deux modules au même moment
ok('no clash with one course leader per module',!$$('#main .xm-row .chip.bad').some(c=>c.textContent==='Conflit'),$('#at-open').textContent.replace(/\s+/g,' '));
pick('#x-g','c119');await wait(150);
click($('#at-all'));await wait(150);
const one=r=>{const [c,x]=r.dataset.key.split('_'),e=XS(c).find(y=>y.id===x);return !!e&&(e.cours||[]).length===1;};
const affRow=$$('#main .xm-row[data-act=sess-at]').find(r=>/^1 \/ 1$/.test(r.querySelector('.af-n b').textContent.trim())&&one(r));
ok('aff all list',!!affRow&&/Enseignants/.test($('.xm-hd').textContent),$$('#main .xm-row').length);
const AK=affRow.dataset.key, AD=affRow.dataset.date, CID=(AK+'__e-vtremblay').replace(/[^A-Za-z0-9_-]/g,'-');
click(affRow);await wait(150);
ok('aff drawer',!!$('#af-box')&&$('#af-req-n').textContent==='1'&&/Chargé de cours/.test($('#af-box').textContent)&&!!$('#af-req-ro')&&!$('#af-req-p')&&!!$('#af-assign'));
// le nombre d’enseignants requis se règle sur le cours, dans le module : il vaut pour toutes les classes
const AC=XS(AK.split('_')[0]).find(e=>e.id===AK.split('_')[1]).cours[0], AM=+window.__store.get('cours/'+AK.split('_')[0]).code.slice(1);
click($('#c-open-mod'));await wait(150);
ok('module opens on the class sessions',/Modules/.test($('#heading').textContent)&&$('#fi-tab-seances').getAttribute('aria-pressed')==='true'&&$('#md-g').value==='c119'&&$('#drawer').hidden);
ok('session form folded when sessions exist',!$('[data-form=md-add-x]')&&!!$('#md-addx')&&$$('#main article.md-x').length>0);
click($('#md-addx'));await wait(80);
ok('session form opens on demand',!!$('[data-form=md-add-x]')&&$('#md-addx').getAttribute('aria-expanded')==='true');
click($('#md-addx'));await wait(80);
click($('#fi-tab-cours'));await wait(100);
ok('course list before the form',!$('#mc-num')&&$('#md-addc').getAttribute('aria-expanded')==='false'&&$$('#main article.md-c').length>0);
click($('#md-addc'));await wait(80);
ok('course form opens on demand',!!$('#mc-num')&&$('#md-addc').getAttribute('aria-expanded')==='true');
click($('#fi-next'));await wait(80);
ok('form does not follow to the next module',!$('#mc-num'));
click($('#fi-prev'));await wait(80);click($('#md-addc'));await wait(80);
ok('course form folds again',!$('#mc-num'));
/* un module loin dans la liste reste visible à gauche, aussi après un changement d’onglet */
{const seen=()=>{const u=$('.fiche-list ul').getBoundingClientRect(), c=$('.fiche-list [aria-current=true]').getBoundingClientRect();return c.top>=u.top-1&&c.bottom<=Math.min(u.bottom,innerHeight)+1;}, ul=()=>$('.fiche-list ul');
 const back=$('.fiche-list [aria-current=true]').dataset.id;
 click($$('.fiche-list .fl-item').pop());await wait(100);
 const y=ul().scrollTop;
 ok('current module visible in the side list',y>0&&seen(),y);
 click($('#fi-tab-examens'));await wait(80);
 ok('side list keeps its place',Math.abs(ul().scrollTop-y)<2&&seen(),y+' '+ul().scrollTop);
 click($$('.fiche-list .fl-item').find(b=>b.dataset.id===back));await wait(80);
 click($('#fi-tab-cours'));await wait(80);}
click($('#mc-rp-'+AC));await wait(350);
ok('requis 2',window.__store.get('config/ecole').competences.find(k=>k.code===AM).cours.find(c=>c.id===AC).requis===2&&$('#mc-rn-'+AC).textContent==='2');
click(navBtn('affectations'));await wait(150);pick('#af-hz','90');await wait(150);pick('#x-g','c119');await wait(150);
click($('#at-open'));await wait(100);
ok('open list has it',!!$('#main .xm-row[data-key="'+AK+'"]')&&/1 à combler/.test($('#main .xm-row[data-key="'+AK+'"]').textContent));
click(navBtn('personnel'));await wait(80);
click($('[data-act=staff][data-id=e-vtremblay]'));await wait(100);
click($('#fi-tab-competences'));await wait(100);
ok('competences tab',$$('[data-form=sf-comp] input[name=comp]').length===25&&$$('[data-form=sf-comp] input:checked').length===8&&!!$('.dp-grid'),$$('[data-form=sf-comp] input:checked').length);
click($('[data-act=sf-comp-all][data-v="1"]'));await wait(30);
$('[data-form=sf-comp]').requestSubmit();await wait(300);
ok('competences saved',window.__store.get('enseignants/e-vtremblay').competences.length===25);
click($('[data-role=teacher]'));await wait(120);click(navBtn('calendar'));await wait(80);
pick('#sel-teacher','e-vtremblay');await wait(120);
ok('teacher nav 5',$$('#nav button').length===5&&!!$('#nav-mescours')&&!!$('#nav-examens')&&!$('#nav-dispos'));
click(navBtn('dispos'));await wait(120);
ok('dispo calendar',!!$('.dp-grid')&&$$('.dp-c').length>=20&&$('#dp-save').disabled&&$$('.dp-wd').length===5);
for(let i=0;i<12&&!$('#dp-'+AD);i++){click($('#dp-next'));await wait(50);}
for(let i=0;i<4&&!$('#dp-'+AD).classList.contains('v-J');i++){click($('#dp-'+AD));await wait(50);}
ok('dispo day set',$('#dp-'+AD).classList.contains('v-J')&&/Toute la journée/.test($('#dp-'+AD).textContent));
if(!$('#dp-save').disabled){click($('#dp-save'));await wait(300);}
ok('dispo saved',window.__store.get('disponibilites/e-vtremblay').jours[AD]==='J'&&$('#dp-save').disabled);
click(navBtn('mescours'));await wait(200);
ok('my courses page',$$('.xm-tile').length===4&&/M1, M2/.test($('.summary b').title)&&/25 modules/.test($('.summary').textContent)&&!!$('#go-dispos'));
{const ap=$('[data-act=af-apply][data-key="'+AK+'"]');ok('open course offered',!!ap,$$('[data-act=af-apply]').length);click(ap);await wait(300);}
ok('application sent',(window.__store.get('candidatures/'+CID)||{}).statut==='attente'&&!$('[data-act=af-apply][data-key="'+AK+'"]'));
click($('#mt-wait'));await wait(100);
ok('waiting list',!!$('[data-act=af-withdraw][data-key="'+AK+'"]')&&/En attente/.test($('#main .xm-list').textContent));
click($('[data-role=admin]'));await wait(120);click(navBtn('calendar'));await wait(80);
click(navBtn('affectations'));await wait(150);click($('#at-cand'));await wait(120);
ok('candidate listed',!!$('[data-act=af-approve][data-id="'+CID+'"]')&&/Vincent Tremblay/.test($('#main .xm-list').textContent)&&/Disponible/.test($('#main .xm-list').textContent));
click($('[data-act=af-approve][data-id="'+CID+'"]'));await wait(300);
ok('application approved',window.__store.get('candidatures/'+CID).statut==='approuve'&&!$('[data-act=af-approve][data-id="'+CID+'"]'));
click($('[data-role=teacher]'));await wait(120);click(navBtn('calendar'));await wait(80);
click(navBtn('mescours'));await wait(200);click($('#mt-mine'));await wait(100);
{const b=$('[data-act=pg-set][data-k=rp][data-v="'+AK+'"]');ok('course attributed',!!b);click(b);await wait(80);}
$('#rp-motif').value='Garde en caserne';$('[data-form=af-remp]').requestSubmit();await wait(300);
ok('replacement asked',(window.__store.get('remplacements/'+CID)||{}).motif==='Garde en caserne'&&/Remplacement demandé/.test($('#main').textContent));
click($('[data-role=admin]'));await wait(120);click(navBtn('calendar'));await wait(80);
click(navBtn('affectations'));await wait(150);click($('#at-remp'));await wait(120);
ok('replacement listed',/Garde en caserne/.test($('#main .xm-list').textContent));
click($('[data-act=af-retire][data-key="'+AK+'"][data-t="e-vtremblay"]'));await wait(350);
ok('teacher released',window.__store.get('candidatures/'+CID).statut==='retire'&&!window.__store.get('remplacements/'+CID));
click($('[data-role=teacher]'));await wait(100);click(navBtn('calendar'));await wait(80);pick('#sel-teacher','e-mleduc');await wait(100);click($('[data-role=admin]'));await wait(100);click(navBtn('calendar'));await wait(80);
// ---- modules : structure (cours, examens, chargé de cours), séances par classe, suppression protégée ----
click(navBtn('modules'));await wait(120);
ok('modules list',$$('#main .xm-row').length===25&&!!$('#md-7')&&/Théorie/.test($('.xm-hd').textContent)&&/Pratique/.test($('.xm-hd').textContent)&&/Chargé de cours/.test($('.xm-hd').textContent)&&!/requis/i.test($('.xm-hd').textContent)&&/Olivier Bouchard/.test($('#md-7').textContent),$('#md-7').textContent);
ok('program credits',/(^|\D)79\s*unités/.test($('#heading').textContent+$('#main').textContent),($('#heading').textContent+$('#main').textContent).match(/\d+\s*unités/));
click($('#md-add-open'));await wait(60);
ok('module form has a course leader',!!$('#md-charge')&&!$('#md-req')&&$$('#md-charge option').length>=9);
$('#md-code').value='7';$('#md-nom').value='Doublon';$('[data-form=md-add]').requestSubmit();await wait(300);
ok('module number must be new',window.__store.get('config/ecole').competences.length===25&&$$('.toast').some(t=>/existe déjà/.test(t.textContent)));
$('#md-code').value='26';$('#md-nom').value='Module d’essai';$('#md-ht').value='6';$('#md-hp').value='9';$('#md-charge').value='e-proy';
$('[data-form=md-add]').requestSubmit();await wait(400);
const K26=()=>window.__store.get('config/ecole').competences.find(k=>k.code===26);
ok('module created',!!K26()&&K26().heuresT===6&&K26().heuresP===9&&K26().heures===15&&K26().charge==='e-proy'&&K26().requis===undefined&&/Module d’essai/.test(($('#fi-name')||{}).textContent||'')&&/Chargé de cours · Philippe Roy/.test(($('#md-charge-chip')||{}).textContent||''),JSON.stringify(K26()));
// les cours du module
ok('module starts without courses',!!$('#mc-none')&&$('#fi-tab-cours').getAttribute('aria-pressed')==='true'&&$$('.fiche-tabs button').length===4);
$('#mc-num').value='26.1';$('[data-form=mc-add]').requestSubmit();await wait(350);
$('#mc-num').value='26.2';$('#mc-type').value='pratique';$('#mc-req').value='2';$('[data-form=mc-add]').requestSubmit();await wait(350);
ok('courses added to module',K26().cours.length===2&&K26().cours[0].num==='26.1'&&K26().cours[0].type==='theorie'&&K26().cours[0].requis===1&&K26().cours[1].type==='pratique'&&K26().cours[1].requis===2&&$$('#main article.md-c').length===2,JSON.stringify(K26().cours));
$('#mc-num').value='26.1';$('[data-form=mc-add]').requestSubmit();await wait(250);
ok('course number unique in module',K26().cours.length===2&&$$('.toast').some(t=>/existe déjà dans le module/.test(t.textContent)));
const C1=K26().cours[0].id, C2=K26().cours[1].id;
click($('#mc-rp-'+C1));await wait(350);
ok('requis set on the course',K26().cours.find(c=>c.id===C1).requis===2&&$('#mc-rn-'+C1).textContent==='2');
click($('#mc-rm-'+C1));await wait(350);
// les examens du module
click($('#fi-tab-examens'));await wait(100);
$('#me-type').value='p';$('#me-nom').value='Examen final';$('[data-form=me-add]').requestSubmit();await wait(350);
ok('exam added to module',K26().examens.length===1&&K26().examens[0].type==='p'&&K26().examens[0].nom==='Examen final'&&$$('#main article.md-e').length===1,JSON.stringify(K26().examens));
const E1=K26().examens[0].id;
// les séances : un cours du module donné à une classe, à une date
await DBX.doc('groupes/c999').set({nom:'Classe 999'});await wait(200);
click($('#fi-tab-seances'));await wait(100);
pick('#md-g','c999');await wait(120);
ok('session form lists the courses',$$('#mx-picks input').length===3&&!/Reprise/.test($('#mx-picks').textContent)&&$$('#mx-picks .pk.done').length===0&&!$('#mx-type')&&!$('#mx-label'),$$('#mx-picks input').length);
$('#mx-date').value='2026-10-20';$('[data-form=md-add-x]').requestSubmit();await wait(200);
ok('session needs a course',!SK('cours').some(k=>window.__store.get(k).code==='M26')&&$$('.toast').some(t=>/Cochez le cours/.test(t.textContent)));
const tick=v=>{const i=$('#mx-picks input[data-pick="'+v+'"]');if(i&&!i.checked)i.click();};
const X26=()=>{const k=SK('cours').find(k=>window.__store.get(k).code==='M26');return k?Object.values(window.__store.get(k).seances||{}).filter(Boolean):[];};
const addOn=async(vals,n)=>{for(let i=1;i<30&&X26().length<n;i++){const d=new Date();d.setDate(d.getDate()+i+(n-1)*3);const ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');vals.forEach(tick);await wait(30);$('#mx-date').value=ds;$('[data-form=md-add-x]').requestSubmit();await wait(300);}};
await addOn(['c:'+C1,'c:'+C2],1);
const MC=SK('cours').find(k=>window.__store.get(k).code==='M26');
ok('session added to class',!!MC&&window.__store.get(MC).groupe==='c999'&&X26().length===1&&X26()[0].tags.join()==='Théorie'&&X26()[0].label==='26.1–26.2'&&X26()[0].cours.join()===C1+','+C2&&!window.__store.get(MC).extras,JSON.stringify(X26()));
ok('session row',$$('#main article.md-x').length===1&&/Cours 26\.1 et 26\.2/.test($('#main article.md-x').textContent)&&!$('#main article.md-x select')&&!$('#main article.md-x [data-act=af-req]')&&$$('#mx-picks .pk.done').length===2&&/Examens/.test($('.md-sum').textContent),$('#main article.md-x').textContent.replace(/\s+/g,' ').slice(0,90));
ok('session requis follows the courses',$('#main article.md-x .af-n b').textContent.trim()==='1 / 2',$('#main article.md-x .af-n b').textContent);
// le type d’un cours se change dans le module : la séance suit
click($('#fi-tab-cours'));await wait(100);
{const t=$('#mc-t-'+C1);t.value='pratique';t.dispatchEvent(new Event('change',{bubbles:true}));}await wait(600);
ok('course type follows in sessions',K26().cours.find(c=>c.id===C1).type==='pratique'&&X26()[0].tags.join()==='Pratique',JSON.stringify(X26()[0].tags));
// un cours déjà à l’horaire ne se retire pas
click($('#mc-'+C1+' [data-act=pg-set][data-k=askc]'));await wait(80);
ok('course in use cannot be removed',/retirez d’abord ses séances/.test($('#mc-'+C1).textContent)&&!$('#mc-'+C1+' [data-act=mc-del]')&&/1 sur/.test($('#mc-'+C1).textContent));
click($('#mc-'+C1+' [data-act=pg-set][data-k=askc]'));await wait(60);
// une séance d’examen
click($('#fi-tab-seances'));await wait(100);
await addOn(['e:'+E1],2);
ok('exam session added',X26().length===2&&X26().some(x=>x.tags.join()==='Examen,Pratique'&&(x.examens||[])[0]===E1&&x.label==='Examen final'),JSON.stringify(X26()));
// un module qui a des cours ne se supprime pas
click($('#fi-tab-reglages'));await wait(100);
ok('module with courses cannot be deleted',$('#md-ask').disabled&&/ne peut pas être supprimé/.test($('#md-del-why').textContent)&&/2 cours, 1 examen, 2 séances/.test($('#md-del-why').textContent),($('#md-del-why')||{}).textContent);
$('#md-ht').value='10';$('#md-un').value='3';$('#md-charge').value='e-sgagnon';$('[data-form=md-save]').requestSubmit();await wait(450);
ok('module settings saved',K26().heuresT===10&&K26().unites===3&&K26().charge==='e-sgagnon'&&K26().cours.length===2&&window.__store.get(MC).heures===19&&/Sophie Gagnon/.test($('#md-charge-chip').textContent),window.__store.get(MC).heures);
// on retire les séances, puis les cours et l’examen : le module peut alors être supprimé
click($('#fi-tab-seances'));await wait(100);
for(let i=0;i<2;i++){click($('#main article.md-x [data-act=pg-set][data-k=askx]'));await wait(80);click($('[data-act=md-del-x]'));await wait(300);}
ok('sessions removed',X26().length===0&&$$('#main article.md-x').length===0);
click($('#fi-tab-cours'));await wait(100);
for(const id of [C1,C2]){click($('#mc-'+id+' [data-act=pg-set][data-k=askc]'));await wait(80);click($('#mc-'+id+' [data-act=mc-del]'));await wait(350);}
click($('#fi-tab-examens'));await wait(100);
click($('#me-'+E1+' [data-act=pg-set][data-k=aske]'));await wait(80);click($('#me-'+E1+' [data-act=me-del]'));await wait(350);
ok('courses and exam removed',K26().cours.length===0&&K26().examens.length===0);
click($('#fi-tab-reglages'));await wait(100);
click($('#md-ask'));await wait(80);click($('[data-act=md-del]'));await wait(350);
ok('module removed',window.__store.get('config/ecole').competences.length===25&&$$('#main .xm-row').length===25);
await DBX.doc(MC).delete();await DBX.doc('groupes/c999').delete();await wait(200);
// ---- locaux et équipements : la liste, ce que demande un cours du module, une séance, les conflits ----
click($('#nav-params'));await wait(120);click($('#ps-horaire'));await wait(100);
{const RS=()=>window.__store.get('config/ecole').ressources||[];
 const K9=()=>window.__store.get('config/ecole').competences.find(k=>k.code===9), C97=K9().cours.find(c=>c.num==='9.7').id, c97=()=>K9().cours.find(c=>c.id===C97);
 ok('resources panel',!!$('#p-ress')&&$$('#p-ress-list li').length===22&&/Multifonctionnel 5 étages/.test($('#p-ress-list').textContent)&&/Classe de théorie 5/.test($('#p-ress-list').textContent)&&/Pompe-échelle 2/.test($('#p-ress-list').textContent)&&/relié à des cours/.test($('#p-ress-list').textContent),$$('#p-ress-list li').length);
 $('#p-rnom').value='Simulateur de fumée';$('#p-rtype').value='equip';$('[data-form=p-add-res]').requestSubmit();await wait(350);
 const SIM=(RS().find(r=>r.nom==='Simulateur de fumée')||{}).id;
 ok('resource added',!!SIM&&RS().length===23&&$$('#p-ress-list li').length===23);
 $('#p-rnom').value='simulateur de fumée';$('[data-form=p-add-res]').requestSubmit();await wait(250);
 ok('resource name unique',RS().length===23&&$$('.toast').some(t=>/déjà dans la liste/.test(t.textContent)));
 // dans le module : ce que chaque cours demande, pour toutes les classes
 click(navBtn('modules'));await wait(120);click($('#md-9'));await wait(150);
 ok('course resources column',/Locaux et équipements/.test($('.xm-hd.md-c').textContent)&&!!$('#mc-rs-'+C97)&&/Aucun/.test($('#mc-rs-'+C97).textContent)&&!$('.md-rs'));
 click($('#mc-rs-'+C97));await wait(80);
 ok('course resources picker',!!$('#mc-rsp-'+C97)&&$$('#mc-rsp-'+C97+' input').length===23&&/Simulateur de fumée/.test($('#mc-rsp-'+C97).textContent));
 click($('#mc-rsp-'+C97+' input[value="r-tour"]'));await wait(450);
 ok('resource set on the course',(c97().ress||[]).join()==='r-tour'&&/Multifonctionnel 5 étages/.test($('#mc-rs-'+C97).textContent),JSON.stringify(c97()));
 // la tour sert déjà au module M8 : les séances de M8 et de M9 du même jour sont en conflit
 click(navBtn('affectations'));await wait(200);
 ok('resource conflict in affectations',/conflit/i.test($('#at-open').textContent)&&$$('#main .xm-row .chip.bad').some(c=>/Conflit d’équipement/.test(c.textContent)),$('#at-open').textContent.replace(/\s+/g,' '));
 const row=$$('#main .xm-row').find(r=>[...r.querySelectorAll('.chip.bad')].some(c=>/Conflit d’équipement/.test(c.textContent))), K=row.dataset.key, xk=()=>{const [cid,xid]=K.split('_');return XS(cid).find(e=>e.id===xid);};
 click(row);await wait(150);
 ok('resource conflict in the session window',!!$('#rs-box')&&!!$('#rs-clash')&&/Multifonctionnel 5 étages/.test($('#rs-box').textContent)&&/aussi pour Classe 1\d\d \(M[89]\)/.test($('#rs-box').textContent)&&/Selon le cours du module/.test($('#rs-box').textContent),$('#rs-box').textContent.replace(/\s+/g,' ').slice(0,170));
 // pour cette séance seulement : sans la tour, plus de conflit ; puis retour à ce que demande le module
 click($('#rs-edit'));await wait(60);
 ok('session resources picker',$$('#rs-picks input').length===23&&$('#rs-picks input[value="r-tour"]').checked);
 click($('#rs-picks input[value="r-tour"]'));await wait(450);
 ok('session override saved',Array.isArray(xk().ress)&&xk().ress.length===0&&!$('#rs-clash')&&/Aucun pour cette séance/.test($('#rs-box').textContent)&&!!$('#rs-reset'),JSON.stringify(xk().ress));
 click($('#rs-reset'));await wait(450);
 ok('session back to module resources',xk().ress===undefined&&!!$('#rs-clash')&&!$('#rs-reset'),JSON.stringify(xk().ress));
 click($('#dr-close'));await wait(40);
 // on remet tout comme avant
 click(navBtn('modules'));await wait(120);click($('#md-9'));await wait(150);
 click($('#mc-rs-'+C97));await wait(80);click($('#mc-rsp-'+C97+' input[value="r-tour"]'));await wait(450);
 click($('#nav-params'));await wait(120);click($('#ps-horaire'));await wait(100);
 click($('#p-ress-list [data-act=p-del-res][data-id="'+SIM+'"]'));await wait(350);
 ok('resources cleaned up',RS().length===22&&!(c97().ress||[]).length);
 click(navBtn('affectations'));await wait(200);
 ok('no conflict left',!/conflit/i.test($('#at-open').textContent),$('#at-open').textContent.replace(/\s+/g,' '));}
// ---- import : liste d’élèves (fichier ou collage) et copie de l’horaire d’une classe ----
await DBX.doc('groupes/c998').set({nom:'Classe 998'});await wait(250);
click(navBtn('classes'));await wait(120);click($('#cl-c998'));await wait(150);
{const EL=()=>[...window.__store.entries()].filter(([k,v])=>k.startsWith('eleves/')&&v.groupe==='c998').map(([k,v])=>v);
 const FR0=window.FileReader, TXT={};window.FileReader=class{readAsText(f){setTimeout(()=>{this.result=TXT[f.name]||'';if(this.onload)this.onload();},0);}};
 const drop=(name,text)=>{TXT[name]=text.replace(/^\uFEFF/,'');const dt=new DataTransfer();dt.items.add(new File([text],name,{type:'text/csv'}));const fi=$('#m-file-c998');fi.files=dt.files;fi.dispatchEvent(new Event('change',{bubbles:true}));};
 ok('empty class shows the import form',!!$('#m-bulk-c998')&&!!$('#m-file-c998')&&!!$('#m-file-btn')&&/fichier CSV/.test($('.st-enrol').textContent));
 // un fichier CSV (titres, point-virgule, guillemets) arrive dans la zone de texte, à vérifier
 drop('liste.csv','\uFEFFN°;Prénom;Nom;Courriel\r\n1;Zoé;Lemieux;zoe@exemple.ca\r\n2;Marc-André;"Roy; Jr";\r\n');await wait(300);
 ok('file read into the list',/Zoé;Lemieux/.test($('#m-bulk-c998').value)&&$$('.toast').some(t=>/2 élèves reconnus dans liste\.csv/.test(t.textContent))&&EL().length===0,$('#m-bulk-c998').value.slice(0,60));
 $('[data-form=m-add-els]').requestSubmit();await wait(400);
 {const z=EL().find(e=>e.numero===1), m=EL().find(e=>e.numero===2);
  ok('students imported with number and e-mail',EL().length===2&&!!z&&z.nom==='Zoé Lemieux'&&z.courriel==='zoe@exemple.ca'&&!!m&&m.nom==='Marc-André Roy; Jr'&&m.courriel===undefined,JSON.stringify(EL()));}
 // une liste collée d’Excel (tabulations, sans titres) ; l’élève déjà inscrit est ignoré
 click($('#m-enrol-open'));await wait(80);
 $('#m-bulk-c998').value='3\tLéa Gagné\tlea@exemple.ca\n\nZoé Lemieux\nSimon Petit';
 $('[data-form=m-add-els]').requestSubmit();await wait(400);
 ok('pasted list, duplicate skipped',EL().length===4&&EL().some(e=>e.nom==='Léa Gagné'&&e.numero===3&&e.courriel==='lea@exemple.ca')&&EL().some(e=>e.nom==='Simon Petit'&&e.numero===undefined)&&$$('.toast').some(t=>/2 élèves inscrits · 1 déjà dans la classe/.test(t.textContent)),JSON.stringify(EL().map(e=>e.nom)));
 click($('#m-enrol-open'));await wait(80);
 drop('liste.xlsx','PK');await wait(150);
 ok('excel workbook refused with advice',$$('.toast').some(t=>/enregistrez la feuille en CSV/.test(t.textContent))&&$('#m-bulk-c998').value==='');
 window.FileReader=FR0;
 // copie de l’horaire de la classe 119, à partir du lundi 19 octobre 2026
 click($('#fi-tab-cours'));await wait(100);
 ok('copy button',!!$('#cp-open')&&!$('#cp-box'));
 click($('#cp-open'));await wait(80);
 ok('copy panel',!!$('#cp-box')&&$$('#cp-src option').length===6&&$('#cp-go').disabled&&/Choisissez la classe/.test($('#cp-info').textContent),$$('#cp-src option').length);
 pick('#cp-src','c119');await wait(80);
 {const di=$('#cp-date');di.value='2026-10-19';di.dispatchEvent(new Event('change',{bubbles:true}));}await wait(200);
 const nCopy=parseInt(($('#cp-go').textContent.match(/\d+/)||['0'])[0],10);
 ok('copy preview',nCopy>50&&!$('#cp-go').disabled&&$('#cp-date').value==='2026-10-19'&&/19 octobre 2026/.test($('#cp-info').textContent)&&/Classe 119/.test($('#cp-info').textContent)&&/fin de l’année scolaire/.test($('#cp-info').textContent),nCopy+' · '+$('#cp-info').textContent.slice(0,200));
 $('[data-form=cp-go]').requestSubmit();await wait(1500);
 {const docs=SK('cours').map(k=>window.__store.get(k)).filter(c=>c.groupe==='c998'), xs=[];for(const c of docs)for(const x of Object.values(c.seances||{}))if(x)xs.push(x);
  const dates=xs.map(x=>x.date).sort(), hol=(window.__store.get('config/ecole').conges||[]), off=ds=>hol.some(k=>ds>=k.du&&ds<=(k.au||k.du));
  const m7=docs.find(c=>c.code==='M7'), s71=m7&&Object.values(m7.seances).find(x=>x&&x.label==='7.1');
  ok('schedule copied',xs.length===nCopy&&dates[0]==='2026-10-19'&&dates.every(ds=>{const j=new Date(ds+'T12:00').getDay();return j!==0&&j!==6&&!off(ds);})&&docs.length>=20&&docs.every(c=>!c.extras),xs.length+' '+dates[0]+' '+docs.length);
  ok('copied sessions keep their course links',!!s71&&(s71.cours||[]).join()==='k1'&&s71.tags.join()==='Théorie'&&s71.minutes===360&&!xs.some(x=>(x.tags||[]).some(t=>/Ménage/.test(t)))&&m7.enseignant==='',JSON.stringify(s71||null));
  ok('copy closes its panel and is logged',!$('#cp-box')&&$$('.tbl tbody tr').length>=20&&SK('journal').some(k=>Object.values(window.__store.get(k).ev||{}).some(e=>/a copié l’horaire de Classe 119 vers Classe 998/.test(e.txt))),$$('.tbl tbody tr').length);}
 // on retire la classe d’essai, ses élèves et ses séances
 for(const k of SK('cours')) if(window.__store.get(k).groupe==='c998') await DBX.doc(k).delete();
 for(const k of SK('eleves')) if(window.__store.get(k).groupe==='c998') await DBX.doc(k).delete();
 await DBX.doc('groupes/c998').delete();await wait(300);}
// ---- notifications : la cloche (rien de plus n’est enregistré, tout se déduit des données) ----
click(navBtn('calendar'));await wait(100);
{const rows=()=>$$('#drawer .nf-row').map(r=>r.textContent);
 ok('admin bell',!!$('#nf-bell')&&!!$('#nf-n')&&parseInt($('#nf-n').textContent,10)>=2,($('#nf-n')||{}).textContent);
 click($('#nf-bell'));await wait(100);
 ok('admin notifications',/Notifications/.test($('#drawer .eyebrow').textContent)&&rows().some(t=>/Remplacement demandé/.test(t)&&/Marie Leduc/.test(t))&&rows().some(t=>/Nouvelle candidature/.test(t))&&$$('#drawer .nf-row.new').length>=2&&!$('#nf-n'),rows().length);
 click($$('#drawer .nf-row').find(r=>/Remplacement demandé/.test(r.textContent)));await wait(150);
 ok('notification opens its page',/Affectations/.test($('#heading').textContent)&&$('#at-remp').getAttribute('aria-pressed')==='true'&&$('#drawer').hidden);
 click($('#nf-bell'));await wait(80);
 ok('notifications seen',/Tout est vu/.test($('#dr-title').textContent)&&!$('#drawer .nf-row.new')&&$$('#drawer .nf-row').length>=2);
 click($('#dr-close'));await wait(40);
 // une séance annulée : l’enseignant qui la donnait et la classe sont prévenus
 click(navBtn('calendar'));await wait(100);click($('#w-next'));await wait(120);
 const KA='k120-m09_a20261013am_2026-10-13', TG='2026-10-13@a20261013am';
 click($('.cc[data-key="'+KA+'"]'));await wait(80);click($('[data-act=s-cancel]'));await wait(250);click($('#dr-close'));await wait(40);
 const mk=window.__store.get('cours/k120-m09').annule||{};
 ok('cancellation is stamped',!!mk[TG]&&/^20\d\d-/.test(mk[TG].le)&&window.__store.get('cours/k120-m09').annulees.includes(TG),JSON.stringify(mk));
 click($('[data-role=teacher]'));await wait(150);click(navBtn('calendar'));await wait(80);
 ok('teacher bell',!!$('#nf-n'),($('#nf-n')||{}).textContent);
 click($('#nf-bell'));await wait(100);
 ok('teacher notified of cancelled session',rows().some(t=>/Séance annulée/.test(t)&&/Classe 120/.test(t)&&/M9/.test(t)),rows().join(' | ').slice(0,200));
 click($$('#drawer .nf-row').find(r=>/Séance annulée/.test(r.textContent)));await wait(200);
 ok('cancelled session opens',!$('#drawer').hidden&&/annulée/.test($('#drawer').textContent)&&/Matières dangereuses/.test($('#drawer').textContent),$('#drawer').textContent.slice(0,80));
 click($('#dr-close'));await wait(40);
 click($('[data-role=student]'));await wait(150);await eleve('el-120-01');
 ok('class notified of cancelled session',/cours annulé/.test(eq('[data-vue=horaire]').textContent),eq('[data-vue=horaire]').textContent);
 await eleve('el-119-01');
 // une fois la séance rétablie, la notification disparaît
 click($('[data-role=admin]'));await wait(150);click(navBtn('calendar'));await wait(80);
 click($('.cc[data-key="'+KA+'"]'));await wait(80);click($('[data-act=s-cancel]'));await wait(250);click($('#dr-close'));await wait(40);
 click($('[data-role=teacher]'));await wait(150);click(navBtn('calendar'));await wait(80);click($('#nf-bell'));await wait(100);
 ok('restored session leaves the bell',!rows().some(t=>/Séance annulée/.test(t)&&/Classe 120/.test(t))&&!(window.__store.get('cours/k120-m09').annule||{})[TG]&&!window.__store.get('cours/k120-m09').annulees.includes(TG));
 click($('#dr-close'));await wait(40);click($('[data-role=admin]'));await wait(120);click(navBtn('calendar'));await wait(80);if($('#w-today')){click($('#w-today'));await wait(100);}}
// ---- historique : qui a fait quoi, et quand (un document par mois, une entrée par action) ----
click(navBtn('historique'));await wait(250);
{const rows=()=>$$('#main .xm-jr.xm-row').map(r=>r.textContent.replace(/\s+/g,' '));
 const J=()=>{const out=[];for(const k of SK('journal'))for(const e of Object.values(window.__store.get(k).ev||{}))out.push(e);return out;};
 ok('history page',/Historique/.test($('#heading').textContent)&&rows().length>=10&&['#jr-d','#jr-c','#jr-p','#jr-r','#jr-q','#jr-csv','#jr-echecs'].every(s=>!!$(s)),rows().length);
 ok('history: cancel and restore',rows().some(t=>/a annulé la séance/.test(t)&&/M9/.test(t)&&/Classe 120/.test(t))&&rows().some(t=>/a rétabli la séance/.test(t))&&rows().every(t=>/\d\d h \d\d/.test(t)),rows()[0]);
 ok('history: affectations',J().some(e=>e.cat==='aff'&&/a postulé/.test(e.txt))&&J().some(e=>/a approuvé la candidature de Vincent Tremblay/.test(e.txt))&&J().some(e=>/a demandé un remplacement/.test(e.txt)&&!!e.obj)&&J().some(e=>/a retiré Vincent Tremblay/.test(e.txt)),J().filter(e=>e.cat==='aff').map(e=>e.txt).join(' | '));
 ok('history: the reason for a replacement is never written',!/Garde en caserne/.test(JSON.stringify(J())));
 ok('history: modules',J().some(e=>e.cat==='module'&&/a créé le module M26/.test(e.txt))&&J().some(e=>/a ajouté le cours 26\.1 au module M26/.test(e.txt))&&J().some(e=>/a retiré le cours 26\.1 du module M26/.test(e.txt))&&J().some(e=>/a supprimé le module M26/.test(e.txt))&&J().some(e=>/a ajouté la séance/.test(e.txt)&&/Classe 999/.test(e.obj))&&J().some(e=>/a supprimé la séance/.test(e.txt)),J().filter(e=>e.cat==='module').map(e=>e.txt).join(' | '));
 ok('history: one document per person and day',SK('journal').length>=1&&SK('journal').every(k=>/^journal\/\d{4}-\d\d-\d\d_.+$/.test(k)&&window.__store.get(k).jour===k.slice(8,18)&&!!window.__store.get(k).uid)&&J().length>=15&&J().every(e=>/^20\d\d-/.test(e.le)&&e.par==='Thierry Mayrand'&&!!e.cat),SK('journal').join()+' '+J().length);
 // chaque écriture dans la base s’inscrit toute seule, avec ce qui a changé (avant → après)
 ok('history: every write is logged with its changes',J().some(e=>e.op&&e.col==='cours'&&/« .+ »/.test(e.txt)&&(e.ch||[]).length>0&&e.ch.every(c=>'k' in c&&'a' in c&&'b' in c))&&J().some(e=>e.op==='set'&&/a créé/.test(e.txt)),J().filter(e=>e.op).slice(0,3).map(e=>e.txt+' '+e.obj).join(' | '));
 const pick=async(id,v)=>{const s=$(id);s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));await wait(80);};
 await pick('#jr-c','aff');
 ok('history filter',rows().length>=4&&rows().every(t=>/Affectations/.test(t)),rows().length);
 await pick('#jr-c','');await pick('#jr-r','student');
 ok('history: role filter',rows().every(t=>/Élève/.test(t)),rows().length);
 await pick('#jr-r','');
 // les échecs : une erreur dans la page, une écriture refusée
 jrErr('Erreur de test','app.js',12);
 await wait(300);click($('#jr-echecs'));await wait(100);
 ok('history: failures',rows().length>=1&&rows().every(t=>/Échec/.test(t))&&rows().some(t=>/erreur dans la page/.test(t)&&/Erreur de test/.test(t)),rows().length);
 click($('#jr-echecs'));await wait(60);
 {const r=jrCSV();ok('history: CSV export',r.n>=15&&/^historique-\d{4}-\d\d-\d\d\.csv$/.test(r.name)&&/Personne;Rôle;Catégorie;Action;Objet;Changements/.test(r.text),r.n);}typeIn('#jr-q','rétabli');await wait(150);
 ok('history search',rows().length>=1&&rows().every(t=>/rétabli/.test(t))&&$('#jr-q').value==='rétabli',rows().length);
 typeIn('#jr-q','');await wait(100);
 // une ligne ouvre la séance concernée
 click($$('#main .xm-jr.xm-row.go').find(r=>/a annulé la séance/.test(r.textContent)&&/Classe 120/.test(r.textContent)));await wait(150);
 ok('history row opens the session',!$('#drawer').hidden&&/Matières dangereuses/.test($('#drawer').textContent));
 click($('#dr-close'));await wait(40);}
// ---- nouveautés : sous Paramètres, pour l’administration ----
{const nav=$$('#nav button').map(b=>b.id);ok('news under params',nav[nav.length-1]==='nav-nouveautes'&&nav[nav.length-2]==='nav-params'&&!!$('#nav-n'),nav.slice(-2).join(','));}
click(navBtn('nouveautes'));await wait(150);
ok('news page',/Nouveautés/.test($('#heading').textContent)&&$$('#main .nv-list').length===5&&$$('#main .nv-row').length>=5&&/Depuis votre dernière visite/.test($('#main').textContent)&&!$('#nav-n'),$$('#main .nv-row').length);
// un bloc par push : numéro, titre du push, date, identifiant avec un lien vers GitHub
{const h=$$('#main .nv-push'), n=h.map(x=>+x.querySelector('.nv-num').textContent), ls=$$('#main .nv-push a');
 ok('news by push',$('#nv-v-push').getAttribute('aria-pressed')==='true'&&h.length===5&&n[0]>=32&&n.every((x,i)=>i===0||x===n[i-1]-1)&&ls.length===5&&ls.every(l=>l.target==='_blank'&&/github\.com\/leocyfo\/caserne-ecole\/(commit\/[0-9a-f]{7}|commits\/main)$/.test(l.href))&&ls.filter(l=>/\/commit\//.test(l.href)).length>=4&&h.every(x=>/20\d\d · push/.test(x.textContent))&&/pushes précédents/.test($('#nv-more').textContent),n.join(','));}
click($('#nv-f-fix'));await wait(60);
ok('news filter',$$('#main .nv-row').length>3&&$$('#main .nv-row>.chip').every(c=>c.textContent==='Correction'),$$('#main .nv-row').length);
click($('#nv-f-all'));await wait(60);click($('#nv-more'));await wait(60);
ok('news older',$$('#main .nv-list').length>=32&&!$('#nv-more')&&/Mise en service/.test($('#main').textContent)&&!!$('#main .nv-push a[href$="/commit/12976b2"]')&&/13 octobre 2026/.test($('#main .nv-push a[href$="/commit/12976b2"]').closest('.nv-push').textContent)&&/Modules : cours, examens et chargé de cours/.test($('#main').textContent)&&$$('#main .nv-push').every(x=>x.querySelector('.nv-pt b').textContent.length>5)&&$$('#main .nv-list').every(x=>x.querySelectorAll('.nv-row').length>=1),$$('#main .nv-list').length);
// les mêmes changements regroupés par date : les pushes d’un même jour sont réunis
{const rows=$$('#main .nv-row').length;click($('#nv-v-date'));await wait(80);
 ok('news by date',$('#nv-v-date').getAttribute('aria-pressed')==='true'&&!$('#main .nv-push')&&$$('#main .nv-list').length>=5&&$$('#main .nv-list').length<12&&$$('#main .nv-row').length===rows&&$$('#main .nv-hd').some(h=>/pushes/.test(h.textContent)),$$('#main .nv-list').length+' '+$$('#main .nv-row').length+'/'+rows);
 click($('#nv-v-push'));await wait(80);}
click($('#main .nv-row [data-act=nav][data-page=modules]'));await wait(120);
ok('news opens page',/Modules/.test($('#heading').textContent));
click(navBtn('nouveautes'));await wait(120);
ok('news seen',!/Depuis votre dernière visite/.test($('#main').textContent)&&!$('#nav-n'));
// calendrier scolaire
click(navBtn('annee'));await wait(50);
ok('year noel',/Congé de Noël/.test($('#main').textContent)&&/15 juin 2027/.test($('#main').textContent));
ok('year without exam list',!!$('#yr-exams')&&/examens à venir/.test($('#yr-exams').textContent)&&$$('#main .tl li').length<14&&/Année écoulée/.test($('#main').textContent),$$('#main .tl li').length);
// personnel
click(navBtn('personnel'));await wait(50);
ok('10 staff',$$('#main tbody tr').length===10&&/Marie Leduc/.test($('#main').textContent)&&/Instructeur/.test($('#main').textContent)&&/Séances cette semaine/.test($('#main thead').textContent));
// heures enseignées : par enseignant et par mois, avec export pour la paie
click($('#st-heures'));await wait(120);
{const tr=$$('#hr-tbl tbody tr'), ml=tr.find(r=>/Marie Leduc/.test(r.textContent)), months=$$('#hr-tbl thead .hr-m').length;
 ok('hours table',tr.length>=9&&months>=3&&!!ml&&/\d/.test(ml.querySelector('td:last-child').textContent)&&$('#hm-2026-10').getAttribute('aria-pressed')==='true'&&/octobre 2026/.test($('.summary').textContent)&&/Exporter octobre/.test($('#hr-export').textContent)&&/Total/.test($('#hr-tbl .hr-tot').textContent),tr.length+' '+months);
 const u0=window.claude.use;window.__saved=null;window.claude.use=async n=>n==='downloads'?{save:async o=>{window.__saved=o;}}:u0(n);
 click($('#hr-export'));await wait(250);
 const txt=(window.__saved||{}).data||'';
 ok('hours export',(window.__saved||{}).filename==='heures-2026-10.csv'&&/Enseignant;Fonction;Séances;Heures/.test(txt)&&/Marie Leduc;Enseignant;\d+;[\d,]+/.test(txt)&&/;2026-10-0\d;Classe 1\d\d;M\d+ /.test(txt)&&!/2026-09-/.test(txt)&&$$('.toast').some(t=>/heures-2026-10\.csv/.test(t.textContent)),txt.slice(0,200));
 click($('#hm-all'));await wait(80);click($('#hr-export'));await wait(250);
 ok('hours export year',/^heures-2026.2027\.csv$/.test((window.__saved||{}).filename||'')&&/2026-09-/.test((window.__saved||{}).data||'')&&/depuis la rentrée/.test($('.summary').textContent),(window.__saved||{}).filename);
 window.claude.use=u0;}
click($('#st-liste'));await wait(80);
// présences (dans les classes)
ok('no presences menu',!$('#nav-presences'));
click(navBtn('classes'));await wait(150);
ok('att cards',$$('.cl-row').length===5&&!$('.att-card')&&/%/.test($('#cl-c119 .cl-rate').textContent),$('#cl-c119 .cl-rate').textContent);
click($('#cl-c119'));await wait(100);
ok('att class fiche',/Classe 119/.test($('#fi-name').textContent)&&$$('.fiche-tabs button').length===5&&$$('.st-row').length===12&&$$('.fh-stats>div').length===5&&/Présence/.test($('.fh-stats').textContent));
click($('#fi-tab-rattraper'));await wait(60);
ok('att to catch up',$$('.fiche-body [data-act=open-att]').length>0||/Toutes les présences/.test($('.fiche-body').textContent));
click($('#pp-annee'));await wait(100);
ok('att period in fiche',$('#pp-annee').getAttribute('aria-pressed')==='true'&&!!$('#fi-name'));
click($('#fi-back'));await wait(100);
ok('att back',$$('.cl-row').length===5);
/* ABS */
click(navBtn('personnel'));await wait(60);
click($('#pt-personnel'));await wait(60);
click($('#sp-e-mleduc-A'));await wait(30);
click($('[data-act=sp-save]'));await wait(150);
{const _d=new Date();if(_d.getDay()===6)_d.setDate(_d.getDate()-1);else if(_d.getDay()===0)_d.setDate(_d.getDate()-2);const _k='profs-absents/'+_d.getFullYear()+'-'+String(_d.getMonth()+1).padStart(2,'0')+'-'+String(_d.getDate()).padStart(2,'0');ok('prof absent saved',(window.__store.get(_k)||{ids:[]}).ids.includes('e-mleduc'),_k+' '+JSON.stringify(window.__store.get(_k)));}
click(navBtn('calendar'));await wait(60);
ok('prof absent badge in week',$$('#main .week .cc.has-badge .cc-badge').some(x=>x.textContent==='Enseignant absent'));
// enseignant
click($('[data-role=teacher]'));await wait(80);click(navBtn('calendar'));await wait(80);
ok('teacher board',$$('#main .week button.cc').length>0,$$('#main .week button.cc').length);
click($('[data-role=student]'));await wait(150);await eleve('el-119-01');await onglet('accueil');
ok('student board',eqq('#vue .cc').length>0&&!!eq('#apercu')&&!eq('#apercu').hidden,eqq('#vue .cc').length);
/* DEMO */
{const st=document.createElement('style');st.textContent='.demo,.demo.is-hidden{transition:none!important}';document.head.appendChild(st);}
click($('[data-role=admin]'));await wait(80);click(navBtn('calendar'));await wait(80);
/* CTL */
ok('one-row toolbar',!$('.ctl-bottom')&&!$('.keys')&&!$('#heading p')&&!$('.saved'));
{const mid=e=>{const r=e.getBoundingClientRect();return r.top+r.height/2;}, h=$('#heading #w-prev'), t=$('#heading .pg-tabs'), parts=[$('#heading #fm-g'),$('#heading #sz-c'),$('#heading #new-course')];
 ok('title, tabs and bell on one line, toolbar on the next',parts.every(Boolean)&&mid(h)>mid(t)+10&&[$('#heading h1'),$('#heading #nf-bell')].every(x=>Math.abs(mid(x)-mid(t))<8)&&parts.every(p=>Math.abs(mid(p)-mid(h))<8)&&!$('#main .ctl'),parts.map(p=>p?Math.round(mid(p)):'-').join(',')+' / '+Math.round(mid(h)));}
// impression de l’horaire de la semaine et de la feuille de présences
{const p0=window.print;let got='';window.print=()=>{got=$('#print-root').innerHTML;window.dispatchEvent(new Event('beforeprint'));window.dispatchEvent(new Event('afterprint'));};
 const pages=()=>(got.match(/class="pr-page[ "]/g)||[]).length;
 click($('#pr-open'));await wait(80);
 ok('print drawer',/Imprimer/.test($('#drawer .eyebrow').textContent)&&!!$('#pr-week')&&$$('#pr-who option').length>=14&&!!$('#pr-horaire')&&!!$('#pr-feuille'),$$('#pr-who option').length);
 pick0('#pr-who','');await wait(60);
 // toutes les classes sur une seule page, une classe par ligne ; rien n’y dépend de la couleur
 const doc=()=>{const b=document.createElement('div');b.innerHTML=got;return b;};
 ok('print: the first button is the page of all the classes',(($('#drawer .pr-btns .primary')||{}).id)==='pr-ensemble',(($('#drawer .pr-btns .primary')||{}).id));
 got='';click($('#pr-ensemble'));await wait(500);
 {const b=doc(), l=[...b.querySelectorAll('.pr-all tbody tr')].map(r=>r.querySelector('th').textContent), ex=b.querySelector('.pr-s.ex');
  ok('print: all the classes on one page',pages()===1&&l.length===groups().length&&l[0]==='Classe 119'&&/Horaire · Toutes les classes/.test(got),pages()+' / '+l.join(','));
  ok('print: every session of the week is on it',b.querySelectorAll('.pr-all .pr-s').length===weekItemsOf(parse($('#pr-week').value)).filter(s=>groups().some(g=>g.id===s.grp)&&!offDay(s.date)).length,b.querySelectorAll('.pr-all .pr-s').length);
  ok('print: an exam is written, not only coloured',!!ex&&/Examen/.test((ex.querySelector('.pr-k')||{}).textContent||'')&&/\.pr-s\.ex\{border:2px solid/.test(got),ex?ex.textContent.slice(0,80):'-');
  ok('print: the cleaning duty is written',[...b.querySelectorAll('.pr-ch')].some(x=>/Corvée de ménage/.test(x.textContent)),b.querySelectorAll('.pr-ch').length);}
 got='';click($('#pr-horaire'));await wait(500);
 ok('print: a full day is written on the sheet',[...doc().querySelectorAll('.pr-s')].some(x=>/Toute la journée/.test(x.textContent)));
 {const w0=$('#pr-week').value;click($('#pr-wn'));await wait(60);const w1=$('#pr-week').value, foc=document.activeElement.id;click($('#pr-wp'));await wait(60);
  ok('print: the arrows change the week',w1===iso(addDays(parse(w0),7))&&$('#pr-week').value===w0,[w0,w1,foc].join(' '));}
 got='';click($('#pr-horaire'));await wait(500);
 ok('print week: one page per class',pages()===5&&/Horaire · Classe 119/.test(got)&&/Horaire · Classe 123/.test(got)&&/Avant-midi/.test(got)&&/Après-midi/.test(got)&&/<b>M\d+ /.test(got)&&/@page\{size:letter landscape/.test(got),pages());
 pick0('#pr-who','e:e-mleduc');await wait(60);got='';
 click($('#pr-horaire'));await wait(500);
 ok('print week of a teacher',pages()===1&&/Horaire · Marie Leduc/.test(got)&&/M9 /.test(got)&&/Classe 1\d\d/.test(got),pages());
 ok('print: no page of all the classes for one teacher',!$('#pr-ensemble'));
 pick0('#pr-who','g:c119');await wait(60);got='';
 click($('#pr-feuille'));await wait(500);
 ok('print attendance sheet',pages()===1&&/Feuille de présences · Classe 119/.test(got)&&(got.match(/<td class="nm">/g)||[]).length===12&&/Signature de l’enseignant/.test(got)&&/<td class="c">P<\/td>/.test(got)&&!/Accueil/.test(got),(got.match(/<td class="nm">/g)||[]).length);
 {const b=doc(), n=b.querySelectorAll('.pr-att thead th.c').length;
  ok('print attendance: a place to sign under each session',n>0&&b.querySelectorAll('.pr-sg td.c').length===n,n);
  ok('print attendance: the module and teacher are over each column',[...b.querySelectorAll('.pr-att thead th.c')].every(x=>/M\d+ /.test(x.textContent)));}
 // la semaine choisie est ramenée au lundi
 {const w=$('#pr-week');w.value='2026-10-22';w.dispatchEvent(new Event('change',{bubbles:true}));}await wait(60);
 ok('print week snaps to monday',$('#pr-week').value==='2026-10-19'&&/19 au 23 octobre 2026/.test($('#dr-title').textContent),$('#pr-week').value);
 // sans fenêtre d’impression (page intégrée dans une autre) : la feuille est remise en fichier
 const u0=window.claude.use;window.__saved=null;window.claude.use=async n=>n==='downloads'?{save:async o=>{window.__saved=o;}}:u0(n);window.print=()=>{};
 click($('#pr-horaire'));await wait(700);
 ok('print falls back to a file',(window.__saved||{}).filename==='horaire-2026-10-19.html'&&/^<!doctype html>/.test((window.__saved||{}).data||'')&&/Horaire · Classe 119/.test((window.__saved||{}).data||'')&&$('#print-root').innerHTML==='',(window.__saved||{}).filename);
 window.claude.use=u0;window.print=p0;click($('#dr-close'));await wait(40);}
ok('late pill',!!$('#late-pill')&&/en retard/.test($('#late-pill').textContent));
ok('demo hide button',!!$('#demo-hide')&&!$('#demo').classList.contains('is-hidden')&&!$('#demo-show'));
click($('#demo-hide'));await wait(400);
ok('demo hidden',$('#demo').classList.contains('is-hidden')&&$('#demo').inert&&$('#demo').getBoundingClientRect().height<2&&!!$('#demo-show')&&document.activeElement===$('#demo-show'),Math.round($('#demo').getBoundingClientRect().height));
ok('demo pref saved',/"demoHidden":true/.test(localStorage.getItem(Object.keys(localStorage).find(k=>/"demoHidden"/.test(localStorage.getItem(k)))||'')||''));
click(navBtn('classes'));await wait(60);
ok('demo stays hidden on other page',$('#demo').classList.contains('is-hidden')&&!!$('#demo-show'));
click($('#demo-show'));await wait(400);
ok('demo shown again',!$('#demo').classList.contains('is-hidden')&&!$('#demo').inert&&$('#demo').getBoundingClientRect().height>60&&!$('#demo-show')&&document.activeElement===$('#demo-hide'));
click(navBtn('calendar'));await wait(60);
/* ANCHOR */
{const top=id=>document.getElementById('pick-'+id).closest('.wk-class').getBoundingClientRect().top;
window.scrollTo(0,0);await wait(30);
const y0=top('c123');window.scrollBy(0,y0-420);await wait(30);
const t0=top('c123'), s0=window.scrollY;
click($('#pick-c123'));await wait(150);
ok('isolate 123',$$('#main .wk-class').length===1&&!!$('#class-token'));
click($('#pick-c123'));await wait(150);
ok('back to 123 by row',$$('#main .wk-class').length===5&&Math.abs(top('c123')-t0)<2&&window.scrollY>200,Math.round(t0)+' -> '+Math.round(top('c123'))+' scrollY '+Math.round(s0)+'/'+Math.round(window.scrollY));
click($('#pick-c123'));await wait(150);
window.scrollTo(0,0);await wait(30);
click($('#tok-clear'));await wait(150);
ok('back to 123 by token',$$('#main .wk-class').length===5&&Math.abs(top('c123')-t0)<2,Math.round(t0)+' -> '+Math.round(top('c123')));
window.scrollTo(0,0);await wait(30);}
/* JOUR */
click($('#vw-jour'));await wait(150);
ok('day view',!!$('.day-board')&&$$('.day-board .wk-day').length===5&&$$('.day-board .wk-class').length===1&&$('#vw-jour').getAttribute('aria-pressed')==='true');
for(let i=0;i<6&&!/6 oct/.test($('.day-head').textContent);i++){click($('#w-prev'));await wait(80);}
ok('day view tuesday',/mardi/i.test($('.day-head').textContent)&&$$('.day-board .wk-cell.chore').length>=1&&$$('.day-board .cc').length>=5,$('.day-head').textContent+' / '+$$('.day-board .cc').length);
ok('day view no drag',!$('.day-board .cc[data-drag]'));
click($('#dpick-c119'));await wait(100);
ok('day view isolate',$$('.day-board .wk-day').length===1&&/Toutes/.test($('.day-board .wk-day').textContent));
click($('#dpick-c119'));await wait(100);
click($('#w-next'));await wait(80);
ok('day view next',/mercredi/i.test($('.day-head').textContent)&&$$('.day-board .wk-day').length===5);
click($('#vw-semaine'));await wait(150);
ok('back to week',!$('.day-board')&&$$('#main .week .wk-day').length===5);
/* PRINCIPAL */
click(navBtn('classes'));await wait(120);
ok('principal select',$('#m-pr-c119').value==='e-mleduc'&&$('#m-pr-c121').value==='e-sgagnon');
{const s=$('#m-pr-c121');s.value='e-proy';s.dispatchEvent(new Event('change',{bubbles:true}));}await wait(250);
ok('principal saved',window.__store.get('groupes/c121').principal==='e-proy');
{const s=$('#m-pr-c121');s.value='e-sgagnon';s.dispatchEvent(new Event('change',{bubbles:true}));}await wait(250);
click(navBtn('calendar'));await wait(120);
ok('principal on board',/M\. Leduc/.test($('#pick-c119').textContent)&&/S\. Gagnon/.test($('#pick-c121').textContent));
click(navBtn('personnel'));await wait(120);
ok('principal in staff list',/Principal · 119/.test($('#main').textContent));
click($$('#main tbody .link').find(x=>/Marie Leduc/.test(x.textContent)));await wait(100);
ok('principal on staff fiche',/Enseignant principal · Classe 119/.test($('.fiche-head').textContent)&&!/Classe 122/.test($('.fiche-head').textContent));
click($('#fi-back'));await wait(80);
click(navBtn('eleves'));await wait(120);
click($('#main tr.row-link[data-id="el-119-01"]'));await wait(100);
ok('student fiche stays short',!/Enseignant principal/.test($('#main').textContent)&&!!$('.dos'));
click($('#fi-back'));await wait(80);
click(navBtn('calendar'));await wait(120);
/* MENAGE */
{const am=$('.cc[data-key="k119-m08_a20261006am_2026-10-06"]');
ok('chore fills the day',$('.wk-cell[data-date="2026-10-06"][data-grp="c119"]').classList.contains('chore')&&getComputedStyle($('.wk-cell[data-date="2026-10-06"][data-grp="c119"] .cell-chore')).backgroundColor==='rgb(255, 224, 138)'&&!$('.wk-cell[data-date="2026-10-07"][data-grp="c119"]').classList.contains('chore'));
ok('chore once per class-day',$('.wk-cell[data-date="2026-10-06"][data-grp="c119"]').querySelectorAll('.cell-chore').length===1&&/toute la journée/.test($('.wk-cell[data-date="2026-10-06"][data-grp="c119"]').querySelector('.cell-chore').textContent)&&!!am&&!am.querySelector('.cc-chore-pill')&&!$$('#main .cc-flag').some(x=>/Ménage/.test(x.textContent)));}
click($('#sz-c'));await wait(400);
{const lum=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4;});return .2126*v[0]+.7152*v[1]+.0722*v[2];}, en=$('.lang-sw [data-lang=en]');ok('EN readable in the menu',!!en&&(lum(getComputedStyle(en).color)+.05)/(lum(getComputedStyle($('.sidebar')).backgroundColor)+.05)>=4.5&&getComputedStyle(en.parentElement).backgroundColor==='rgba(0, 0, 0, 0)');}
{const bad=[];for(const s of weekItems()){if(s.kind!=='cours'||isActivity(s.c)||tagsOf(s).includes('Examen'))continue;const e=$$('#main .cc').find(x=>x.dataset.key===s.key);if(e&&!e.classList.contains(tone(s.c)))bad.push(s.key);}ok('one colour per module in the calendar',!bad.length,bad.join(','));}
{const c=$('#main .week.compact .cell-chore');ok('chore band compact',!!c&&c.getBoundingClientRect().height>0&&c.getBoundingClientRect().height<40);}
{const c=$('.cc[data-key="k119-m08_a20261006am_2026-10-06"]');ok('compact shows moment + kind',!!c&&c.querySelector('.cc-time').textContent==='Toute la journée'&&getComputedStyle(c.querySelector('.cc-kind')).display!=='none'&&/Théorie/.test(c.querySelector('.cc-kind').textContent));}
click($('#sz-d'));await wait(400);
click($('.cc[data-key="k119-m08_a20261006am_2026-10-06"]'));await wait(80);
ok('chore checkbox',!!$('#sb-menage')&&$('#sb-menage').checked);
ok('session summary',/Olivier Bouchard/.test($('#af-box').textContent)&&!/Enseignant/.test($('.sb-facts').textContent)&&$('.sb-facts').textContent.includes('9 / 12')&&/8\.1 et 8\.2/.test($('.sb-facts').textContent)&&/Théorie/.test($('.sb-chips').textContent)&&/Modifier cette séance/.test($('.sess-box').textContent)&&!/ce cours/.test($('#drawer').textContent));
const xam=()=>XS('k119-m08').find(x=>x.id==='a20261006am');
click($('#sb-menage'));await wait(250);
ok('chore removed for the day',!xam().tags.includes('Ménage')&&xam().tags.includes('Théorie')&&!(window.__store.get('groupes/c119').menage||[]).includes('2026-10-06')&&!$('.wk-cell[data-date="2026-10-06"][data-grp="c119"]').querySelector('.cell-chore'),JSON.stringify(xam().tags));
click($('#sb-menage'));await wait(250);
ok('chore added for the day',(window.__store.get('groupes/c119').menage||[]).includes('2026-10-06')&&$('.wk-cell[data-date="2026-10-06"][data-grp="c119"]').querySelectorAll('.cell-chore').length===1&&/toute la journée/.test($('#sb-menage').closest('label').textContent),JSON.stringify(window.__store.get('groupes/c119').menage));
click($('#dr-close'));await wait(60);
click($('[data-role=teacher]'));await wait(100);click(navBtn('calendar'));await wait(80);
{const c=$('#main .week .cc-chore-pill');ok('teacher sees chore',!!c);
if(c){click(c.closest('.cc'));await wait(100);ok('chore note in attendance',!!$('#drawer .chore-note')&&/Corvée de ménage/.test($('#drawer .chore-note').textContent));click($('#dr-close'));await wait(60);}}
click($('[data-role=student]'));await wait(150);await eleve('el-119-01');await onglet('horaire');
ok('student sees chore',eqq('#vue .cc').some(c=>/Corvée de ménage/.test(c.textContent)));
click($('[data-role=admin]'));await wait(100);click(navBtn('calendar'));await wait(80);
/* COMPTES */
click(navBtn('comptes'));await wait(200);
ok('accounts page',/Comptes/.test($('#heading').textContent)&&$$('#main .tbl tbody tr').length===8,$$('#main .tbl tbody tr').length);
ok('how-to folded once accounts exist',!!$('#ac-how')&&!$('#ac-how').open&&/Créez son compte/.test($('#ac-how').textContent));
{const lk=new Set(S.data.comptes.map(a=>a.ref)), n=S.data.eleves.filter(e=>!lk.has(e.id)).length;
 ok('people without an account counted',$('#ac-sans-e b').textContent===String(n)&&!!$('#ac-sans-t'),n);
 click($('#ac-sans-e'));await wait(80);ok('people without an account listed',$$('#ac-sans-l li').length===n&&$('#ac-sans-e').getAttribute('aria-expanded')==='true');
 const b=$('#ac-sans-l [data-act=ac-relier]'), ref=b.dataset.ref;click(b);await wait(150);
 ok('a name opens the account form with its record',!!$('#ac-form')&&$('#ac-ref').value===ref&&$('#ac-role-student').getAttribute('aria-pressed')==='true');
 click($('#dr-close'));await wait(80);click($('#ac-sans-e'));await wait(60);ok('list folds back',!$('#ac-sans-l'));}
click($('#acf-student'));await wait(60);
ok('accounts filter',$$('#main .tbl tbody tr').length===4);
click($('#acf-all'));await wait(60);
click($('#ac-new'));await wait(200);
ok('peers listed',!!$('#pk-u3')&&/Léo Gagnon/.test($('#pk-u3').textContent)&&/\(vous\)/.test(($('#pk-u1')||{}).textContent||''));
click($('#pk-u3'));await wait(60);
ok('person picked',/Léo Gagnon/.test($('#ac-person').textContent));
click($('#ac-save'));await wait(80);
ok('needs fiche',/fiche de l’élève/.test(($('#drawer .form-err')||{}).textContent||''));
{const s=$('#ac-ref');s.value='el-119-05';s.dispatchEvent(new Event('change',{bubbles:true}));}await wait(60);
click($('#ac-save'));await wait(250);
{const c3=window.__store.get('comptes/u3');ok('student account saved',!!c3&&c3.role==='student'&&c3.ref==='el-119-05'&&c3.fiche&&c3.fiche.groupe==='c119'&&!!c3.fiche.nom&&!$('#drawer:not([hidden])'),JSON.stringify(c3));}
click($('#ac-new'));await wait(150);
{const q=$('#ac-q');q.focus();q.value='Julie';q.dispatchEvent(new Event('input',{bubbles:true}));}await wait(150);
ok('search finds',!!$('#pk-u2')&&$('#ac-q').value==='Julie');
click($('#pk-u2'));await wait(60);
click($('#ac-role-teacher'));await wait(60);
{const s=$('#ac-ref');s.value='e-proy';s.dispatchEvent(new Event('change',{bubbles:true}));}await wait(60);
click($('#ac-save'));await wait(250);
ok('teacher account saved',(window.__store.get('comptes/u2')||{}).role==='teacher'&&window.__store.get('comptes/u2').ref==='e-proy');
ok('accounts table grows',$$('#main .tbl tbody tr').length===10&&/Julie Tremblay/.test($('#main .tbl').textContent));
// la fiche suit les modifications du dossier
click(navBtn('eleves'));await wait(150);
click($('[data-act=student][data-id="el-119-05"]'));await wait(100);click($('#fi-edit'));await wait(80);
{const i=$('#st-nom');i.value='Florence Morin-Test';i.dispatchEvent(new Event('input',{bubbles:true}));}
click($('#drawer button.primary[type=submit]'));await wait(300);
ok('fiche synced',window.__store.get('comptes/u3').fiche.nom==='Florence Morin-Test',window.__store.get('comptes/u3').fiche.nom);
// profils
click($('#person-btn'));await wait(150);
ok('admin profile',/Mon profil/.test($('#heading').textContent)&&/Thierry Mayrand/.test($('#pf-name').textContent)&&/Gérer les comptes/.test($('#main').textContent));
click($('[data-role=teacher]'));await wait(120);click(navBtn('calendar'));await wait(80);
click(navBtn('profil'));await wait(150);
ok('teacher profile preview',!!$('#pf-who')&&/Mes classes/.test($('#main').textContent)&&/aperçu/.test($('#person').textContent),$('#pf-name').textContent);
{const s=$('#pf-who');s.value='e-proy';s.dispatchEvent(new Event('change',{bubbles:true}));}await wait(150);
ok('teacher profile switch',/Philippe Roy/.test($('#pf-name').textContent)&&/Philippe Roy/.test($('#person').textContent));
click($('[data-role=student]'));await wait(150);await eleve('el-119-01');await onglet('moi');
ok('student profile preview',/Classe 119/.test(eq('#vue .ident').textContent)&&!!eq('#ap-eleve'));
click($('[data-role=admin]'));await wait(120);click(navBtn('calendar'));await wait(80);
// suppression
click(navBtn('comptes'));await wait(150);
click($('#ac-edit-u2'));await wait(120);
click($('#ac-del'));await wait(60);click($('#ac-del-yes'));await wait(250);
ok('account deleted',!window.__store.get('comptes/u2')&&$$('#main .tbl tbody tr').length===9);
/* entrées réunies : leurs pages sont des onglets à côté du titre */
{click(navBtn('modules'));await wait(150);
 ok('modules and exams together',$('#nav-modules').getAttribute('aria-current')==='page'&&$('#tab-modules').getAttribute('aria-pressed')==='true'&&!!$('#tab-examens')&&/Modules et examens/.test($('#heading h1').textContent)&&/Ressources/.test($('#nav-modules').closest('li').previousElementSibling.textContent));
 click($('#tab-examens'));await wait(150);
 ok('exams tab keeps the menu entry',$('#nav-modules').getAttribute('aria-current')==='page'&&$('#tab-examens').getAttribute('aria-pressed')==='true'&&!!$('#main .xm-hd.xm-up')&&!!$('[data-act=new-exam]'));
 click(navBtn('eleves'));await wait(150);click($('#tab-personnel'));await wait(150);
 ok('students and staff together',$('#nav-eleves').getAttribute('aria-current')==='page'&&/Élèves et personnel/.test($('#heading h1').textContent)&&$('#tab-personnel').getAttribute('aria-pressed')==='true');
 click(navBtn('calendar'));await wait(150);
 ok('calendar and school year together',$('#tab-calendar').getAttribute('aria-pressed')==='true'&&/Année scolaire/.test($('#tab-annee').textContent)&&!$('#nav-annee')&&/Calendrier/.test($('#heading h1').textContent));
 click($('#tab-annee'));await wait(150);
 ok('school year tab',$('#nav-calendar').getAttribute('aria-current')==='page'&&$('#tab-annee').getAttribute('aria-pressed')==='true'&&/Dates importantes/.test($('#main').textContent)&&!$('#hd-tools').firstElementChild);
 click(navBtn('calendar'));await wait(150);}
/* barre du titre : la barre de chaque page y monte ; affichages des listes Liste, Cartes, Compact (retenus par page) */
{const mid=e=>{const r=e.getBoundingClientRect();return r.top+r.height/2;};
 click(navBtn('classes'));await wait(150);
 ok('page toolbar in the title bar',!!$('#heading .toolbar #pp-mois')&&!$('#main > .toolbar')&&Math.abs(mid($('#heading h1'))-mid($('#heading .toolbar .btn.primary')))<8&&!$('#heading').classList.contains('hd-two'),$('#heading').className);
 click($('#vm-cards'));await wait(150);
 ok('cards view',$('#main').classList.contains('view-cards')&&getComputedStyle($('#main .cl-list')).display==='grid'&&$('#vm-cards').getAttribute('aria-pressed')==='true'&&JSON.parse(localStorage.getItem('calendrier-cours-prefs')).views.classes==='cards');
 click(navBtn('affectations'));await wait(150);
 ok('view kept per page',!$('#main').classList.contains('view-cards')&&$('#vm-list').getAttribute('aria-pressed')==='true');
 click($('#vm-cards'));await wait(150);
 {const L=$$('#main .xm-row [data-l]'), en=L.find(x=>x.dataset.l==='Enseignants'), bf=en&&getComputedStyle(en,'::before');
 ok('light cards: small labels in front of the values',!!en&&!L.some(x=>x.dataset.l==='Moment')&&bf.textTransform==='none'&&getComputedStyle(en).flexDirection==='row'&&!$('#main .xm-row .xm-t[data-l]'));}
 click($('#vm-dense'));await wait(150);
 ok('dense view',$('#main').classList.contains('view-dense')&&parseFloat(getComputedStyle($('#main .xm-row')).paddingTop)<=4,getComputedStyle($('#main .xm-row')).paddingTop);
 click($('#vm-list'));await wait(100);click(navBtn('classes'));await wait(120);click($('#vm-list'));await wait(100);
 click(navBtn('eleves'));await wait(150);
 ok('long page toolbar on a second line, never a third',$('#heading').classList.contains('hd-two')&&mid($('#heading .toolbar #s-q'))>mid($('#heading #tab-eleves'))+10&&$$('#heading .toolbar>*').filter(x=>x.getClientRects().length).every(x=>Math.abs(mid(x)-mid($('#heading #s-q')))<10)&&document.documentElement.scrollWidth<=innerWidth,$('#heading').className+' '+$$('#heading .toolbar>*').map(x=>Math.round(mid(x))).join(','));}
/* cartes des élèves : compactes, capitaine en rouge foncé, lieutenants en bleu marine */
{click(navBtn('eleves'));await wait(150);click($('#vm-cards'));await wait(150);
 const cap=$('#main tr[data-fn=cap]'), lt=$('#main tr[data-fn=lt]'), plain=$('#main tbody tr:not([data-fn])');
 ok('student cards by role',!!cap&&!!lt&&!!plain&&getComputedStyle(cap).backgroundColor==='rgb(159, 45, 53)'&&getComputedStyle(lt).backgroundColor==='rgb(30, 58, 95)'&&getComputedStyle(plain).backgroundColor==='rgb(255, 255, 255)'&&getComputedStyle(cap.querySelector('.link')).color==='rgb(255, 255, 255)');
 ok('compact student cards',getComputedStyle(plain.querySelector('.tb-tel')).display==='none'&&$$('#main tbody tr').every(r=>[...r.querySelectorAll('.tb-n.zero')].every(z=>getComputedStyle(z.closest('td')).display==='none'))&&cap.getBoundingClientRect().height<110,Math.round(cap.getBoundingClientRect().height));
 click($('#vm-list'));await wait(120);
 ok('role chips coloured in the list',!!$('#main .role-chip.rc-cap')&&getComputedStyle($('#main .role-chip.rc-lt')).backgroundColor==='rgb(30, 58, 95)');}
/* élèves : filtre par grade et tris (nom, grade) */
{const pk=(id,v)=>{const x=$(id);x.value=v;x.dispatchEvent(new Event('change',{bubbles:true}));}, rows=()=>$$('#main tbody tr[data-id]'), name=r=>r.querySelector('.link').textContent;
 click(navBtn('eleves'));await wait(150);
 ok('student filters and sorts',!!$('#heading #s-ff')&&!!$('#heading #s-so')&&$$('#main thead th').map(h=>h.textContent).join()==='Élève,Classe,Présence,Retards,Téléphone',$$('#main thead th').map(h=>h.textContent).join());
 pk('#s-ff','g0');await wait(120);
 ok('filter captains',rows().length===5&&rows().every(r=>r.dataset.fn==='cap'),rows().length);
 pk('#s-ff','');pk('#s-so','nom');await wait(120);
 {const fam=rows().map(r=>name(r).split(' ').slice(1).join(' '));ok('sort by family name',fam.every((x,i)=>!i||fam[i-1].localeCompare(x,'fr',{sensitivity:'base'})<=0),fam.slice(0,4).join(', '));}
 pk('#s-so','grade');await wait(120);
 ok('sort by grade',rows().slice(0,5).every(r=>r.dataset.fn==='cap')&&rows()[5].dataset.fn==='lt'&&!rows()[rows().length-1].dataset.fn);
 pk('#s-ff','');pk('#s-so','num');await wait(100);}
/* paramètres : douze sections ; chaque réglage agit sur le site */
{const C=()=>window.__store.get('config/ecole'), save=async()=>{$('#ps-save').closest('form').requestSubmit();await wait(350);}, tab=async k=>{click($('#ps-'+k));await wait(120);}, setv=(id,v)=>{$(id).value=v;}, check=(id,on)=>{$(id).checked=on;};
 click($('#nav-params'));await wait(150);
 ok('settings sections in the side menu',$$('#nav [data-k=ps]').length===12&&$('#ps-ecole').getAttribute('aria-current')==='page'&&!$('#nav-calendar')&&$('#nav-params').classList.contains('nav-back')&&!!$('#p-nom')&&!!$('#p-court')&&!!$('#p-web'));
 /* menu en trois groupes ; la section ouverte est nommée à côté du titre ; la barre Enregistrer passe après tous les panneaux */
 ok('settings menu in three groups',$$('#nav .nav-sec').map(x=>x.textContent).join('|')==='Établissement|Personnes|Site',$$('#nav .nav-sec').map(x=>x.textContent).join('|'));
 ok('open section named next to the title',$('#ph-sec').textContent==='École'&&$('#heading h1').textContent==='Paramètres'&&/^École · Paramètres/.test(document.title),$('#ph-sec').textContent+' / '+document.title);
 ok('save bar after the last panel',$('#ps-save').getBoundingClientRect().top>=$('#p-modules').getBoundingClientRect().bottom||getComputedStyle($('.ps-save')).position==='sticky'&&getComputedStyle($('.ps-save')).order==='1'&&getComputedStyle($('.ps-form')).display==='contents');
 /* saisie pas enregistrée : l’état le dit, elle survit au changement de section et de page, puis s’annule ou s’enregistre */
 {const c0=JSON.stringify(C()), ev=(id,v)=>{const x=$(id);if(typeof v==='boolean'){x.checked=v;}else x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));};
  ok('nothing to save at first',/Aucune modification/.test($('#ps-etat').textContent)&&$('#ps-annuler').hidden);
  ev('#p-resp','Essai');ev('#p-web','essai.example');
  ok('unsaved count and menu mark',/^2 modifications non enregistrées$/.test($('#ps-etat').textContent)&&!$('#ps-annuler').hidden&&$('#ps-ecole .nav-todo').textContent==='2',$('#ps-etat').textContent);
  await tab('acces');ev('#p-perm-auto',!$('#p-perm-auto').checked);const auto=$('#p-perm-auto').checked;
  ok('other unsaved section named',/École/.test($('#ps-autres').textContent)&&!$('#ps-autres').hidden,$('#ps-autres').textContent);
  await tab('menu');click($('#p-col-bleu'));await wait(20);ok('a colour counts once',/^1 modification /.test($('#ps-etat').textContent),$('#ps-etat').textContent);
  S.busy=true;render();S.busy=false;render();ok('a redraw keeps an unsaved radio',$('#p-col-bleu').checked);
  await tab('eleves');ev('#p-grade-c-0','vert');await tab('ecole');
  ok('typing kept across sections',$('#p-resp').value==='Essai'&&$('#p-web').value==='essai.example');
  goPage('historique');await wait(150);goPage('params');await wait(150);
  ok('typing kept across pages',$('#p-resp').value==='Essai');
  await tab('acces');ok('unsaved box kept',$('#p-perm-auto').checked===auto);
  ok('nothing written before saving',JSON.stringify(C())===c0);
  for(const k of ['ecole','acces','menu','eleves']){await tab(k);click($('#ps-annuler'));await wait(30);}
  ok('discard restores every field',!$$('#nav [data-k=ps] .nav-todo').length&&$('#p-grade-c-0').value!=='vert'&&/Aucune modification/.test($('#ps-etat').textContent)&&JSON.stringify(C())===c0);
  await tab('ecole');ev('#p-resp','Essai gardé ');await tab('horaire');ev('#p-pm-d','10:00');await save();
  ok('refused save keeps the typing',$('#p-pm-d').value==='10:00'&&/1 modification/.test($('#ps-etat').textContent));
  click($('#ps-annuler'));await wait(30);
  await tab('ecole');await save();
  ok('saved: the bar is clean again',C().resp==='Essai gardé'&&$('#p-resp').value==='Essai gardé'&&/Aucune modification/.test($('#ps-etat').textContent)&&!$$('#nav [data-k=ps] .nav-todo').length,$('#ps-etat').textContent);}
 setv('#p-court','Académie');setv('#p-resp','Julie Gagnon, directrice');setv('#p-web','https://academie.example');await save();
 ok('school identity saved',C().nomCourt==='Académie'&&C().resp==='Julie Gagnon, directrice'&&C().web==='https://academie.example'&&$('#brand-text small').textContent==='Académie',$('#brand-text small').textContent);
 setv('#p-court','');await save();
 // horaire : heures des moments, avec retour aux heures par défaut ; corvées de ménage
 await tab('horaire');
 setv('#p-pm-d','10:00');await save();
 ok('times must follow each other',!C().moments&&$$('.toast').some(t=>/doivent se suivre/.test(t.textContent)),JSON.stringify(C().moments)+' | '+$$('.toast').map(t=>t.textContent).join(' / '));
 setv('#p-pm-d','13:00');setv('#p-pm-f','16:00');await save();
 ok('times of day saved',C().moments&&C().moments.pm.debut==='13:00'&&/de 08 h 00 à 16 h 00/.test($('#p-jour').textContent)&&!!$('#p-mom-reset'),$('#p-jour').textContent);
 click($('#p-mom-reset'));await wait(350);
 ok('default times back',!C().moments&&/de 08 h 00 à 15 h 00/.test($('#p-jour').textContent)&&$('#p-pm-d').value==='12:00'&&$('#p-pm-f').value==='15:00',$('#p-pm-d').value+' '+$('#p-pm-f').value);
 check('#p-menage',false);await save();
 click(navBtn('calendar'));await wait(150);
 ok('chores can be turned off',C().menage===false&&!/Corvée de ménage/.test($('#main .week').textContent));
 click($('#nav-params'));await wait(120);await tab('horaire');check('#p-menage',true);await save();
 // présences : seuils des couleurs
 await tab('resultats');setv('#p-pres-ok','100');setv('#p-pres-warn','99');await save();
 click(navBtn('classes'));await wait(150);
 ok('attendance colour thresholds',C().presOk===100&&!$('#main .cl-rate.ok')&&!!$('#main .cl-rate.bad'),$$('#main .cl-rate').map(x=>x.className).join(' | '));
 click($('#nav-params'));await wait(120);await tab('resultats');setv('#p-pres-ok','95');setv('#p-pres-warn','90');await save();
 // menu et affichage : couleur, affichage par défaut, entrées masquées
 await tab('menu');click($('#p-col-vert'));setv('#p-vue','cards');check('#p-menu-historique',false);check('#p-menu-modules',false);await save();
 ok('main colour',getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().toUpperCase()==='#15803D'&&C().couleur==='vert');
 click($('#nav-params'));await wait(150);
 ok('menu entries hidden',!$('#nav-historique')&&!$('#nav-modules')&&!/Ressources/.test($('#nav').textContent)&&/Administration/.test($('#nav').textContent)&&!!$('#nav-params'),$('#nav').textContent.replace(/\s+/g,' ').slice(0,200));
 click(navBtn('affectations'));await wait(150);
 ok('default list display',$('#main').classList.contains('view-cards')||JSON.parse(localStorage.getItem('calendrier-cours-prefs')).views.affectations!==undefined);
 click($('#nav-params'));await wait(120);await tab('menu');click($('#p-col-rouge'));setv('#p-vue','list');['historique','modules'].forEach(k=>check('#p-menu-'+k,true));await save();
 click($('#nav-params'));await wait(150);
 ok('menu back',!!$('#nav-historique')&&!!$('#nav-modules')&&getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().toUpperCase()==='#C62F2A');
 click($('#nav-params'));await wait(150);
 // notifications
 await tab('notifs');check('#p-nf-remp',false);check('#p-nf-cand',false);await save();
 click($('#nf-bell'));await wait(120);
 {const t=$$('#drawer .nf-row').map(r=>r.textContent);ok('notifications can be turned off',C().notifs.remp===false&&!t.some(x=>/Remplacement demandé|Nouvelle candidature/.test(x)),t.length);}
 click($('#dr-close'));await wait(80);await tab('notifs');check('#p-nf-remp',true);check('#p-nf-cand',true);await save();
 // comptes et données
 await tab('acces');
 ok('accounts section',/Qui voit quoi/.test($('#main').textContent)&&!!$('#p-comptes'));
 click(navBtn('classes'));await wait(150);click($('#nav-params'));await wait(150);
 ok('side menu swaps to sections',!$('#nav-classes')&&$('#ps-ecole').getAttribute('aria-current')==='page');
 click($('#nav-params'));await wait(150);
 ok('settings entry brings the menu back',!!$('#nav-classes')&&!$('#ps-ecole')&&$('#nav-classes').getAttribute('aria-current')==='page'&&!!$('#main .cl-rate'));
 click($('#nav-params'));await wait(150);
 await tab('donnees');
 const u0=window.claude.use;window.__saved=null;window.claude.use=async n=>n==='downloads'?{save:async o=>{window.__saved=o;}}:u0(n);
 ok('sensitive actions kept apart',$$('.ps-risque').length>=2&&!!$('#ps-zone')&&$('#ps-zone').compareDocumentPosition($('#p-restore'))===4&&$('#p-exp-json').compareDocumentPosition($('#ps-zone'))===4&&/ne s’annule pas/.test($('#p-restore').textContent));
 click($('#p-reset'));await wait(60);ok('reset still asks first',!!$('#p-reset-go')&&/Oui, tout remettre/.test($('#p-reset-go').textContent));click($('[data-act=pg-set][data-k=reset]'));await wait(60);
 click($('#p-exp-el'));await wait(200);
 {const sv=window.__saved, txt=sv&&sv.data&&sv.data.text?await sv.data.text():'';ok('students export',!!sv&&/pompiernote-eleves-.*\.csv/.test(sv.filename)&&/Alexandre Beaulieu/.test(txt)&&/Classe 119/.test(txt),sv&&sv.filename);}
 click($('#p-exp-json'));await wait(500);
 {const sv=window.__saved, txt=sv&&sv.data&&sv.data.text?await sv.data.text():'';let j=null;try{j=JSON.parse(txt);}catch(e){}ok('full data export',!!j&&j.site==='PompierNote'&&Object.keys(j.collections.eleves).length===52&&Object.keys(j.collections.groupes).length===5&&!!j.collections.config.ecole,sv&&sv.filename);}
 window.claude.use=u0;
 // la page prend toute la largeur : les cartes d’une section se placent côte à côte
 await tab('resultats');
 {const cs=$$('.ps-card').map(x=>x.getBoundingClientRect());ok('settings use the whole width',cs.length===2&&Math.abs(cs[0].top-cs[1].top)<2&&$('.ps-body').getBoundingClientRect().right>$('#main').getBoundingClientRect().right-4,cs.map(r=>Math.round(r.left)+'/'+Math.round(r.top)).join(' '));}
 // horaire : séances proposées aux enseignants, vue du calendrier
 await tab('horaire');setv('#p-horizon','3');await save();
 ok('horizon must be 7 to 365 days',C().horizon!==3,JSON.stringify(C().horizon)+' '+$$('.toast').map(t=>t.textContent).join('/'));
 setv('#p-horizon','60');setv('#p-vuecal','jour');await save();
 ok('horizon and calendar view saved',C().horizon===60&&C().vueCal==='jour'&&$('#p-horizon').value==='60');
 setv('#p-horizon','150');setv('#p-vuecal','semaine');await save();
 // présences : les retards peuvent faire baisser le taux
 await tab('resultats');check('#p-retard',false);await save();
 ok('lates can lower the rate',C().retardPresent===false);
 check('#p-retard',true);await save();
 // élèves : un grade de plus, avec sa couleur
 await tab('eleves');
 ok('grades editor',$$('[data-grade]').length===8&&$('#p-grade-0').value==='Capitaine'&&$('#p-grade-c-1').value==='lt');
 setv('#p-grade-3','capitaine');await save();
 ok('grade names are unique',C().grades===undefined||C().grades.length===3);
 setv('#p-grade-3','Sergent');setv('#p-grade-c-3','vert');await save();
 click(navBtn('eleves'));await wait(150);
 ok('new grade in the filters',C().grades.length===4&&C().grades[3].c==='vert'&&$$('#s-ff option').some(o=>o.textContent==='Sergent'&&o.value==='g3'));
 click(navBtn('params'));await wait(150);await tab('eleves');setv('#p-grade-3','');await save();
 ok('grade removed',C().grades.length===3&&$('#p-grade-3').value==='');
 // personnel : les fonctions proposées
 await tab('personnel');setv('#p-fonctions','Enseignant\nInstructeur\n\ninstructeur\nChef aux opérations');await save();
 ok('staff functions saved',JSON.stringify(C().fonctions)===JSON.stringify(['Enseignant','Instructeur','Chef aux opérations'])&&/Chef aux opérations/.test($('#p-fonctions').value)&&!!$('#p-fn-reset'));
 click($('#p-fn-reset'));await wait(350);
 ok('default staff functions back',C().fonctions==null&&/Secrétariat/.test($('#p-fonctions').value),JSON.stringify(C().fonctions)+' | '+$('#p-fonctions').value.split('\n').join(','));
 // droits : les enseignants ne postulent plus, l’administration attribue
 await tab('acces');
 ok('teacher rights',$$('[data-perm]').map(i=>i.dataset.perm).join()==='cand,auto,remp,pres,notes'&&$('#p-perm-cand').checked&&!$('#p-perm-auto').checked);
 click($('[data-role=teacher]'));await wait(150);click(navBtn('calendar'));await wait(80);click(navBtn('mescours'));await wait(200);
 const t0=$('#sel-teacher').value;let nOpen=0;
 for(const o of $$('#sel-teacher option')){pick('#sel-teacher',o.value);await wait(150);nOpen=$$('[data-act=af-apply]').length;if(nOpen)break;}
 click($('[data-role=admin]'));await wait(150);click(navBtn('calendar'));await wait(80);click(navBtn('params'));await wait(150);await tab('acces');check('#p-perm-cand',false);await save();
 click($('[data-role=teacher]'));await wait(150);click(navBtn('calendar'));await wait(80);click(navBtn('mescours'));await wait(200);
 ok('teachers can be kept from applying',nOpen>0&&!$('[data-act=af-apply]')&&/Attribuée par l’administration/.test($('#main').textContent),nOpen);
 pick('#sel-teacher',t0);await wait(120);
 click($('[data-role=admin]'));await wait(150);click(navBtn('calendar'));await wait(80);click(navBtn('params'));await wait(150);await tab('acces');check('#p-perm-cand',true);await save();
 // menu : renommer une entrée, couleur libre
 await tab('menu');setv('#p-mnom-classes','Groupes');click($('#p-col-perso'));setv('#p-col-hex','#0f766e');await save();
 click($('#nav-params'));await wait(150);
 ok('menu entry renamed',$('#nav-classes').textContent.trim()==='Groupes'&&C().menuNoms.classes==='Groupes');
 click(navBtn('classes'));await wait(150);
 ok('page title follows the menu name',$('#heading h1').textContent.trim()==='Groupes');
 ok('free main colour',getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().toUpperCase()==='#0F766E'&&C().couleurPerso==='#0F766E');
 // impression : coordonnées, date, mention, signature
 click($('#nav-params'));await wait(150);await tab('impression');
 check('#p-imp-coord',false);check('#p-imp-date',true);setv('#p-pied','Document interne');setv('#p-sign','Signature de la direction');await save();
 click(navBtn('calendar'));await wait(150);click($('#pr-open'));await wait(100);
 {const p0=window.print;let got='';window.print=()=>{got=$('#print-root').innerHTML;window.dispatchEvent(new Event('beforeprint'));window.dispatchEvent(new Event('afterprint'));};
  const b=$('#pr-horaire');if(b){click(b);await wait(500);}window.print=p0;if($('#dr-close'))click($('#dr-close'));await wait(40);
  const txt=got.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  ok('print header settings',!!b&&C().pied==='Document interne'&&/Imprimé le/.test(txt)&&!/Julie Gagnon/.test(txt)&&/Document interne/.test(txt)&&/class="pr-sign">Signature de la direction/.test(got),txt.slice(0,240));}
 click(navBtn('params'));await wait(150);
 // données : l’horaire de l’année en CSV ; remise des réglages par défaut
 await tab('donnees');
 {const u1=window.claude.use;window.__saved=null;window.claude.use=async n=>n==='downloads'?{save:async o=>{window.__saved=o;}}:u1(n);
  click($('#p-exp-seances'));await wait(250);
  const sv=window.__saved, txt=sv&&sv.data&&sv.data.text?await sv.data.text():'';window.claude.use=u1;
  ok('schedule export',!!sv&&/pompiernote-horaire-.*\.csv/.test(sv.filename)&&/Date.+Début.+Fin.+Moment.+Classe/.test(txt)&&txt.split('\n').length>100&&/Classe 119/.test(txt),sv&&sv.filename);}
 click($('#p-reset'));await wait(120);
 ok('reset asks first',!!$('#p-reset-go')&&C().menuNoms.classes==='Groupes');
 click($('#p-reset-go'));await wait(350);
 ok('settings back to default',C().menuNoms==null&&C().couleur==null&&C().impDate==null&&C().pied==null&&C().nomCourt===''&&getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().toUpperCase()==='#C62F2A'&&!$('#p-reset-go'));
 click($('#nav-params'));await wait(150);
 ok('menu names back',$('#nav-classes').textContent.trim()==='Classes');}
/* ---- écritures partielles : deux personnes ne s’écrasent plus (fiches, présences, réglages), CSV sûr ---- */
click($('[data-role=admin]'));await wait(120);click(navBtn('calendar'));await wait(80);
{const ST=window.__store;
 // 1. modifier une fiche garde ce que le formulaire ne connaît pas
 const el=studentsOf('c119')[0].id;await col('eleves').doc(el).update({service:'svc-test',tailles:{botte:10}});
 const ens='e-mleduc';await col('enseignants').doc(ens).update({competences:[7,8]});await wait(120);
 openStudent(el);await wait(60);typeIn('#st-tel','514 555 0199');$('#st-form').requestSubmit();await wait(250);
 openStaff(ens);await wait(60);typeIn('#sf-tel','514 555 0177');$('#sf-form').requestSubmit();await wait(250);
 const fe=ST.get('eleves/'+el), fp=ST.get('enseignants/'+ens);
 ok('student file keeps service and sizes',fe.telephone==='514 555 0199'&&fe.service==='svc-test'&&fe.tailles&&fe.tailles.botte===10,JSON.stringify(fe));
 ok('staff file keeps competences',(ST.get('dossiers-personnel/'+ens)||{}).telephone==='514 555 0177'&&JSON.stringify(fp.competences)==='[7,8]'&&!!fp.nom,JSON.stringify(fp));
 await col('eleves').doc(el).update({service:'',tailles:null});
 // 3. deux feuilles de présences de la même séance fusionnent ; la copie de l’élève garde ses autres séances
 let s=null;for(const ds of ['2026-10-07','2026-10-06','2026-10-05','2026-10-08']){s=sessionsOn(ds).find(q=>!q.cancelled&&studentsOf(q.c.groupe).length>=2);if(s)break;}
 const [p0,p1]=studentsOf(s.c.groupe).map(e=>e.id);
 await upsert(col('presences-eleves').doc(p0),{j:{'autre-seance':'P'},maj:'x'});
 openDrawer({kind:'att',key:s.key,coursId:s.c.id,slotId:s.sl.id,date:s.date,dirty:false,draft:{statuts:{},note:''}});await wait(40);
 const dP=S.dr;dP.draft.statuts[p0]='A';dP.dirty=true;
 await upsert(col('presences').doc(s.key),{cours:s.c.id,date:s.date,statuts:{[p1]:'R'},maj:new Date().toISOString()});await wait(120);
 S.dr=dP;await saveAtt(false);await wait(250);
 const P=(ST.get('presences/'+s.key)||{}).statuts||{}, cp=(ST.get('presences-eleves/'+p0)||{}).j||{};
 ok('two attendance sheets merge',P[p0]==='A'&&P[p1]==='R'&&cp[s.key]==='A'&&cp['autre-seance']==='P',JSON.stringify(P)+' '+JSON.stringify(cp));
 S.dr=null;render();
 // 4. réglages : seules les clés changées s’écrivent
 await DB.doc('config/ecole').update({nomCourt:'Autre poste'});await wait(80);
 const c=configDoc();c.tel='450 555 0100';
 const job=cfgJob(c);await DB.doc('config/ecole').update({programme:'Changé ailleurs'});await job();await wait(80);
 ok('config writes only changed keys',ST.get('config/ecole').tel==='450 555 0100'&&ST.get('config/ecole').programme==='Changé ailleurs',JSON.stringify([ST.get('config/ecole').tel,ST.get('config/ecole').programme]));
 // 5. séances annulées et corvées en cartes ; l’ancien tableau est encore lu
 const ci=coursIn({id:'t',annulees:['a@1','b@1'],annulations:{'b@1':null,'c@1':true},creneaux:[{id:'s1',jour:1,debut:'08:00',fin:'09:00',salle:'A'}],hebdo:{s1:{jour:2,salle:null},s2:{jour:3,debut:'10:00',fin:'11:00'}}});
 ok('cancelled sessions and weekly periods as maps',ci.annulees.slice().sort().join()==='a@1,c@1'&&ci.creneaux.length===2&&ci.creneaux[0].jour===2&&ci.creneaux[0].salle===undefined&&ci.creneaux[0].debut==='08:00'&&!ci.annulations&&groupeIn({menage:['d1','d2'],corvees:{d2:null,d3:true}}).menage.join()==='d1,d3');
 // 6. CSV : pas de formule, les nombres restent
 const csv=csvText([['=1+1','-12.50','@SOMME(A1)','+3','-1 234,56','texte','\tx']]);
 ok('csv neutralises formulas',csv.includes("'=1+1;-12.50;'@SOMME(A1);+3;-1 234,56;texte;'\tx"),JSON.stringify(csv));
 // 7. date locale
 ok('local day of an ISO date',jourLocal('2026-10-10T01:30:00.000Z')===iso(new Date('2026-10-10T01:30:00.000Z'))&&jourLocal('2026-10-09')==='2026-10-09');
}
/* Loi 25 (22-confidentialite.js) : registre des incidents, export du dossier */
{const u0=window.claude.use, p0=window.print;window.__saved=null;window.claude.use=async n=>n==='downloads'?{save:async o=>{window.__saved=o;}}:u0(n);window.print=()=>{};
 const txt=async()=>{const d=(window.__saved||{}).data;return d&&d.text?await d.text():String(d||'');};
 goPage('confidentialite');await wait(250);
 ok('incident register (admin)',!!$('#inc-panel')&&!!$('#inc-vide')&&/Commission d’accès à l’information/.test($('#inc-panel').textContent)&&/préjudice sérieux/.test($('#inc-panel').textContent));
 click($('#inc-new'));await wait(120);
 typeIn('#inc-description','');$('#inc-form').requestSubmit();await wait(150);
 ok('incident needs a description',/Décrivez/.test(($('#inc-err')||{textContent:''}).textContent));
 typeIn('#inc-date','2026-10-05');typeIn('#inc-decouvert','2026-10-06');typeIn('#inc-description','Courriel envoyé au mauvais groupe');typeIn('#inc-renseignements','Noms et notes de la classe 119');
 typeIn('#inc-personnes','12');typeIn('#inc-cause','Erreur de destinataire');typeIn('#inc-mesures','Rappel du courriel ; suppression demandée');
 $('#inc-r-serieux').checked=true;$('#inc-form').requestSubmit();await wait(400);
 const I=[...window.__store].filter(([k])=>k.startsWith('incidents-confidentialite/'));
 ok('incident saved',I.length===1&&I[0][1].risque==='serieux'&&I[0][1].personnes===12&&I[0][1].avisCAI===''&&!!I[0][1].le&&!$('#inc-form')&&/Avis à faire/.test($('#inc-table').textContent),JSON.stringify(I[0]&&I[0][1]).slice(0,200));
 click($('#inc-edit-'+I[0][0].split('/')[1]));await wait(120);
 ok('incident edit form filled',$('#inc-description').value==='Courriel envoyé au mauvais groupe'&&$('#inc-r-serieux').checked);
 typeIn('#inc-avisCAI','2026-10-07');typeIn('#inc-avisPersonnes','2026-10-08');$('#inc-form').requestSubmit();await wait(400);
 ok('incident updated',window.__store.get(I[0][0]).avisCAI==='2026-10-07'&&window.__store.get(I[0][0]).avisPersonnes==='2026-10-08'&&!/Avis à faire/.test($('#inc-table').textContent));
 click($('#inc-csv'));await wait(400);
 {const t=await txt();ok('incident CSV',/^registre-incidents-\d{4}-\d{2}-\d{2}\.csv$/.test((window.__saved||{}).filename||'')&&/Date;Découvert le;Description/.test(t)&&/Courriel envoyé au mauvais groupe;Noms et notes de la classe 119;12/.test(t)&&/Risque de préjudice sérieux/.test(t),t.slice(0,160));}
 window.__saved=null;click($('#inc-print'));await wait(800);
 {const t=await txt();ok('incident print',(window.__saved||{}).filename==='registre-incidents.html'&&/Registre des incidents de confidentialité/.test(t)&&/Courriel envoyé au mauvais groupe/.test(t));}
 // l’export du dossier (portabilité) : toutes ses données
 openStudent('el-119-01');await wait(200);
 window.__saved=null;click($('#st-export'));await wait(1500);
 {let j=null;try{j=JSON.parse(await txt());}catch(e){}
  const ks=j?Object.keys(j.documents):[];
  ok('admin exports the student file',/^pompiernote-dossier-alexandre-beaulieu-\d{4}-\d{2}-\d{2}\.json$/.test((window.__saved||{}).filename||'')&&!!j&&j.personne.id==='el-119-01'&&ks.includes('eleves/el-119-01')&&ks.some(k=>k.startsWith('presences/'))&&!ks.includes('eleves/el-119-02'),ks.length+' '+ks.slice(0,6).join(','));}
 window.claude.use=u0;window.print=p0;window.__saved=null;goPage('calendar');await wait(150);}
/* Déplacer une séance sans rien perdre (25-deplacements.js) */
await bloc('déplacements',async()=>{
 const ST=window.__store, sx=(c,id)=>XS(c).find(x=>x.id===id)||{}, annuler=async()=>{click($$('.toast button').pop());await wait(400);};
 const ouvre=async(key,date,vers,avec)=>{S.dr=null;render();$$('.toast').forEach(t=>t.remove());openMove(key,date,vers||date,avec||null);await wait(40);};
 const vaA=async ds=>{pick0('#mv-day',ds);await wait(40);}, applique=async()=>{click($('[data-act=mv-apply]'));await wait(400);};
 const avert=()=>($('#drawer .notice.warn')||{textContent:''}).textContent;
 /* tout ce qui est rattaché à une clé, dans la base */
 const lies=key=>({c:[...ST].filter(([p,d])=>p.startsWith('candidatures/')&&d.seance===key).map(([p,d])=>d.enseignant+':'+d.statut).sort().join(),r:[...ST].filter(([p,d])=>p.startsWith('remplacements/')&&d.seance===key).length,
  p:Object.keys((ST.get('presences/'+key)||{}).statuts||{}).length,e:[...ST].filter(([p,d])=>p.startsWith('presences-eleves/')&&(d.j||{})[key]).length});
 const J=JSON.stringify, vide=J({c:'',r:0,p:0,e:0});
 const libre=(g,de,sauf)=>{for(let d=parse(de);;d=addDays(d,1)){const ds=iso(d);if(!mvRefus(ds)&&ds!==sauf&&!sessionsOn(ds).some(o=>o.grp===g))return ds;if(ds>'2027-06-15')return '';}};
 const A='k119-m24', X='a20261028pm', D0='2026-10-28', K0=`${A}_${X}_${D0}`, s0=findSess(D0,K0);
 const els=studentsOf('c119').slice(0,10).map(e=>e.id), statuts={};els.forEach((id,i)=>{statuts[id]=i%3?'P':'A';});
 await col('remplacements').doc(candId(K0,'e-ybelanger')).set({seance:K0,cours:A,groupe:'c119',date:D0,enseignant:'e-ybelanger',motif:'Rendez-vous',maj:'m'});
 await col('presences').doc(K0).set({cours:A,creneau:X,date:D0,groupe:'c119',statuts,note:'Gardée',maj:'m'});
 for(const id of els) await upsert(col('presences-eleves').doc(id),{j:{[K0]:statuts[id]},maj:'m'});
 await wait(60);
 const plein=J({c:'e-ybelanger:approuve',r:1,p:10,e:10});
 ok('move: the linked documents are there, attendance not in memory',J(lies(K0))===plein&&!presDoc(K0),J(lies(K0)));
 // 1. n’importe quelle date de l’année ; fin de semaine, congé et hors année refusés
 await ouvre(K0,D0);
 ok('move: date field',$('#mv-day').type==='date'&&$('#mv-day').value===D0&&$('#mv-day').min==='2026-08-10'&&$('#mv-day').max==='2027-06-15');
 const refus=async(ds,re)=>{await vaA(ds);const b=$('[data-act=mv-apply]'), t=($('#mv-refus')||{textContent:''}).textContent, ferme=b.disabled;await applyMove();await wait(30);return ferme&&re.test(t)&&J(lies(K0))===plein&&sx(A,X).date===D0;};
 ok('move: weekend refused',await refus('2026-10-31',/samedi 31 octobre est une fin de semaine/));
 ok('move: holiday refused',await refus('2027-03-02',/est un congé \(Semaine de relâche\)/),($('#mv-refus')||{}).textContent);
 ok('move: outside the school year refused',await refus('2027-07-07',/hors de l’année scolaire/));
 ok('move: empty date refused',await refus('',/Choisissez une date/));
 // 2. vers une autre semaine : tout suit
 const D1=libre('c119','2026-11-09'), K1=`${A}_${X}_${D1}`;
 await vaA(D1);await applique();
 const c1=ST.get('candidatures/'+candId(K1,'e-ybelanger'))||{}, r1=ST.get('remplacements/'+candId(K1,'e-ybelanger'))||{}, p1=ST.get('presences/'+K1)||{}, m1=sx(A,X).modif||{};
 ok('move to another week: instructor, replacement request and attendance follow',sx(A,X).date===D1&&J(lies(K1))===plein&&J(lies(K0))===vide&&!ST.has('presences/'+K0),D1+' '+J(lies(K1))+' '+J(lies(K0)));
 ok('move: fields updated, the rest kept',c1.date===D1&&c1.debut==='12:00'&&r1.date===D1&&r1.motif==='Rendez-vous'&&p1.date===D1&&p1.note==='Gardée'&&J(p1.statuts)===J(statuts),J([c1,r1]));
 ok('move: the page sees the instructor at the new date',(findSess(D1,K1)||{tch:[]}).tch.includes('e-ybelanger')&&staffing(findSess(D1,K1)).remp.includes('e-ybelanger'));
 ok('move: modif written',!!m1.le&&J(m1.quoi)==='["date"]'&&J(m1.de)===J({date:D0,debut:s0.sl.debut,fin:s0.sl.fin,salle:s0.salle||''}),J(m1));
 // 3. annulation
 await annuler();
 ok('undo: everything comes back',sx(A,X).date===D0&&!sx(A,X).modif&&J(lies(K0))===plein&&J(lies(K1))===vide,J(lies(K0))+' '+J(lies(K1))+' '+J(sx(A,X).modif));
 // 4. un changement d’heure le même jour : même clé, l’heure des candidatures suit
 await ouvre(K0,D0);pick0('#mv-time','08:00-11:00');await wait(40);await applique();
 ok('time change: same key, hours follow',J(lies(K0))===plein&&ST.get('candidatures/'+candId(K0,'e-ybelanger')).debut==='08:00'&&J(sx(A,X).modif.quoi)==='["heure"]');
 await annuler();
 ok('time change undone',ST.get('candidatures/'+candId(K0,'e-ybelanger')).debut==='12:00'&&J(lies(K0))===plein&&!sx(A,X).modif);
 // 5. un document déjà à la destination n’est pas écrasé
 await col('presences').doc(K1).set({cours:A,creneau:X,date:D1,groupe:'c119',statuts:{[els[0]]:'M'},maj:'autre'});await wait(40);
 await ouvre(K0,D0);await vaA(D1);await applique();
 ok('move: an existing document is not overwritten',lies(K1).p===1&&ST.get('presences/'+K1).maj==='autre'&&lies(K0).p===10&&lies(K1).c==='e-ybelanger:approuve'&&$$('.toast').some(t=>/existaient déjà/.test(t.textContent)),J([lies(K0),lies(K1)]));
 await annuler();
 ok('undo leaves that document alone',ST.get('presences/'+K1).maj==='autre'&&J(lies(K0))===plein,J([lies(K0),lies(K1)]));
 await col('presences').doc(K1).delete();await wait(40);
 // 6. échange avec une séance d’une autre semaine : chacune garde les siens
 const t=sessionsBetween('2026-11-09','2026-11-27').find(o=>o.kind==='cours'&&o.extra&&!o.cancelled&&o.grp==='c119'&&o.c.id!==A&&!lies(o.key).c), KT=t.key, KT1=`${t.c.id}_${t.sl.id}_${D0}`, K2=`${A}_${X}_${t.date}`;
 await col('candidatures').doc(candId(KT,'e-vtremblay')).set(Object.assign(candDoc(t,'e-vtremblay','approuve'),{par:'admin'}));
 await col('presences').doc(KT).set({cours:t.c.id,creneau:t.sl.id,date:t.date,groupe:'c119',statuts:{[els[1]]:'R'},maj:'m'});await wait(60);
 await ouvre(K0,D0,t.date,KT);await applique();
 ok('swap: each session keeps its own documents',sx(A,X).date===t.date&&sx(t.c.id,t.sl.id).date===D0&&J(lies(K2))===plein&&lies(KT1).c==='e-vtremblay:approuve'&&lies(KT1).p===1&&J(lies(K0))===vide&&lies(KT).c===''&&lies(KT).p===0&&!!sx(A,X).modif&&!!sx(t.c.id,t.sl.id).modif,J([lies(K2),lies(KT1),lies(K0),lies(KT)]));
 await annuler();
 ok('swap undone',sx(A,X).date===D0&&sx(t.c.id,t.sl.id).date===t.date&&J(lies(K0))===plein&&lies(KT).c==='e-vtremblay:approuve'&&lies(KT).p===1&&J(lies(K2))===vide&&J(lies(KT1))===vide,J([lies(K0),lies(KT),lies(K2),lies(KT1)]));
 // 7. un échec au milieu : le deuxième cours refuse l’écriture, rien n’est perdu ni déplacé
 {const dc=DB.collection;let n=0;const base=J([lies(K0),lies(KT)]);
  DB.collection=k=>{const q=dc.call(DB,k);return k!=='cours'?q:Object.assign({},q,{doc:id=>{const r=q.doc(id);return Object.assign({},r,{update:async p=>{if(id===t.c.id){n++;throw {code:'invalid_argument'};}return r.update(p);}});}});};
  await ouvre(K0,D0,t.date,KT);await applique();DB.collection=dc;
  ok('failure halfway: nothing lost, nothing moved',n===1&&J([lies(K0),lies(KT)])===base&&J([lies(K2),lies(KT1)])===J([JSON.parse(vide),JSON.parse(vide)])&&sx(A,X).date===D0&&sx(t.c.id,t.sl.id).date===t.date&&!!S.dr,n+' '+J([lies(K0),lies(KT),lies(K2),lies(KT1),sx(A,X).date]));}
 // 8. les conflits, avant d’enregistrer
 const o=sessionsBetween('2026-11-09','2026-12-15').find(x=>x.kind==='cours'&&x.extra&&!x.cancelled&&x.grp!=='c119'&&modKey(x.c)!=null&&modKey(x.c)!==24), co=courseDoc(byId(S.data.cours,o.c.id)), ca=courseDoc(byId(S.data.cours,A));
 co.extras.find(x=>x.id===o.sl.id).ress=['r-classe-1'];ca.extras.find(x=>x.id===X).ress=['r-classe-1'];
 await putCours(o.c.id,co);await putCours(A,ca);await col('candidatures').doc(candId(o.key,'e-ybelanger')).set(candDoc(o,'e-ybelanger','approuve'));await wait(80);
 await ouvre(K0,D0);await vaA(o.date);pick0('#mv-time',o.sl.debut+'-'+o.sl.fin);await wait(40);
 ok('conflicts: room and approved instructor shown, move still allowed',/Classe de théorie 1 est déjà pris par/.test(avert())&&/Yasmine Bélanger donne déjà/.test(avert())&&!$('[data-act=mv-apply]').disabled&&/quand même/.test($('[data-act=mv-apply]').textContent),avert());
 await DB.doc('profs-absents/'+o.date).set({date:o.date,ids:['e-ybelanger']});await col('enseignants').doc('e-slavoie').update({statut:'En congé'});await wait(80);
 ok('conflicts: absent and on-leave teachers',/Yasmine Bélanger est absent le/.test(avert())&&/Simon Lavoie est en congé/.test(avert()),avert());
 await col('enseignants').doc('e-slavoie').update({statut:'Actif'});
 // aussi pour un échange : la séance déplacée arrive sur le même local, dans une autre classe
 const v=Object.assign({},t,{key:'z',c:t.c});
 ok('conflicts: also for a swap',moveWarnings(findSess(D0,K0),Object.assign(v,{date:o.date,start:o.start,end:o.end}),o.date,o.start,o.end).some(x=>/Classe de théorie 1 est déjà pris par .* le /.test(x)));
 // même module donné à deux classes : pas un conflit d’enseignant ni de local
 const jum=S.data.cours.find(c=>c.groupe!=='c119'&&modKey(c)===24), dj=courseDoc(jum), lj=libre('c119','2026-11-16',o.date);
 dj.extras.push({id:'jumelle',date:lj,debut:'12:00',fin:'15:00',ress:['r-classe-1']});await putCours(jum.id,dj);await wait(80);
 await ouvre(K0,D0);await vaA(lj);
 ok('same module in two classes is not a conflict',!/Classe de théorie 1|Simon Lavoie donne/.test(avert()),avert());
 // 9. un cours de la semaine : déplacé une fois puis remis à son horaire, et déplacé chaque semaine
 {const q=courseDoc(byId(S.data.cours,A));q.creneaux.push({id:'hz',jour:1,debut:'08:00',fin:'11:00',type:'theorie',du:'2026-11-09',au:'2026-12-04'});q.annulees.push('2026-11-23@hz');await putCours(A,q);await wait(60);
  const kh=(sid,ds)=>`${A}_${sid}_${ds}`, H1=kh('hz','2026-11-16'), pose=async(ds,n)=>{await col('candidatures').doc(candId(kh('hz',ds),'e-vtremblay')).set(candDoc(findSess(ds,kh('hz',ds)),'e-vtremblay','approuve'));await col('presences').doc(kh('hz',ds)).set({cours:A,creneau:'hz',date:ds,groupe:'c119',statuts:{[els[0]]:'P'},maj:'m'});};
  await pose('2026-11-09');await pose('2026-11-16');await pose('2026-11-30');await wait(60);const un=J({c:'e-vtremblay:approuve',r:0,p:1,e:1}), un0=J({c:'e-vtremblay:approuve',r:0,p:1,e:0});
  await ouvre(H1,'2026-11-16');await vaA('2026-11-18');await applique();
  const xh=XS(A).find(x=>x.de==='2026-11-16@hz')||{};
  ok('weekly class moved once: documents follow',J(lies(kh(xh.id,'2026-11-18')))===un&&J(lies(H1))===vide&&(xh.tags||[]).includes('Théorie')&&!!xh.modif,J(xh));
  await ouvre(kh(xh.id,'2026-11-18'),'2026-11-18');await vaA('2026-11-16');await applique();
  ok('back to its usual time: documents come back',J(lies(H1))===un&&!XS(A).some(x=>x.id===xh.id));
  await ouvre(H1,'2026-11-16');await vaA('2026-11-24');const sans=!$('input[name=mv-scope][value=weekly]');await vaA('2026-11-18');click($('input[name=mv-scope][value=weekly]'));await wait(30);await applique();
  const n=byId(S.data.cours,A).creneaux.find(c=>c.du==='2026-11-16')||{}, vus=[lies(kh('hz','2026-11-09')),lies(kh(n.id,'2026-11-18')),lies(kh(n.id,'2026-12-02')),lies(H1)].map(x=>J(x));
  ok('every week: later sessions follow, past weeks stay, cancelled ones stay cancelled',sans&&n.jour===3&&n.type==='theorie'&&vus[0]===un0&&vus[1]===un&&vus[2]===un&&vus[3]===vide&&(findSess('2026-11-25',kh(n.id,'2026-11-25'))||{}).cancelled===true,sans+' '+J(n)+vus);
  await annuler();
  ok('every week undone',J(lies(H1))===un&&J(lies(kh('hz','2026-11-30')))===un&&(findSess('2026-11-23',kh('hz','2026-11-23'))||{}).cancelled===true&&byId(S.data.cours,A).creneaux.filter(c=>c.id===n.id).length===0,J([lies(H1),lies(kh('hz','2026-11-30'))]));
  for(const ds of ['2026-11-09','2026-11-16','2026-11-30']){await col('presences').doc(kh('hz',ds)).delete();await col('candidatures').doc(candId(kh('hz',ds),'e-vtremblay')).delete();}
  const z=courseDoc(byId(S.data.cours,A));z.creneaux=z.creneaux.filter(c=>c.id!=='hz');z.annulees=z.annulees.filter(t=>!/@hz$/.test(t));await putCours(A,z);await wait(60);}
 ca.creneaux=courseDoc(byId(S.data.cours,A)).creneaux;
 // remise en état
 S.dr=null;dj.extras=dj.extras.filter(x=>x.id!=='jumelle');await putCours(jum.id,dj);delete co.extras.find(x=>x.id===o.sl.id).ress;delete ca.extras.find(x=>x.id===X).ress;await putCours(o.c.id,co);await putCours(A,ca);
 for(const p of ['candidatures/'+candId(o.key,'e-ybelanger'),'candidatures/'+candId(KT,'e-vtremblay'),'presences/'+KT,'profs-absents/'+o.date]) await DB.doc(p).delete();
 render();await wait(80);
 });
/* ---- Absences, remplacements, avis de changement (12-absences-avis.js) ---- */
await bloc('absences',async()=>{
 const ST=window.__store, G=p=>ST.get(p), cid=(k,t)=>(k+'__'+t).replace(/[^A-Za-z0-9_-]/g,'-'), sj=s=>findSess(s.date,s.key);
 const motifs=()=>[...ST].filter(([k])=>k.startsWith('journal/')).map(([,v])=>JSON.stringify(v)).join('\n');
 const ligne=s=>XS(s.c.id).find(x=>x.id===s.extra.id)||{}, vers=async(p,k,v)=>{goPage(p);if(k)S.pg[k]=v;render();await wait(120);};
 click($('[data-role=admin]'));await wait(200);
 /* une séance à venir, avec un seul enseignant (le chargé), et un remplaçant libre */
 const pool=()=>upcomingSessions(60).filter(s=>{const a=staffing(s);return s.extra&&a.requis===1&&a.assigned.length===1&&a.open===0&&!a.clash.length&&s.tch.length===1&&s.date>todayISO();});
 for(const t of teachers()) await col('enseignants').doc(t.id).update({statut:'Actif',competences:t.id==='e-npelletier'?[]:comps().map(k=>+k.code)});
 await wait(200);
 const s=pool().find(x=>x.tch[0]!=='e-npelletier'&&afSuggest(x,staffing(x)).length>=2), abs=s.tch[0];
 // 1. un absent ne compte plus ; il n’est jamais proposé
 const s1=pool().find(x=>x.tch[0]===abs&&x.date!==s.date)||s, autre=upcomingSessions(60).find(x=>x.date===s.date&&!x.tch.includes(abs)&&x.key!==s.key);
 const n0=notifs().find(n=>/^comb:/.test(n.id));
 await col('profs-absents').doc(s.date).set({date:s.date,ids:[abs]});await wait(150);
 let a=staffing(sj(s));
 ok('absent teacher is not firm: session to fill',a.firm===0&&a.open===1&&a.absent.join()===abs&&a.assigned.includes(abs),JSON.stringify(a.absent));
 ok('absent teacher never suggested that day',!afSuggest(sj(s),a).some(o=>o.t.id===abs)&&(!autre||!afSuggest(autre,Object.assign(staffing(autre),{assigned:[]})).some(o=>o.t.id===abs)));
 S.pg={};goPage('affectations');S.pg.hz='90';S.pg.at='open';S.pg.lim=400;render();await wait(100);
 {const r=$(`#main .xm-row[data-key="${s.key}"]`);ok('absence listed in assignments',!!r&&/Enseignant absent/.test(r.textContent)&&/0 \/ 1/.test(r.textContent),r&&r.textContent);
  click($('#af-auto'));await wait(150);ok('suggested teachers window opens',/Enseignants proposés/.test($('#dr-title').textContent)&&$$('#drawer [data-afp]').length>0&&!$$('#drawer .af-plan>li').some(li=>li.textContent.includes(tName(abs))&&li.textContent.includes(sDay(sj(s)))));
  click($('#dr-close'));await wait(40);}
 ok('bell follows absences (cache)',(()=>{const n=notifs().find(x=>/^comb:/.test(x.id));return !!n&&(daysBetween(todayISO(),s.date)>14||!n0||n.id!==n0.id);})());
 // 3. un geste : le remplaçant est attribué, l’absent est libéré ; 4. la séance porte ses enseignants (x.profs) et le changement
 click($(`#main .xm-row[data-key="${s.key}"]`));await wait(150);
 {const b=$('#drawer [data-act=ab-rempl]'), qui=b&&b.dataset.tid, h0=motifs().length;ok('replacement offered in the session window',!!b&&b.dataset.abs===abs&&/Absent ce jour-là/.test($('#af-box').textContent)&&!$('#af-sugg'));
  click(b);await wait(300);a=staffing(sj(s));
  ok('one click assigns and releases',G('candidatures/'+cid(s.key,qui)).statut==='approuve'&&G('candidatures/'+cid(s.key,abs)).statut==='retire'&&a.open===0&&a.assigned.join()===qui,JSON.stringify(a.assigned));
  await wait(1600);const x=ligne(s);
  ok('teachers copied on the session',JSON.stringify(x.profs)===JSON.stringify([qui])&&x.modif&&x.modif.quoi.join()==='ens'&&!('motif' in x),JSON.stringify([x.profs,x.modif]));
  S.dr=null;render();
  // le rattrapage s’arrête seul
  let w=0;const l0=ST.set.bind(ST);ST.set=(k,v)=>{if(k.startsWith('cours/'))w++;return l0(k,v);};
  await col('enseignants').doc(qui).update({maj:'x'});await wait(3000);ok('copy settles: no write loop',w===0,w);
  // données d’avant : profs effacés, puis candidature approuvée sans passer par l’administration (perms.auto)
  await col('cours').doc(s.c.id).update({seances:{[s.extra.id]:{profs:null,modif:null}}});await wait(1800);
  ok('catch-up restores missing teachers once',JSON.stringify(ligne(s).profs)===JSON.stringify([qui])&&w===2,w);
  const s2=pool().find(y=>y.key!==s.key&&y.tch[0]!==qui&&!busyAt(qui,y));w=0;
  await col('candidatures').doc(cid(s2.key,qui)).set(candDoc(s2,qui,'approuve'));await wait(1900);
  ok('auto-approved application copied',ligne(s2).profs&&ligne(s2).profs.length===2&&ligne(s2).profs.includes(qui)&&!ligne(s2).modif&&w===1,JSON.stringify(ligne(s2).profs)+' '+w);
  // les autres comptes n’écrivent pas la copie
  S.canAdmin=false;w=0;await col('candidatures').doc(cid(s2.key,qui)).delete();await wait(1700);ok('only an administrator writes the copy',w===0,w);
  S.canAdmin=true;await col('enseignants').doc(qui).update({maj:'y'});await wait(1700);ok('back to the course leader: copy removed',ligne(s2).profs===undefined&&!!ligne(s2).modif,JSON.stringify(ligne(s2)));
  ST.set=l0;
  await col('cours').doc(s2.c.id).update({seances:{[s2.extra.id]:{modif:null}}});}
 await col('profs-absents').doc(s.date).set({date:s.date,ids:[]});await wait(120);
 // 2. l’enseignant déclare une absence
 const d1=pool().find(x=>x.date!==s.date&&x.tch[0]!=='e-npelletier'&&afSuggest(x,staffing(x)).length>0&&!S.data.remplacements.some(r=>r.enseignant===x.tch[0]&&r.date>=x.date&&r.date<=iso(addDays(parse(x.date),6)))), moi=d1.tch[0];
 S.teacher=moi;setRole('teacher');await wait(150);goPage('mescours');await wait(120);
 click($('#ab-open'));await wait(80);
 ok('absence form warns about medical details',/aucun détail médical/.test($('#drawer').textContent)&&$('#ab-go').disabled&&!$('#ab-list'));
 const date=(id,v)=>{const i=$(id);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));};
 date('#ab-du','2026-10-10');await wait(60);ok('no session those days',!!$('#ab-none')&&$('#ab-go').disabled);
 const fin=iso(addDays(parse(d1.date),6)), L=abSeances(moi,d1.date,fin);
 date('#ab-du',d1.date);await wait(60);date('#ab-au',fin);await wait(60);typeIn('#ab-motif','RAISON-SECRETE');
 ok('affected sessions shown before sending',$$('#ab-list li').length===L.length&&L.length>0&&$('#ab-go').textContent.includes(String(L.length))&&!L.some(x=>G('remplacements/'+cid(x.key,moi))&&G('remplacements/'+cid(x.key,moi)).abs),L.length);
 $('#ab-form').requestSubmit();await wait(500);
 const R=L.map(x=>G('remplacements/'+cid(x.key,moi)));
 ok('one request per session',R.every(r=>r&&r.enseignant===moi&&r.motif==='RAISON-SECRETE'&&r.abs===R[0].abs)&&!!$('#ab-mes')&&!$('#ab-form'),JSON.stringify(R[0]));
 ok('nothing written in the absences of the administration',!(G('profs-absents/'+d1.date)||{ids:[]}).ids.includes(moi));
 await wait(300);ok('reason never in the history',/a déclaré une absence/.test(motifs())&&!/RAISON-SECRETE/.test(motifs()));
 ok('declared day counts as absent for suggestions',abAbsent(moi,d1.date)&&!afSuggest(d1,Object.assign(staffing(sj(d1)),{assigned:[]})).some(o=>o.t.id===moi));
 // l’administration remplace : la demande est réglée, sans la raison
 setRole('admin');await wait(150);S.pg={};goPage('affectations');S.pg.at='remp';S.pg.hz='90';render();await wait(100);
 ok('requests listed for the administration',$$('#main .xm-row').some(r=>r.dataset.key===d1.key&&/Trouver un remplaçant/.test(r.textContent)));
 click($(`#main [data-act=sess-at].btn[data-key="${d1.key}"]`));await wait(150);
 {const b=$('#drawer [data-act=ab-rempl]');ok('replacement offered for a request',!!b&&b.dataset.abs===moi&&b.dataset.tid!==moi);click(b);await wait(400);}
 {const r=G('remplacements/'+cid(d1.key,moi));ok('request settled without its reason',r&&r.regle===true&&!r.motif&&staffing(sj(d1)).open===0&&!affIdx().rp[d1.key+'|'+moi]&&!/RAISON-SECRETE/.test(motifs()),JSON.stringify(r));}
 S.dr=null;S.teacher=moi;setRole('teacher');await wait(120);goPage('mescours');await wait(120);
 ok('settled replacement shown to the teacher',/1 remplacement réglé/.test($('#ab-mes').textContent),$('#ab-mes').textContent);
 click($('#ab-mes [data-act=ab-annuler]'));await wait(400);
 ok('absence cancelled',!$('#ab-mes')&&L.every(x=>!G('remplacements/'+cid(x.key,moi)))&&!abAbsent(moi,d1.date));
 {const p=S.data.config.perms;await DB.doc('config/ecole').update({perms:{remp:false}});await wait(120);ok('no absence button without the right',!$('#ab-open'));
  openDrawer({kind:'abs',draft:{du:d1.date,au:'',motif:''},err:''});$('#ab-form').requestSubmit();await wait(150);
  ok('sending refused without the right',/fermé les demandes/.test($('#drawer').textContent)&&!S.data.remplacements.some(r=>r.abs));S.dr=null;
  await DB.doc('config/ecole').update({perms:{remp:p&&p.remp!=null?p.remp:null}});await wait(120);}
 // 3. personne n’est libre : les prochaines dates
 setRole('admin');await wait(150);
 const d2=pool().find(x=>x.key!==s.key&&x.key!==d1.key), t2=d2.tch[0], garde=S.data.enseignants.map(t=>[t.id,t.competences||[]]);
 for(const [id] of garde) await col('enseignants').doc(id).update({competences:[]});
 await col('profs-absents').doc(d2.date).set({date:d2.date,ids:[t2]});await wait(200);
 openCourse(d2.c.id,{key:d2.key,date:d2.date,slotId:d2.extra.id});await wait(120);
 {const D=$$('#ab-dates [data-act=ab-date]'), bon=D.every(b=>{const ds=b.dataset.to, j=parse(ds).getDay();return ds>d2.date&&j>0&&j<6&&!offDay(ds)&&!sessionsOn(ds).some(o=>!o.cancelled&&o.start<d2.end&&d2.start<o.end&&(o.grp===d2.grp||(o.tch.includes(t2)&&!sameMod(o.c,d2.c))));});
  ok('no one free: next free dates',D.length>0&&D.length<=5&&bon&&!$('#drawer [data-act=ab-rempl]'),D.map(b=>b.dataset.to).join()+' '+d2.key+' '+($('#af-box')||{textContent:'?'}).textContent.slice(0,400));
  const to=D[0].dataset.to;click(D[0]);await wait(100);ok('a date opens the move window',S.dr&&S.dr.kind==='move'&&S.dr.key===d2.key&&S.dr.date===d2.date&&S.dr.toDate===to&&S.dr.swapKey===null);}
 S.dr=null;await col('profs-absents').doc(d2.date).set({date:d2.date,ids:[]});for(const [id,c] of garde) await col('enseignants').doc(id).update({competences:c});await wait(150);
 // 5. avis : une séance déplacée (modif posé à la main), le local, l’enseignant
 const le=new Date().toISOString(), av=x=>col('cours').doc(d2.c.id).update({seances:{[d2.extra.id]:x}});
 S.teacher=t2;setRole('teacher');await wait(120);const nb=()=>notifs().filter(n=>n.id.startsWith('m:'+d2.key)).length;
 ok('no notice before the change',nb()===0);
 await av({modif:{le,quoi:['date','heure'],de:{date:'2026-10-14',debut:'12:00',fin:'15:00',salle:''}}});await wait(150);
 {const n=notifs().find(x=>x.id.startsWith('m:'+d2.key));ok('teacher notified of a move',!!n&&n.title==='Séance déplacée'&&/Avant : mercredi 14 octobre, en après-midi/.test(n.text)&&n.go.key===d2.key,n&&n.text);}
 S.week=monday(parse(d2.date));goPage('calendar');await wait(150);
 {const c=$(`#main .cc[data-key="${d2.key}"]`);ok('session marked as changed, in words',!!c&&/Modifié/.test(c.textContent)&&/modifié : séance déplacée/.test(c.getAttribute('aria-label')),c&&c.textContent);}
 await av({modif:{le:new Date(Date.now()-15*864e5).toISOString(),quoi:['date'],de:{date:'2026-10-14'}}});await wait(150);
 ok('old change: no notice, no mark',nb()===0&&!/Modifié/.test($(`#main .cc[data-key="${d2.key}"]`).textContent));
 await av({modif:null});setRole('admin');await wait(150);
 // le local, par les cases de la séance ; revenir au local d’avant retire la note
 {const c=configDoc();c.ressources=(c.ressources||[]).concat({id:'r-sal9',nom:'Salle 9',type:'local'});await saveConfig(c,'');await wait(150);
  const r0=ressOf(sj(d2));await saveSessRess(sj(d2),r0.concat('r-sal9'));await wait(150);
  ok('room change noted',(ligne(d2).modif||{}).quoi+''==='local'&&/Local : .*Salle 9/.test(avTexte(sj(d2),avModif(sj(d2)))),JSON.stringify(ligne(d2).modif));
  S.dr=null;S.student=studentsOf(d2.grp)[0].id;S.group=d2.grp;setRole('student');await wait(250);
  ok('student sees the change',!!eq('#ee-avis')&&/Local changé/.test(eq('#ee-avis').textContent)&&/Salle 9/.test(eq('#ee-avis').textContent),eq('#ee-avis')&&eq('#ee-avis').textContent);
  click(eq(`#ee-avis [data-seance="${d2.key}"]`));await wait(60);ok('student opens the changed session',/Local changé/.test(eq('#feuille').textContent)&&!/NaN/.test(eq('#feuille').textContent));click(eq('[data-fermer]'));await wait(40);
  // 6. les quatre prochains examens
  {const X=eqq('#ee-examens [data-seance]').map(b=>b.dataset.seance), ds=X.map(k=>k.slice(-10));ok('next four exams on the student home',X.length>0&&X.length<=4&&ds.every((x,i)=>x>=todayISO()&&(!i||ds[i-1]<=x)),X.join());}
  setRole('admin');await wait(150);await saveSessRess(sj(d2),r0);await wait(150);ok('room put back: note removed',!ligne(d2).modif,JSON.stringify(ligne(d2).modif));}
 // un nouveau chargé de cours : un seul avis pour toutes ses séances, sans rien écrire sur elles
 {const m=modOf(d2.c), nv=teachers().find(t=>t.id!==t2&&t.id!==m.charge).id;const c=configDoc(), k=c.competences.find(z=>z.code===m.code);k.chargeHist=[{ens:m.charge,du:''},{ens:nv,du:todayISO()+'T15:00'}];k.charge=nv;
  await DB.doc('config/ecole').update({competences:c.competences});await wait(200);S.teacher=nv;setRole('teacher');await wait(150);
  const N=notifs().filter(n=>n.id.startsWith('m:')&&/Enseignant changé/.test(n.title)&&n.text.includes(gName(d2.grp))&&n.text.includes(m.nom));
  ok('new course leader: one notice for the class',N.length===1&&N[0].text.includes(tName(nv)),N.map(n=>n.text).join(' | '));setRole('admin');await wait(150);}
});
click(navBtn('calendar'));await wait(120);
// ---- disponibilités : semaine type, non disponible, heures maximales, propositions, charge ----
{const D=id=>window.__store.get('disponibilites/'+id), T='e-mleduc', putD=async(id,d)=>{await col('disponibilites').doc(id).set(d);await wait(60);};
 const D0=JSON.parse(JSON.stringify(S.data.dispos)), P0=S.teacher, C0=S.data.candidatures.map(c=>c.id);
 await putD(T,{jours:{'2026-10-13':'AM','2026-10-06':'PM'},maxH:18,maj:'2026-10-01T10:00:00Z'});
 click($('[data-role=teacher]'));await wait(120);S.teacher=T;goPage('dispos');await wait(150);
 ok('ds: week type closed once answered',!$('#ds-type')&&$('#ds-open').getAttribute('aria-expanded')==='false'&&$('#ds-max-'+T).value==='18');
 click($('#ds-open'));await wait(80);
 ok('ds: default dates today to end of year',$('#ds-du').value==='2026-10-09'&&$('#ds-au').value==='2027-06-15'&&$('#ds-garde').checked&&$$('.dsx-days select').length===5&&$('#ds-v0').options.length===5,$('#ds-du').value+' '+$('#ds-au').value);
 ok('ds: no answer reads as such',/pas répondu/.test($('#dp-2026-10-14').getAttribute('aria-label'))&&/Avant-midi/.test($('#dp-2026-10-13').getAttribute('aria-label')));
 click($('#dp-2026-10-14'));await wait(30);const seq=[];for(let i=0;i<5;i++){seq.push(S.pg.dd.jours['2026-10-14']||'');click($('#dp-2026-10-14'));await wait(30);}
 ok('ds: click cycle J AM PM N empty',seq.join()==='J,AM,PM,N,',seq.join());
 pick('#ds-v0','J');pick('#ds-v1','N');pick('#ds-v2','PM');click($('#ds-apply'));await wait(80);
 {const j=S.pg.dd.jours;ok('ds: week type applied, holidays skipped, filled days kept',j['2026-10-19']==='J'&&j['2026-10-20']==='N'&&j['2026-10-21']==='PM'&&j['2026-10-14']==='J'&&!j['2026-10-22']&&!j['2026-10-12']&&!j['2027-03-01']&&j['2026-10-13']==='AM'&&j['2027-06-14']==='J'&&!j['2027-06-16']&&j['2026-10-06']==='PM'&&/gardé/.test($('#ds-msg').textContent),$('#ds-msg').textContent);}
 ok('ds: counters separate available and not',+$('#dp-nn').textContent===2&&/Non disponible/.test($('#dp-2026-10-20').textContent)&&$('#dp-2026-10-20').classList.contains('v-N')&&+$('.dp-bar .summary b').textContent===days2(),$('.dp-bar .summary').textContent);
 function days2(){return dispoMonthDays('2026-10').filter(x=>['J','AM','PM'].includes(S.pg.dd.jours[x.ds])).length;}
 click($('#ds-remplace'));click($('#ds-apply'));await wait(80);
 ok('ds: replace changes filled days only when asked',S.pg.dd.jours['2026-10-13']==='N'&&S.pg.dd.jours['2026-10-14']==='PM'&&S.pg.dd.jours['2026-10-06']==='PM');
 await col('disponibilites').doc(T).update({jours:{'2026-10-23':'J'}});await wait(60);
 click($('#dp-save'));await wait(300);
 {const d=D(T);ok('ds: save keeps maxH and days written elsewhere',d.maxH===18&&d.jours['2026-10-23']==='J'&&d.jours['2026-10-20']==='N'&&d.jours['2027-06-14']==='J'&&!('2026-10-22' in d.jours)&&$('#dp-save').disabled,JSON.stringify([d.maxH,Object.keys(d.jours).length]));}
 typeIn('#ds-max-'+T,'abc');await wait(40);click($('#dp-save'));await wait(150);
 ok('ds: invalid maximum refused',D(T).maxH===18&&!$('#dp-save').disabled);
 typeIn('#ds-max-'+T,'12,5');click($('#dp-save'));await wait(300);
 ok('ds: maximum saved, days kept',D(T).maxH===12.5&&D(T).jours['2026-10-20']==='N');
 typeIn('#ds-max-'+T,'');await wait(40);click($('#dp-save'));await wait(300);
 ok('ds: maximum removed',!('maxH' in D(T))&&D(T).jours['2026-10-20']==='N');
 // propositions
 click($('[data-role=admin]'));await wait(120);
 const free=(t,s)=>!staffing(s).assigned.includes(t.id)&&!onLeave(t)&&hasComp(t,s.c)&&!busyAt(t.id,s);
 let s=null,ts=[];for(const x of upcomingSessions(90)){if(x.date<'2026-10-19'||momentOf(x)==='Toute la journée')continue;const l=teachers().filter(t=>free(t,x));if(l.length>1&&l.length>ts.length){s=x;ts=l.map(t=>t.id);}}
 ok('ds: a session with two possible teachers',!!s,ts.join());
 const re=()=>{s=findSess(s.date,s.key);return afSuggest(s,staffing(s)).map(o=>o.t.id);}, [t1,t2]=ts;
 for(const t of ts)await putD(t,{jours:{}});
 ok('ds: no answer stays proposed',re().includes(t1)&&re().includes(t2)&&afSuggest(s,staffing(s)).every(o=>!o.dispo));
 {const last=re().pop();await putD(last,{jours:{[s.date]:'J'}});ok('ds: available goes first',re()[0]===last);await putD(last,{jours:{}});}
 await putD(t1,{jours:{[s.date]:'N'}});ok('ds: « N » never proposed',!re().includes(t1)&&re().includes(t2)&&!!dsBloque(t1,s));
 await putD(t1,{jours:{[s.date]:momentOf(s)==='Avant-midi'?'PM':'AM'}});ok('ds: other half-day not proposed',!re().includes(t1));
 {const h=dsHeures(t1,s.date), z=sHours(s);
  await putD(t1,{jours:{},maxH:h+z});ok('ds: exactly at the maximum is proposed',re().includes(t1)&&dsBloque(t1,s)==='');
  const o=Object.assign({},s,{key:'autre',tch:[]});ok('ds: same-batch proposals count, same week only',/maximum/.test(dsBloque(t1,s,{[t1]:[o]}))&&dsBloque(t1,s,{[t1]:[Object.assign({},o,{date:iso(addDays(parse(s.date),7))})]})==='');
  await putD(t1,{jours:{[s.date]:'J'},maxH:Math.max(.5,h+z-.5)});ok('ds: above the maximum is not proposed',!re().includes(t1)&&/maximum/.test(dsBloque(t1,s)));}
 // le lot complet ne dépasse jamais le maximum
 for(const t of teachers())await putD(t.id,{jours:{},maxH:14});
 S.page='affectations';S.pg={hz:'30'};{const P=afPlan(), sum={};let bad=0,n=0;for(const x of P)for(const p of x.picks){n++;const k=p.t.id+'|'+iso(monday(parse(x.s.date)));sum[k]=(sum[k]==null?dsHeures(p.t.id,x.s.date):sum[k])+sHours(x.s);if(sum[k]>14.001)bad++;}
  ok('ds: a batch never goes above the maximum',!bad,n+' propositions, '+bad+' dépassements');}
 for(const t of teachers())await putD(t.id,D0[t.id]||{jours:{}});
 // attribuer à la main : un avertissement, pas un refus
 await putD(t1,{jours:{[s.date]:'N'}});re();
 click($('[data-role=admin]'));goPage('affectations');await wait(120);
 {const b=document.createElement('button');b.dataset.act='sess-at';b.dataset.key=s.key;b.dataset.date=s.date;$('#main').appendChild(b);b.click();await wait(250);}
 ok('ds: manual list tells who is not available',new RegExp('non disponible à ce moment').test(($('#af-assign option[value="'+t1+'"]')||{}).textContent||''));
 pick('#af-assign',t1);await wait(350);
 ok('ds: manual assignment warns but goes through',(window.__store.get('candidatures/'+candId(s.key,t1))||{}).statut==='approuve'&&/Attention : non disponible à ce moment/.test($('#toasts').textContent)&&/non disponible à ce moment/.test($('#af-box .af-list').textContent),$('#toasts').textContent.slice(-160));
 await col('candidatures').doc(candId(s.key,t1)).update({statut:'attente'});await wait(80);S.dr=null;goPage('affectations');S.pg.at='cand';S.pg.hz='90';render();await wait(80);
 {const b=$('[data-act=af-approve][data-id="'+candId(s.key,t1)+'"]');ok('ds: candidate shown as not available',!!b&&/Non disponible/.test(b.closest('.xm-row').textContent));$('#toasts').textContent='';click(b);await wait(300);}
 ok('ds: approval warns but goes through',window.__store.get('candidatures/'+candId(s.key,t1)).statut==='approuve'&&/Attention : non disponible/.test($('#toasts').textContent),$('#toasts').textContent);
 // l'enseignant : une séance d'un jour « N » ne lui est pas proposée ; seulement des « N » compte comme une réponse
 {const B=teacherBoard(t1);ok('ds: teacher not invited on refused days',![...B.open,...B.noDispo].some(x=>dispoOf(t1,x.s.date)==='N'));}
 // charge
 const mon=iso(monday(parse(s.date))), hs=dsHeures(t1,s.date);
 await putD(t1,{jours:{'2026-10-13':'N'},maxH:1});await putD(t2,{jours:{'2027-05-03':'J'}});
 goPage('affectations');await wait(120);click($('#ds-charge'));await wait(120);
 {const row=id=>$('#ds-tbl tr[data-id="'+id+'"]').textContent, C=dsCharge();
  ok('ds: load view lists every teacher',$$('#ds-tbl tbody tr').length===teachers().length&&C.sem.length===5&&+$('#ds-muets').textContent===C.L.filter(x=>x.muet).length);
  ok('ds: only « N » is an answer, a far day is not',!/Pas répondu/.test(row(t1))&&/1 jour sur/.test(row(t1))&&/Pas répondu/.test(row(t2)),row(t1));
  const over=C.L.find(x=>x.p.id===t1);ok('ds: overload written in words',over.trop?/dépasse de/.test(row(t1)):!/dépasse/.test(row(t1)),row(t1));}
 {let w=null;for(const t of teachers()){const i=dsCharge().sem.findIndex(m=>dsHeures(t.id,m)>1);if(i>=0){w=t.id;break;}}
  await putD(w,{jours:{},maxH:1});await wait(60);ok('ds: overload flagged',/dépasse de/.test($('#ds-tbl tr[data-id="'+w+'"]').textContent)&&+$('#ds-trop').textContent>=1);
  click($('#ds-tbl tr[data-id="'+w+'"] button'));await wait(150);ok('ds: a row opens the availability tab',S.page==='personnel'&&S.pg.fiche===w&&!!$('#ds-max-'+w)&&$('#ds-max-'+w).value==='1');}
 goPage('affectations');S.pg.at='charge';render();await wait(60);click($('#ds-retour'));await wait(80);ok('ds: back to assignments',!!$('#at-open')&&!$('#ds-tbl'));
 for(const c of [...S.data.candidatures])if(!C0.includes(c.id))await col('candidatures').doc(c.id).delete();
 for(const t of teachers())if(D0[t.id])await putD(t.id,D0[t.id]);else await col('disponibilites').doc(t.id).delete();
 S.teacher=P0;await wait(80);}
}catch(e){R.push('ERROR '+e.message+' '+e.stack);}
/* ---------- Générateur d’horaire (16-generateur.js, 16-generateur-page.js) ---------- */
await bloc('générateur',async()=>{
 const G0=k=>[...window.__store].filter(([p])=>p.startsWith(k+'/')).map(([p,d])=>Object.assign({},d,{id:p.slice(k.length+1)}));
 /* Vérificateur indépendant : il ne lit que des documents (cours, candidatures…), comme la base les garde, et refait tous les
    calculs à sa façon ; il n’appelle aucune fonction du moteur ni du site. neuf(id) : les séances à contrôler. */
 const verifier=(cours,cands,o)=>{
  const C=window.__store.get('config/ecole'), pb=[], mn=t=>+t.slice(0,2)*60+ +t.slice(3), K=new Map(C.competences.map(k=>['M'+k.code,k])), ens=new Map(G0('enseignants').map(e=>[e.id,e]));
  const L=[];
  for(const c of cours) for(const x of c.seances){
   if((c.annulees||[]).includes(x.date+'@'+x.id)) continue;
   const k=K.get(c.code), cs=((k&&k.cours)||[]).filter(z=>(x.cours||[]).includes(z.id)), key=c.id+'_'+x.id+'_'+x.date, mine=cands.filter(d=>d.seance===key), tit=(k&&k.charge)||c.enseignant||'';
   const tch=(tit&&!mine.some(d=>d.enseignant===tit&&d.statut==='retire')?[tit]:[]).concat(mine.filter(d=>d.statut==='approuve'&&d.enseignant!==tit).map(d=>d.enseignant));
   const tg=x.tags||[];
   L.push({key,x,c,k,neuf:o.neuf(x.id),g:c.groupe,d:x.date,a:mn(x.debut),b:mn(x.fin),tch,ress:Array.isArray(x.ress)?x.ress:cs.flatMap(z=>z.ress||[]),theo:tg.includes('Théorie')&&!tg.includes('Pratique'),prat:tg.includes('Pratique')||tg.includes('Simulation'),req:cs.length?Math.max(...cs.map(z=>z.requis==null?1:z.requis)):1});
  }
  const dit=(s,q)=>pb.push(q+' '+s.key), N=L.filter(s=>s.neuf);
  for(const s of N){
   const j=new Date(s.d+'T12:00').getDay();
   if(j===0||j===6||s.d<C.debut||s.d>C.fin||C.conges.some(z=>s.d>=z.du&&s.d<=(z.au||z.du))) dit(s,'jour');
   if(s.d<o.debut) dit(s,'avant le départ');
   if(!s.k||(!(s.x.cours||[]).length&&!(s.x.examens||[]).length)) dit(s,'sans cours');
   if(!['08:00-11:00','12:00-15:00','08:00-15:00'].includes(s.x.debut+'-'+s.x.fin)||s.x.minutes!==(s.x.debut+'-'+s.x.fin==='08:00-15:00'?360:180)) dit(s,'heures');
   if(s.tch.length<s.req||new Set(s.tch).size!==s.tch.length) dit(s,'requis');
   for(const t of s.tch){
    const e=ens.get(t), v=((o.dispos[t]||{}).jours||{})[s.d];
    if(!e||!(e.competences||[]).some(n=>+n===+s.k.code)) dit(s,'compétence '+t);
    if(!e||e.statut==='En congé'||e.statut==='Inactif') dit(s,'congé '+t);
    if((o.abs[s.d]||[]).includes(t)) dit(s,'absent '+t);
    if(v==='N'||(v==='AM'&&s.b>11*60)||(v==='PM'&&s.a<12*60)) dit(s,'indisponible '+t);
   }
   for(const z of L) if(z!==s&&z.d===s.d&&z.a<s.b&&s.a<z.b){
    if(z.g===s.g) dit(s,'classe occupée');
    const ens2=o.ensemble&&z.c.code===s.c.code&&z.theo&&s.theo;
    if(!ens2&&z.tch.some(t=>s.tch.includes(t))) dit(s,'enseignant à deux endroits');
    if(!ens2&&z.ress.some(r=>s.ress.includes(r))) dit(s,'équipement en double');
   }
   if(s.prat&&new Set(L.filter(z=>z.d===s.d&&z.prat).map(z=>z.g)).size>o.pratMax) dit(s,'pratique');
  }
  for(const [t,v] of Object.entries(o.dispos)) if(v.maxH>0){const w={};for(const s of L) if(s.tch.includes(t)){const q=new Date(s.d+'T12:00');q.setDate(q.getDate()-(q.getDay()+6)%7);const m=q.toDateString();(w[m]=w[m]||[0,0]);w[m][0]+=s.x.minutes==null?s.b-s.a:s.x.minutes;if(s.neuf)w[m][1]=1;}
   for(const m in w) if(w[m][1]&&w[m][0]>v.maxH*60) pb.push('maximum '+t+' '+m+' '+w[m][0]/60);}
  /* l’ordre : le numéro des cours (comme affiché dans le module), puis les examens ; une nouvelle séance contre toutes les autres */
  const cmp=new Intl.Collator('fr-CA',{sensitivity:'base',numeric:true});
  for(const s of N){const R=s.k.cours.slice().sort((a,b)=>cmp.compare(a.num,b.num)).map(z=>z.id), rg=z=>(z.x.cours||[]).map(i=>R.indexOf(i)).concat((z.x.examens||[]).map(i=>1000+s.k.examens.findIndex(e=>e.id===i)));
   const rs=rg(s);for(const z of L) if(z!==s&&z.c.code===s.c.code&&z.g===s.g){const rz=rg(z);if(!rz.length) continue;const av=z.d+z.x.debut<s.d+s.x.debut;
    if(av?Math.min(...rz)>Math.max(...rs):Math.max(...rz)<Math.min(...rs)) dit(s,'ordre / '+z.x.id);}}
  return {pb,L,N};
 };
 const deBase=()=>G0('cours').map(c=>Object.assign({},c,{seances:XS(c.id)})), dePlan=P=>P.docs.map(d=>Object.assign({},d.doc,{id:d.id,seances:d.doc.extras}));
 const dispos=()=>Object.fromEntries(G0('disponibilites').map(d=>[d.id,d])), H=L=>L.reduce((n,s)=>n+s.x.minutes,0)/60;
 closeDrawer(true);goPage('classes');await wait(150);click($('#ge-open'));await wait(150);
 ok('generator page opens',!!$('#ge-form')&&$$('#ge-classes input').length===5&&!!$('#ge-mods')&&!$('#ge-apercu'));
 ok('generator module order',GE.mods.map(m=>m.code).slice(0,4).join()==='1,2,15,16'&&GE.mods[24].code==='25'&&GE.mods[24].fin&&GE.mods[24].h===60,GE.mods.map(m=>m.code).join());
 /* les 5 classes à vide, sur toute l’année */
 const D=S.data, garde={cours:D.cours,candidatures:D.candidatures,remplacements:D.remplacements,dispos:D.dispos,absProfs:D.absProfs,enseignants:D.enseignants}, remets=()=>Object.assign(D,garde), vide=()=>Object.assign(D,{cours:[],candidatures:[],remplacements:[]});
 const base={classes:groups().map(g=>g.id),debut:'2026-08-10',mode:'ajout',jusqu:'',mods:GE.mods.map(m=>Object.assign({},m)),reg:{par:3,ensemble:true,pratMax:5}};
 const passe=(o,opt)=>{const I=geEntree(o,new Set()), R=geResoudre(I.E), P=gePlan({I,R});return Object.assign({I,R,P,c:geControle(I.E,R)},verifier(dePlan(P),P.cands.map(c=>c.d),Object.assign({neuf:()=>true,debut:o.debut,ensemble:o.reg.ensemble,pratMax:o.reg.pratMax,dispos:D.dispos,abs:D.absProfs},opt)));};
 try{
  vide();D.dispos={};D.absProfs={};
  const A=passe(base), visees=5*comps().reduce((n,k)=>n+modTot(k),0);
  ok('generator: 5 empty classes, every strict rule holds',A.pb.length===0&&A.c.length===0,A.pb.length+' '+A.pb.slice(0,5).join(' | '));
  ok('generator: 5 empty classes, all program hours placed',H(A.N)===visees&&!A.R.manque.length,`${A.N.length} séances, ${H(A.N)} / ${visees} h, ${A.R.manque.length} non placés, ${A.R.hors} hors chargé`);
  ok('generator: every course and exam once a class at least',groups().every(g=>comps().every(k=>(k.cours||[]).concat(k.examens||[]).every(i=>A.N.some(s=>s.g===g.id&&s.c.code==='M'+k.code&&(s.x.cours||s.x.examens).includes(i.id))))));
  ok('generator: same input, same result',JSON.stringify(geResoudre(geEntree(base,new Set()).E))===JSON.stringify(A.R));
  ok('the independent checker sees faults',verifier(dePlan(A.P).map((c,i)=>i?c:Object.assign({},c,{seances:c.seances.map(x=>Object.assign({},x,{date:'2026-10-12'}))})),A.P.cands.map(c=>c.d),{neuf:()=>true,debut:base.debut,ensemble:true,pratMax:5,dispos:{},abs:{}}).pb.length>5);
  const U=passe(Object.assign({},base,{classes:['c119']}));
  ok('generator: one empty class',U.pb.length===0&&H(U.N)===visees/5,`${U.N.length} séances, ${H(U.N)} / ${visees/5} h`);
  /* des contraintes : heures maximales, indisponibilités, absences, un enseignant en congé, 3 classes en pratique, pas de théorie ensemble */
  const j=[];for(let d=parse('2026-08-10');iso(d)<='2027-06-15';d=addDays(d,1)) j.push(iso(d));
  D.dispos={'e-sgagnon':{maxH:12,jours:{}},'e-npelletier':{jours:Object.fromEntries(j.filter((d,i)=>i%7===1).map(d=>[d,'N']))},'e-proy':{maxH:18,jours:Object.fromEntries(j.filter((d,i)=>i%7===2).map(d=>[d,'AM']))},'e-obouchard':{jours:Object.fromEntries(j.filter((d,i)=>i%7===3).map(d=>[d,'PM']))}};
  D.absProfs={'2026-09-01':['e-sgagnon','e-proy'],'2026-10-13':['e-obouchard']};
  const st0=window.__store.get('enseignants/e-tgirard');window.__store.set('enseignants/e-tgirard',Object.assign({},st0,{statut:'En congé'}));D.enseignants=D.enseignants.map(e=>e.id==='e-tgirard'?Object.assign({},e,{statut:'En congé'}):e);
  const B=passe(Object.assign({},base,{reg:{par:3,ensemble:false,pratMax:3}}));window.__store.set('enseignants/e-tgirard',st0);
  ok('generator: tight rules all hold (max hours, N, AM, PM, absent, on leave, 3 in practice)',B.pb.length===0&&B.c.length===0&&B.N.length>800,`${B.N.length} séances, ${H(B.N)} / ${visees} h, ${B.R.manque.length} non placés, ${B.R.essais} essais ${B.pb.slice(0,4).join(' | ')}`);
  ok('generator: what is missing is told, with a reason',H(B.N)+B.R.perdu*3===visees&&B.R.manque.every(m=>GE_POURQUOI[m.pourquoi]));
  /* impossible : un seul enseignant compétent pour M24, dont la pratique en demande deux */
  D.dispos={};D.absProfs={};D.enseignants=garde.enseignants.map(e=>e.id==='e-slavoie'?e:Object.assign({},e,{competences:(e.competences||[]).filter(n=>+n!==24)}));
  const X=passe(Object.assign({},base,{classes:['c119']})), m24=X.R.manque.filter(m=>m.mod==='24');
  ok('generator: impossible course explained',m24.length>1&&m24[0].pourquoi==='comp'&&m24[0].det==='1/2'&&m24.slice(1).every(m=>m.pourquoi==='attente')&&!X.R.manque.some(m=>m.mod!=='24'),JSON.stringify(m24.slice(0,2)));
 }finally{remets();}
 /* Refaire une partie, par la page : verrou, présences et passé intacts */
 const fut=XS('k120-m13').sort((a,b)=>a.date<b.date?-1:1), xv=fut[1], xp=fut[2], kp=`k120-m13_${xp.id}_${xp.date}`, prat=XS('k120-m19').sort((a,b)=>a.date<b.date?-1:1)[2];
 window.__store.set('presences/'+kp,{cours:'k120-m13',creneau:xp.id,date:xp.date,groupe:'c120',statuts:{'el-120-01':'P'}});
 const kc=`k120-m19_${prat.id}_${prat.date}`;
 await col('candidatures').doc(candId(kc,'e-rcote')).set({seance:kc,cours:'k120-m19',groupe:'c120',date:prat.date,debut:prat.debut,fin:prat.fin,enseignant:'e-rcote',statut:'approuve',par:'admin'});await wait(100);
 S.week=monday(parse(xv.date));goPage('calendar');subWeek();await wait(200);openCourse("k120-m13",{key:`k120-m13_${xv.id}_${xv.date}`,date:xv.date,slotId:xv.id});await wait(150);
 ok('lock button in the session window',!!$('#ge-verrou')&&$('#ge-verrou').getAttribute('aria-pressed')==='false');
 click($('#ge-verrou'));await wait(250);
 ok('session locked',XS('k120-m13').find(x=>x.id===xv.id).verrou===true&&$('#ge-verrou').getAttribute('aria-pressed')==='true');
 closeDrawer(true);S.week=baseMonday();subWeek();goPage('classes');await wait(150);click($('#ge-open'));await wait(120);
 const coche=async(sel,v)=>{const x=$(sel);if(!x) throw new Error('missing '+sel);if(x.checked!==v){x.checked=v;x.dispatchEvent(new Event('change',{bubbles:true}));await wait(30);}};
 for(const g of ['c119','c120','c121','c122','c123']) await coche(`#ge-classes [value=${g}]`,g==='c120');
 await coche('[name=ge-mode][value=refaire]',true);pick0('#ge-debut','2027-01-11');await wait(40);
 const mods=['12','13','14','17','19'];for(const m of GE.mods.map(x=>x.code)) await coche(`#ge-mods [data-ge=mod][value="${m}"]`,mods.includes(m));
 await wait(1700); /* la copie des enseignants (x.profs) des vérifications d’avant est écrite */
 const photo=()=>JSON.stringify([...window.__store].filter(([p])=>/^(cours|candidatures|remplacements|presences)\//.test(p)).map(([p,d])=>[p,p.startsWith('cours/')?Object.assign({},d,{seances:XS(p.slice(6)).sort((a,b)=>a.id<b.id?-1:1),extras:0}):d]).sort((a,b)=>a[0]<b[0]?-1:1)), p0=photo();
 click($('#ge-go'));await wait(900);
 ok('preview shown, nothing written',!!$('#ge-apercu')&&photo()===p0,($('#ge-err')||{}).textContent);
 const doit=mods.flatMap(m=>XS('k120-m'+m).filter(x=>x.date>='2027-01-11'&&!x.verrou&&x.id!==xp.id).map(x=>({c:'k120-m'+m,x}))), ids=new Set(GE.res.I.remplace.map(x=>x.x.id)), touche=G0('candidatures').filter(d=>GE.res.I.remplace.some(x=>x.key===d.seance)).length;
 const tx=$('#ge-rempl').textContent;
 ok('replaced sessions counted exactly',ids.size+GE.res.I.ordre.length===doit.length&&doit.filter(d=>!ids.has(d.x.id)).every(d=>GE.res.I.ordre.some(o=>o.x.id===d.x.id))&&tx.includes(pl(ids.size,'séance remplacée','séances remplacées'))&&touche>0&&tx.includes(pl(touche,'candidature touchée','candidatures touchées')),ids.size+' + '+GE.res.I.ordre.length+' / '+doit.length+' '+tx.slice(0,160));
 ok('locked and attended sessions are not in the list',!ids.has(xv.id)&&!ids.has(xp.id)&&/1 séance verrouillée/.test(tx)&&/1 séance à venir avec des présences/.test(tx));
 ok('no conflict and unanswered teachers told',$('#ge-k-c b').textContent==='0'&&!!$('#ge-sans')&&$$('#ge-t-mod tbody tr').length===5&&$$('#ge-t-sem tbody tr').length>3);
 const av=new Map(G0('cours').map(c=>[c.id,XS(c.id)])), nP=GE.res.R.places.length, manq=GE.res.R.manque.length;
 click($('#ge-save'));await wait(2500);
 ok('generation saved',!!$('#ge-fait')&&!!$('#ge-undo')&&!GE.err,GE.err||($('#ge-fait')||{}).textContent);
 const ap=G0('cours'), vieux=new Set([...av].flatMap(([c,L])=>L.map(x=>c+x.id))), nv=ap.flatMap(c=>XS(c.id).filter(x=>!vieux.has(c.id+x.id)).map(x=>x.id));
 ok('only the chosen future sessions are gone',nv.length===nP&&[...av].every(([c,L])=>L.every(x=>{const y=XS(c).find(z=>z.id===x.id);return ids.has(x.id)&&c.startsWith('k120-')?!y||c==='':JSON.stringify(y)===JSON.stringify(x);}))&&!!window.__store.get('presences/'+kp),nv.length+' / '+nP);
 const V=verifier(deBase(),G0('candidatures'),{neuf:id=>nv.includes(id),debut:'2027-01-11',ensemble:true,pratMax:5,dispos:dispos(),abs:{}});
 ok('regenerated sessions pass the independent checker',V.pb.length===0,`${V.N.length} séances, ${manq} non placés ${V.pb.slice(0,6).join(' | ')}`);
 ok('no application left on a removed session',!G0('candidatures').concat(G0('remplacements')).some(d=>/^k120-m(12|13|14|17|19)_/.test(d.seance)&&!XS(d.cours).some(x=>d.seance===d.cours+'_'+x.id+'_'+x.date)));
 await wait(1500);ok('generation in the history',G0('journal').some(d=>JSON.stringify(d).includes('a généré l’horaire')));
 click($('#ge-undo'));await wait(2500);
 ok('undo brings everything back',!$('#ge-fait')&&photo()===p0);
 /* par défaut : seulement ce qui manque ; l’horaire d’exemple est complet */
 await coche('[name=ge-mode][value=ajout]',true);for(const m of GE.mods.map(x=>x.code)) await coche(`#ge-mods [data-ge=mod][value="${m}"]`,true);
 click($('#ge-go'));await wait(900);
 ok('add only: nothing replaced, nothing doubled',!!GE.res&&GE.res.I.remplace.length===0&&/Rien n’est supprimé/.test($('#ge-rempl').textContent)&&GE.res.R.places.every(p=>!XS('k120-m'+p.mod.padStart(2,'0')).some(x=>p.genre==='c'&&(x.cours||[]).some(i=>p.items.includes(i)))),GE.res&&GE.res.R.places.length);
 /* les données changent après l’aperçu : on n’écrit pas */
 await coche('[name=ge-mode][value=refaire]',true);click($('#ge-go'));await wait(900);
 await col('presences').doc(`k120-m19_${prat.id}_${prat.date}`).set({cours:'k120-m19',creneau:prat.id,date:prat.date,groupe:'c120',statuts:{'el-120-01':'P'}});const p1=photo();
 click($('#ge-save'));await wait(900);
 ok('stale preview refused, nothing written',photo()===p1&&/a changé depuis l’aperçu/.test(($('#ge-err')||{textContent:''}).textContent));
 pick0('#ge-debut','2026-10-01');await wait(40);click($('#ge-go'));await wait(200);
 ok('past start date refused',/passée/.test(($('#ge-err')||{textContent:''}).textContent)&&!$('#ge-apercu'));
 S.role='teacher';goPage('calendar');await wait(100);ok('no generator for a teacher',!$('#ge-open')&&geVerrouHTML({extra:{},c:{code:'M1'}})==='');S.role='admin';goPage('calendar');await wait(100);
});
{
 // la fenêtre « Imprimer » et ses feuilles : chaque texte de l’interface a sa traduction (langPrep ne traduit pas la page)
 langPrep(window.__EN);
 const noms=new Set([...groups(),...S.data.eleves,...staff()].map(x=>langNorm(x.nom)).concat(teachers().map(t=>shortName(t.nom))));
 const manque=el=>{const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT), out=new Set();
  while(w.nextNode()){const x=langNorm(w.currentNode.data);if(/[a-zà-ÿ]{3}/i.test(x)&&!w.currentNode.parentElement.closest('style,.pr-org,.pr-ad,.pr-s b,option')&&langT0(x,0)==null&&!noms.has(x))out.add(x);}
  for(const k of ['aria-label','title'])for(const e of el.querySelectorAll('['+k+']')){const x=langNorm(e.getAttribute(k)||'');if(x&&langT0(x,0)==null)out.add(x);}
  return [...out];};
 goPage('calendar');await wait(80);
 for(const f of ['','g:c119','e:e-mleduc']){openPrint();await wait(40);pick0('#pr-who',f);await wait(60);const l=manque($('#drawer')).filter(x=>!noms.has(x));ok('print drawer in English '+(f||'all'),!l.length,l.join(' | ').slice(0,300));}
 for(const doc of ['ensemble','horaire','feuille']){const b=document.createElement('div');b.innerHTML=(doc==='feuille'?attSheet:weekSheet)({week:'2026-10-05',g:'',t:'',doc});
  const l=manque(b).filter(x=>!/^(M[0-9]+ |Autopompe|Camion|Bateau)/.test(x));ok('print sheet in English '+doc,!l.length,l.join(' | ').slice(0,300));}
 click($('#dr-close'));await wait(40);
 // générateur : l’explication d’un choix est sous son titre, pas serrée à côté
 goPage('classes');await wait(80);click($('#ge-open'));await wait(120);
 {const s=[...$$('#ge-form .pk span')], cote=s.filter(x=>x.querySelector('small')&&x.querySelector('small').getBoundingClientRect().left>x.getBoundingClientRect().left+20);
  ok('generator: the explanation is under the title',s.length>=7&&!cote.length,s.length+' / '+cote.length);}
 goPage('calendar');await wait(80);
}
/* ---------- De bout en bout : génération, déplacement, absence, remplacement, vue de l’élève, annulations ---------- */
await bloc('bout en bout',async()=>{
 const ST=window.__store, M='13', C='k121-m13', J=JSON.stringify, D0='2027-01-11', def=comps().find(k=>String(k.code)===M).charge;
 const les=k=>[...ST].filter(([p])=>p.startsWith(k+'/')).map(([p,d])=>Object.assign({},d,{id:p.slice(k.length+1)}));
 const photo=()=>J([...ST].filter(([p,d])=>/^(cours|candidatures|remplacements|presences)\//.test(p)&&!d.abs).map(([p,d])=>[p,p.startsWith('cours/')?Object.assign({},d,{seances:XS(p.slice(6)).sort((a,b)=>a.id<b.id?-1:1),extras:0}):d]).sort((a,b)=>a[0]<b[0]?-1:1));
 const ligne=id=>XS(C).find(x=>x.id===id)||{}, cle=x=>`${C}_${x.id}_${x.date}`, vue=x=>findSess(x.date,cle(x));
 const eleve=f=>{const v=S.loaded.candidatures, c=S.data.candidatures;S.loaded.candidatures=false;S.data.candidatures=[];const r=f();S.loaded.candidatures=v;S.data.candidatures=c;return r;};
 const annuler=async()=>{click($$('.toast button').pop());await wait(500);}, bouge=async(x,ds)=>{$$('.toast').forEach(t=>t.remove());openMove(cle(x),x.date,ds,null);await wait(50);await applyMove();await wait(500);};
 const libre=(de,sauf)=>{for(let d=parse(de);;d=addDays(d,1)){const ds=iso(d);if(ds>'2027-06-14')return '';if(!mvRefus(ds)&&!sauf.includes(ds)&&!sessionsOn(ds).some(o=>o.grp==='c121'))return ds;}};
 S.role='admin';S.dr=null;GE.init=false;GE.res=GE.fait=null;GE.err='';
 /* le chargé du module n’est jamais disponible : d’autres enseignants reçoivent les séances ; il s’est aussi dit absent un jour */
 const comp0=new Map(les('enseignants').map(e=>[e.id,e.competences])), d0=ST.get('disponibilites/'+def), N={};for(let d=parse(D0);iso(d)<='2027-06-15';d=addDays(d,1)) N[iso(d)]='N';
 for(const t of teachers()) await col('enseignants').doc(t.id).update({competences:comps().map(k=>+k.code)});
 await col('disponibilites').doc(def).set({jours:N});
 const anc=XS(C).filter(x=>x.date>=D0), a0=anc[anc.length-1], ra=candId(cle(a0),def);
 await col('remplacements').doc(ra).set({seance:cle(a0),cours:C,groupe:'c121',date:a0.date,enseignant:def,motif:'x',abs:'abs-e2e',maj:'m'});
 await wait(1900);
 const p0=photo(), avant=new Set(XS(C).map(x=>x.id));
 goPage('classes');await wait(150);click($('#ge-open'));await wait(150);
 GE.classes=['c121'];GE.debut=D0;GE.mode='refaire';GE.jusqu='';GE.mods.forEach(m=>{m.on=m.code===M;});await geApercu();await wait(100);
 ok('end to end: preview',!!GE.res&&!GE.res.conflits.length&&GE.res.I.remplace.some(x=>x.x.id===a0.id),GE.err);
 /* 1. enregistrer : une écriture par cours, aucun faux avis, l’élève voit tout de suite le bon nom */
 let w=0;const l0=ST.set.bind(ST);ST.set=(k,v)=>{if(k.startsWith('cours/'))w++;return l0(k,v);};
 await geEnregistre();await wait(60);
 const neufs=()=>XS(C).filter(x=>!avant.has(x.id)), n1=neufs(), juste=x=>J(eleve(()=>tchOf(byId(S.data.cours,C),cle(x))).slice().sort())===J(vue(x).tch.slice().sort());
 ok('end to end: the student sees the generated teachers at once',n1.length>3&&n1.every(x=>!vue(x).tch.includes(def)&&vue(x).tch.length&&juste(x)),n1.length+' '+n1.filter(x=>!juste(x)).length);
 await wait(3500);ST.set=l0;
 ok('end to end: one write for the course, no false change notice',w===1&&neufs().every(x=>!x.modif&&!avModif(vue(x))),w+' '+neufs().filter(x=>x.modif).length);
 ok('end to end: a declared absence outlives the replaced session',ST.has('remplacements/'+ra)&&abAbsent(def,a0.date));
 /* 2. l’enseignant déclare une absence, l’administration déplace la séance : l’absence reste à son jour */
 let x=neufs()[1];const id=x.id, D1=x.date, qui=vue(x).tch[0], r1=candId(cle(x),qui), D2=libre('2027-02-01',[D1]);
 await col('cours').doc(C).update({seances:{[id]:{verrou:true}}});
 await col('remplacements').doc(r1).set({seance:cle(x),cours:C,groupe:'c121',date:D1,enseignant:qui,motif:'Garde',abs:'abs-b',maj:new Date().toISOString()});await wait(80);
 ok('end to end: declared absence, session to fill',staffing(vue(x)).open>=1&&abAbsent(qui,D1));
 await bouge(x,D2);x=ligne(id);
 const cs=les('candidatures').filter(d=>d.seance===cle(x));
 ok('end to end: moved with lock, teacher and automatic withdrawal',x.date===D2&&x.verrou===true&&(x.profs||[]).includes(qui)&&cs.some(d=>d.enseignant===def&&d.statut==='retire'&&d.auto)&&juste(x),J([x,cs]));
 ok('end to end: the absence stays on its day',abAbsent(qui,D1)&&!abAbsent(qui,D2)&&staffing(vue(x)).open===0&&ST.has('remplacements/'+r1),J(staffing(vue(x))));
 openMove(cle(x),x.date,D1,null);await wait(50);
 ok('end to end: moving onto a declared absence warns',/est absent le/.test(($('#drawer .notice.warn')||{textContent:''}).textContent));S.dr=null;render();
 await annuler();x=ligne(id);
 ok('end to end: move undone, the request is back',x.date===D1&&x.verrou===true&&!x.modif&&staffing(vue(x)).remp.includes(qui)&&(ST.get('remplacements/'+r1)||{}).motif==='Garde',J([x.date,x.modif]));
 /* 3. remplacer l’absent, puis déplacer : les deux changements restent annoncés */
 const o=afSuggest(vue(x),staffing(vue(x)))[0];await abRemplacer(vue(x),o.t.id,qui);await wait(1900);x=ligne(id);
 ok('end to end: replaced, the student sees the new teacher',juste(x)&&vue(x).tch.includes(o.t.id)&&!vue(x).tch.includes(qui)&&!!x.modif&&x.modif.quoi.join()==='ens'&&(ST.get('remplacements/'+r1)||{}).regle===true,J([x.profs,x.modif]));
 await bouge(x,D2);await wait(1600);x=ligne(id);
 ok('end to end: moved after a replacement, both changes told',x.date===D2&&x.modif.quoi.slice().sort().join()==='date,ens'&&/^Avant : .*Enseignant : /.test(avTexte(vue(x),avModif(vue(x))))&&juste(x),J(x.modif));
 /* 4. annuler la génération : refusé si des présences sont prises ; sinon rien ne reste, même de la séance déplacée */
 await col('presences').doc(cle(x)).set({cours:C,creneau:id,date:D2,groupe:'c121',statuts:{'el-121-01':'P'}});await wait(50);
 await geAnnule();await wait(100);
 ok('end to end: undo refused when attendance was taken',!!GE.fait&&!!ligne(id).id&&$$('.toast').some(t=>/présences/.test(t.textContent)));
 await col('presences').doc(cle(x)).delete();await wait(50);
 if(GE.fait) await geAnnule();await wait(3500);
 const reste=les('candidatures').filter(d=>String(d.seance).includes('_'+id+'_')).map(d=>d.id);
 ok('end to end: generation undone, exactly as before',!GE.fait&&photo()===p0&&!reste.length,reste.join());
 ok('end to end: the absences remain',abAbsent(def,a0.date)&&abAbsent(qui,D1));
 /* 5. la taille d’un cours reste loin de la limite de la base (1 Mo) */
 const gros=Math.max(...les('cours').map(c=>J(c).length));ok('end to end: a course stays far under 1 MB',gros<200000,gros);
 await col('remplacements').doc(ra).delete();await col('remplacements').doc(r1).delete();
 for(const [k,v] of comp0) await col('enseignants').doc(k).update({competences:v||[]});
 if(d0) await col('disponibilites').doc(def).set(d0);else await col('disponibilites').doc(def).delete();
 GE.init=false;goPage('calendar');await wait(150);
 });
/* accès et renseignements : sauvegarde, restauration, confidentialité, faux avis */
await bloc('acces',async()=>{
 const ST=window.__store, J=x=>JSON.stringify(x), kc='k119-m24', c0=J(ST.get('cours/'+kc)), xid='a20261028pm', key=`${kc}_${xid}_2026-10-28`, cid=candId(key,'e-ybelanger'), rid=candId(key,'e-rcote');
 S.canAdmin=true;S.dr=null;setRole('admin');goPage('calendar');await wait(150);
 const s0=findSess('2026-10-28',key), tit=ensAt(s0.c,sWhen(s0));
 /* un remplaçant ancien (plus de 14 jours) : la séance est à jour et sans avis */
 const vieux='2026-09-01T12:00:00.000Z', d=(t,statut)=>Object.assign(candDoc(s0,t,statut),{maj:vieux});
 for(const x of S.data.candidatures.filter(x=>x.seance===key)) await col('candidatures').doc(x.id).delete();
 await col('cours').doc(kc).update({seances:{[xid]:{profs:['e-ybelanger'],modif:null,verrou:true}}});
 await col('candidatures').doc(cid).set(d('e-ybelanger','approuve'));await col('candidatures').doc(candId(key,tit)).set(d(tit,'retire'));
 await col('remplacements').doc(rid).set({seance:key,cours:kc,groupe:'c119',date:'2026-10-28',enseignant:'e-rcote',motif:null,abs:'abs1',regle:true,maj:vieux});
 const D0=J(ST.get('disponibilites/e-rcote')||null);await col('disponibilites').doc('e-rcote').set({jours:{'2026-10-28':'N'},maxH:17.5,maj:vieux});
 await wait(1800);
 const x0=()=>(ST.get('cours/'+kc).seances||{})[xid], xa=J(x0());
 ok('access: old replacement, no notice',J(x0().profs)==='["e-ybelanger"]'&&!x0().modif,xa);
 const b=JSON.parse(J(await sgSauvegarde())), P=['cours/'+kc,'candidatures/'+cid,'candidatures/'+candId(key,tit),'remplacements/'+rid,'disponibilites/e-rcote'], photo=()=>P.map(p=>J(ST.get(p))), p0=photo();
 ok('backup holds the new fields',b.collections.disponibilites['e-rcote'].maxH===17.5&&b.collections.remplacements[rid].regle===true&&b.collections.cours[kc].seances[xid].verrou===true);
 for(const p of P) await docDel(p);await wait(1500);
 const lu=sgLire(J(b)), cols={cours:{[kc]:lu.cols.cours[kc]}};
 for(const p of P.slice(1)){const [k,id]=p.split('/');(cols[k]=cols[k]||{})[id]=lu.cols[k][id];}
 SGR={cols,mode:'fusionner',nom:'essai.json'};await sgRestaurer();await wait(1800);
 ok('restore gives back the same session, without a false notice',J(photo())===J(p0),J(x0()));
 /* une séance générée n’a jamais eu d’autre enseignant : pas d’avis « Enseignant changé » */
 const autre=teachers().find(t=>t.id!==tit).id, m24=modKey(s0.c), per=PERIODES[0];
 const plan=gePlan({I:{E:{jours:['2027-05-12'],per:[Object.assign({min:perMin(per)},per)],classes:[{id:'c119',mods:[{code:String(m24),def:tit}]}]},remplace:[]},
  R:{places:[{c:0,mod:String(m24),d:0,per:0,genre:'c',items:[mCours(comps().find(k=>+k.code===+m24))[0].id],tch:[autre]}]}}), x=plan.docs[0].doc.extras.find(e=>e.id===plan.neufs[0].xid);
 ok('generated session: teachers already copied, no change to report',J(x.profs)===J([autre])&&abEcart(byId(S.data.cours,kc),x,plan.cands.map(c=>c.d))===null,J([x,abEcart(byId(S.data.cours,kc),x,plan.cands.map(c=>c.d))]));
 const t=confHTML(cfg(),confOpts());
 ok('privacy page tells absences and who reads the reason',/absences déclarées/.test(t)&&/raison/.test(t)&&/heures maximales/.test(t)&&/Entre enseignants/.test(t));
 await col('cours').doc(kc).set(JSON.parse(c0));for(const p of P.slice(1)) await docDel(p);if(D0!=='null') await col('disponibilites').doc('e-rcote').set(JSON.parse(D0));await wait(100);
 function docDel(p){const [k,id]=p.split('/');return col(k).doc(id).delete();}
});
/* retouches après l’essai à l’écran : écrites avant leur correction */
await bloc('écran',async()=>{
 setRole('admin');S.dr=null;goPage('calendar');await wait(120);
 const s=upcomingSessions(60).find(x=>x.extra&&x.tch.length&&x.tch[0]), tt=s.tch[0], av=window.__store.get('disponibilites/'+tt);
 const vers=(()=>{for(let d=addDays(parse(s.date),1);;d=addDays(d,1)){const ds=iso(d);if(!mvRefus(ds))return ds;}})();
 await col('disponibilites').doc(tt).set({jours:{[vers]:'N'},maj:'m'});await wait(100);
 ok('move warns when the teacher answered not available',moveWarnings(s,null,vers,s.start,s.end).some(x=>x.includes(tName(tt))&&/pas disponible/.test(x)),moveWarnings(s,null,vers,s.start,s.end).join(' | '));
 if(av) await col('disponibilites').doc(tt).set(av);else await col('disponibilites').doc(tt).delete();
 const dr={jours:{}}, r=dsApplique(dr,{du:'2026-12-23',au:'2027-01-31',v:['J','','','',''],rem:true});
 ok('typical week tells the first day it changed',r[0]>0&&r[2]>'2027-01-04'&&dr.jours[r[2]]==='J',JSON.stringify(r));
 goPage('classes');S.pg.ge='1';render();await wait(100);
 if($('#ge-go')){const c=$('#ge-classes input');if(c&&!c.checked){c.checked=true;c.dispatchEvent(new Event('change',{bubbles:true}));await wait(40);}click($('#ge-go'));await wait(900);}
 ok('preview takes the keyboard focus',document.activeElement&&document.activeElement.id==='ge-apercu',(document.activeElement||{}).id+' '+!!$('#ge-apercu'));
 GE.res=null;goPage('calendar');await wait(80);
});
/* les textes de la planification ont tous leur version anglaise (le dictionnaire est lu directement, sans changer la langue de la page) */
await bloc('anglais',async()=>{
 if(!window.__PN_EN) await new Promise(r=>{const e=document.createElement('script');e.src='../site/en.js';e.onload=e.onerror=r;document.head.appendChild(e);});
 const src=window.__PN_EN;
 ok('English dictionary readable',!!src);if(!src) return;
 const L=LANG.dict, P=[LANG.pats,LANG.idx,LANG.gen,LANG.enVals,LANG.cache];langPrep(src);
 const m=["2 séance complétée sur 3 cette semaine.", ": elles seront supprimées et refaites. Aucune candidature ni demande de remplacement touchée.", "Annuler cette séance", "Classe 119 a déjà Vie en caserne en après-midi. Glissez plutôt sur cette séance pour les échanger.", "Classe 119 a déjà Vie en caserne en avant-midi. Glissez plutôt sur cette séance pour les échanger.", "Classe 119 a déjà Vie en caserne toute la journée.", "Classe 119 a déjà Vie en caserne toute la journée. Glissez plutôt sur cette séance pour les échanger.", "Déplacer quand même", "Rachel Côté (absent ce jour-là)", "Rachel Côté (déjà pris à ce moment)", "Rachel Côté (hors compétences, déjà pris à ce moment)", "aucun candidat", "demandé", "demandés", "pour 2 séance à combler, selon les disponibilités, les compétences et les heures de chacun.", "pour 2 séances à combler, selon les disponibilités, les compétences et les heures de chacun.", "selon le cours du module", "Échanger quand même", "à combler d’ici 2 jours"].filter(x=>langT0(x,0)==null);
 LANG.dict=L;[LANG.pats,LANG.idx,LANG.gen,LANG.enVals,LANG.cache]=P;
 ok('scheduling texts have an English version',!m.length,m.join(' | '));
});
R.push('ERRS '+JSON.stringify(window.__errs));
const pre=document.createElement('pre');pre.id='results';pre.textContent=R.join('\n');document.body.appendChild(pre);
})();
