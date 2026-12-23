(async()=>{
const R=[];const ok=(name,cond,info)=>R.push((cond?'PASS ':'FAIL ')+name+(info!==undefined?' :: '+info:''));
const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=s=>document.querySelector(s);const $$=s=>[...document.querySelectorAll(s)];
const click=el=>{if(!el)throw new Error('missing element');el.click();};
const navBtn=p=>{if(p!=='params'&&!$('#nav-'+p)&&$('#nav .nav-back'))click($('#nav .nav-back'));const b=$('#nav-'+p);if(b)return b;const g={annee:'calendar',personnel:'eleves',examens:'modules',dispos:'calendar',formation:'examens',sondages:'signatures'}[p];if(g&&$('#nav-'+g))click($('#nav-'+g));return $('#tab-'+p);};
const ptr=(type,x,y,target)=>(target||window).dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,button:0,buttons:type==='pointerup'?0:1,pointerType:'mouse',isPrimary:true}));
const center=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+Math.min(r.height/2,30)];};
const freePoint=cell=>{const r=cell.getBoundingClientRect(),x=r.left+r.width/2;for(let y=Math.min(r.bottom-4,innerHeight-70);y>r.top;y-=8){const el=document.elementFromPoint(x,y);if(el&&el.closest('.wk-cell')===cell&&!el.closest('.cc'))return [x,y];}return [x,r.top+4];};
const dragTo=async(src,target,isCell)=>{src.scrollIntoView({block:'center'});await wait(30);const [x0,y0]=center(src);ptr('pointerdown',x0,y0,src);ptr('pointermove',x0+12,y0+8);const p=isCell?freePoint(target):center(target);ptr('pointermove',p[0],p[1]);return p;};
const setSel=(id,v)=>{const s=$(id);s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));};
const typeIn=(id,v)=>{const i=$(id);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}));};
const store=()=>[...window.__store.entries()];
/* Séances d’un cours telles que la page les voit : tableau extras d’origine + carte seances */
const XS=id=>{const d=window.__store.get('cours/'+id)||{},m=new Map((d.extras||[]).map(x=>[x.id,x]));for(const [k,v] of Object.entries(d.seances||{})){if(!v)m.delete(k);else{const o=Object.assign({},m.get(k),v,{id:k});for(const f of Object.keys(o))if(o[f]===null)delete o[f];m.set(k,o);}}return [...m.values()];};
try{
await wait(400);
ok('banner',/Horaire partagé/.test($('#banner-text').textContent));
ok('nav admin 10 (kept pages)',$$('#nav button').length===10&&!!$('#nav-accueil')&&!/À faire/.test($('#nav').textContent)&&!$('#nav-annee')&&!$('#nav-personnel')&&!$('#nav-examens')&&$$('#nav .nav-sec').length===4&&!!$('#nav-historique')&&$$('#nav button').pop().id==='nav-nouveautes'&&!!$('#nav-comptes')&&!!$('#nav-modules')&&!!$('#nav-affectations')&&!$('#nav-presences'));
ok('home on sign-in',$('#nav-accueil').getAttribute('aria-current')==='page'&&!!$('#main .hm')&&/Bonjour/.test($('#heading').textContent)&&!!$('#hm-today')&&$$('#main .tl-card').length>0,$('#heading').textContent);
ok('home timeline',!!$('#main .tl-now')&&/Maintenant/.test($('#main .tl-now').textContent)&&/Semaine [0-9]+/.test($('#main .hm-year').textContent)&&!!$('#main .hm-year .ring'),($('#main .hm-year')||{}).textContent);
/* IFT1005 (Design et développement Web) : structure HTML5, accessibilité (WCAG), CSS */
ok('ift1005 landmarks',!!$('nav.sidebar[aria-label]')&&$('#heading').tagName==='HEADER'&&$('#main').tagName==='MAIN'&&$('#site-foot').tagName==='FOOTER'&&$$('main').length===1&&!$('aside.sidebar')&&$('#drawer').tagName==='DIV',$('#heading').tagName);
ok('ift1005 skip link',(()=>{const a=$('a.skip');if(!a)return false;click(a);return document.activeElement===$('#main');})(),document.activeElement&&document.activeElement.id);
ok('ift1005 tab title',/^Accueil · PompierNote/.test(document.title),document.title);
ok('ift1005 text sizes in rem',getComputedStyle(document.body).fontSize==='15px'&&getComputedStyle(document.documentElement).fontSize==='16px'&&!/font(-size)?:[^;"{}]*\dpx/.test([...document.querySelectorAll('style')].map(s=>s.textContent).join('').replace(/@media print[\s\S]*?\}\}/g,'')),getComputedStyle(document.body).fontSize);
ok('ift1005 severity not by color only',$$('#main .hm-dot.bad').every(d=>/Urgent/.test(d.parentElement.textContent)));
click(navBtn('classes'));await wait(150);
ok('ift1005 clickable rows',/^Classes · /.test(document.title)&&!$$('#main article[role]').length&&$$('#main .cl-row').length>0&&$$('#main .cl-row').every(r=>r.querySelector(':scope>.row-open[aria-label]'))
  &&$$('#main [role=button]').every(b=>!b.querySelector('button,a[href],input,select,textarea,[tabindex]')),document.title);
ok('ift1005 no inline margins',!$$('#main [style*="margin"],#main [style*="flex:"]').length,$$('#main [style*="margin"],#main [style*="flex:"]').map(e=>e.getAttribute('style')).slice(0,3).join(' | '));
click(navBtn('accueil'));await wait(150);
click($('#hm-cal'));await wait(150);
ok('board',$$('#main .week button.cc').length===41,$$('#main .week button.cc').length);
ok('exam card on board',$$('#main .cc.exam').length===1);
click($('#brand'));await wait(150);
ok('logo goes home',$('#nav-accueil').getAttribute('aria-current')==='page'&&!!$('#main .hm'));
click(navBtn('calendar'));await wait(150);
/* DND */
click($('#pick-g-302'));await wait(40);
ok('chip filter 302',$$('#main .week button.cc').length===20,$$('#main .week button.cc').length);
click($('#fm-e'));await wait(30);
ok('teacher chips',$$('.fchip').length===7,$$('.fchip').length);
click($('#fc-e-tremblay'));await wait(30);
ok('teacher filter',$$('#main .week button.cc').length===8,$$('#main .week button.cc').length);
click($('#fm-g'));await wait(30);
ok('back to all',$$('#main .week button.cc').length===41);
let src=$('.cc[data-key="c-mat-302_s11_2026-10-05"]');
ok('draggable',!!src&&src.dataset.drag==='1'&&!src.hasAttribute('draggable'));
const q=$('.cc[data-key="c-fra-302_s14_2026-10-05"]');q.scrollIntoView({block:'center'});await wait(30);const [qx,qy]=center(q);
ptr('pointerdown',qx,qy,q);ptr('pointermove',qx+9,qy+4);ptr('pointerup',qx+9,qy+4);await wait(40);
ok('quick release no freeze',!$('.drag-ghost')&&!$('.cc.dragging')&&$('#drawer').hidden&&!document.body.classList.contains('is-dragging'));
const cell=$('.wk-cell[data-date="2026-10-07"][data-grp="g-302"]');
let pt=await dragTo(src,cell,true);
ok('drop highlight',cell.classList.contains('drop-ok')&&!!$('.drag-ghost')&&src.classList.contains('dragging'));
ptr('pointerup',pt[0],pt[1]);await wait(40);
ok('drag cleaned',!$('.drag-ghost')&&!$('.cc.dragging')&&!document.body.classList.contains('is-dragging'));
ok('move dialog',/Déplacer un cours/.test($('#drawer').textContent)&&$('#drawer').classList.contains('sh-bottom'));
ok('move warns',/Groupe 302 a déjà Français/.test($('#drawer').textContent));
const ts=$('#mv-time');ts.value='13:45-15:00';ts.dispatchEvent(new Event('change',{bubbles:true}));await wait(30);
ok('time change clears group warning',!/Groupe 302 a déjà/.test($('#drawer').textContent)||/Science/.test($('#drawer').textContent),$('#drawer .notice')&&$('#drawer .notice').textContent);
click($('[data-act=mv-apply]'));await wait(150);
let m=window.__store.get('cours/c-mat-302');
ok('moved once',m.annulees.includes('2026-10-05@s11')&&XS('c-mat-302').some(x=>x.date==='2026-10-07'&&x.debut==='13:45'&&x.de==='2026-10-05@s11'),JSON.stringify(XS('c-mat-302')));
ok('moved chips',/Déplacé au mercredi 7/.test($('#main').textContent)&&/Déplacé ici/.test($('#main').textContent));
click($$('.toast button').pop());await wait(150);
m=window.__store.get('cours/c-mat-302');
ok('undo',m.annulees.length===0&&XS('c-mat-302').length===0,JSON.stringify(m.annulees));
const a=$('.cc[data-key="c-sci-302_s12_2026-10-05"]'), bc=$('.cc[data-key="c-his-302_s13_2026-10-05"]');
pt=await dragTo(a,bc,false);ok('swap highlight',bc.classList.contains('drop-swap'));
ptr('pointerup',pt[0],pt[1]);await wait(40);
ok('swap dialog',/Échanger deux cours/.test($('#drawer').textContent));
click($('input[name=mv-scope][value=weekly]'));await wait(30);
click($('[data-act=mv-apply]'));await wait(150);
const sci=window.__store.get('cours/c-sci-302'), his=window.__store.get('cours/c-his-302');
ok('swap weekly',sci.creneaux.some(s=>s.id==='s12'&&s.au==='2026-10-04')&&sci.creneaux.some(s=>s.jour===1&&s.debut==='12:15'&&s.du==='2026-10-05')&&his.creneaux.some(s=>s.jour===1&&s.debut==='09:45'&&s.du==='2026-10-05'));
const titles=()=>[...$$('.wk-cell[data-grp="g-302"]')[0].querySelectorAll('.cc strong')].map(x=>{const k=x.querySelector('.cc-code');return k?x.textContent.slice(k.textContent.length).trim():x.textContent;});
ok('board after swap',titles()[1]==='Histoire du Québec et du Canada'&&titles()[2]==='Science et technologie',titles().join('|'));
click($('#w-prev'));await wait(50);
ok('past week unchanged',titles()[1]==='Science et technologie'&&titles()[2]==='Histoire du Québec et du Canada',titles().join('|'));
click($('#w-today'));await wait(50);
document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));await wait(50);
ok('arrow key',/12 – 16 octobre/.test($('.wk-range').textContent),$('.wk-range').textContent);
click($('#w-today'));await wait(50);
click($('.cell-add[data-date="2026-10-06"][data-g="g-302"]'));await wait(40);
ok('add-at preset',$('#c-groupe')&&$('#c-groupe').value==='g-302'&&$('#c-j-0').value==='2',$('#c-d-0')&&$('#c-d-0').value);
click($('#dr-close'));await wait(30);
click($('.cc[data-key="c-fra-302_s14_2026-10-05"]'));await wait(40);
click($('[data-act=move-open]'));await wait(40);
ok('move from drawer',$('#drawer').classList.contains('sh-bottom')&&!!$('#mv-day'));
const dsel=$('#mv-day');dsel.value='2026-10-09';dsel.dispatchEvent(new Event('change',{bubbles:true}));await wait(30);
click($('[data-act=mv-apply]'));await wait(150);
ok('moved via drawer',XS('c-fra-302').some(x=>x.date==='2026-10-09'));
click($('.cc[data-key="c-fra-302_s14_2026-10-05"]'));await wait(40);
ok('extras listed',/Changements ponctuels/.test($('#drawer').textContent));
click($('[data-act=x-extra]'));await wait(150);
ok('extra reverted',XS('c-fra-302').length===0&&window.__store.get('cours/c-fra-302').annulees.length===0);
click($('#dr-close'));await wait(30);
/* SIZE */
ok('density choice shown',!!$('#sz-d')&&$('#sz-d').getAttribute('aria-pressed')==='true'&&$('#sz-c').getAttribute('aria-pressed')==='false');
const metaVisible=()=>{const m=$('#main .week .cc-meta');return m&&getComputedStyle(m).display!=='none';};
ok('detailed meta visible',metaVisible());
const h1=$('#main .week').getBoundingClientRect().height;
click($('#sz-c'));await wait(60);
ok('compact on',!!$('#main .week.compact')&&$('#sz-c').getAttribute('aria-pressed')==='true');
ok('compact hides meta',!metaVisible());
await wait(400);
const h2=$('#main .week').getBoundingClientRect().height;
ok('compact smaller',h2<h1*0.75,Math.round(h1)+' -> '+Math.round(h2));
ok('compact moment',getComputedStyle($('#main .week .cc-time')).display!=='none'&&/^(Avant-midi|Après-midi|Toute la journée)$/.test($('#main .week .cc-time').textContent));
ok('status dot',!!$('#main .week .cc[data-st="done"]'));
document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'+',bubbles:true}));await wait(400);
ok('plus key expands',!$('#main .week.compact')&&metaVisible());
document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'-',bubbles:true}));await wait(60);
ok('minus key reduces',!!$('#main .week.compact'));
click($('[data-role=teacher]'));await wait(60);
ok('role change goes home',!!$('#main .hm')&&!!$('#sel-teacher'));
click(navBtn('calendar'));await wait(60);
ok('teacher compact kept',!!$('#main .week.compact')&&!!$('#sz-d'));
click($('[data-role=admin]'));await wait(60);click(navBtn('calendar'));await wait(60);
click($('#sz-d'));await wait(400);
ok('back to detailed',!$('#main .week.compact'));
// calendar course + attendance
click($('#pick-g-301'));await wait(40);
click($('#main .week button.cc:not(.exam)'));await wait(40);
ok('course drawer',!!$('#c-titre'));
click($('[data-act=goto-att]'));await wait(40);
ok('att drawer',$$('.att-list li').length===10);
click($('#dr-close'));await wait(30);
click($('#pick-g-301'));await wait(30);
// exam from board
click($('#main .cc.exam'));await wait(40);
ok('exam drawer',$('#x-titre')&&$('#x-titre').value==='Oral en anglais');
click($('#dr-close'));await wait(30);
// classes
click(navBtn('classes'));await wait(40);
ok('classes page',$$('.cl-row').length===2&&!!$('.cl-hd'));
click($('#cl-g-301'));await wait(80);click($('#fi-tab-cours'));await wait(60);
ok('class courses table',$$('select[data-assign]').length===6);
const sel=$('select[data-assign="c-mat-301"]');sel.value='e-roy';sel.dispatchEvent(new Event('change',{bubbles:true}));await wait(120);
ok('assign teacher',window.__store.get('cours/c-mat-301').enseignant==='e-roy');
// élèves
click(navBtn('eleves'));await wait(80);
ok('students table',$$('#main tbody tr').length===20,$$('#main tbody tr').length);
typeIn('#s-q','nath');await wait(40);
ok('search',$$('#main tbody tr').length===1&&/Nathan/.test($('#main tbody').textContent));
ok('search kept',$('#s-q').value==='nath');
click($('#main tbody .link'));await wait(450);
/* le taux et les retards attendus, comptés à part depuis la base */
{const v=store().filter(([k,p])=>k.startsWith('presences/')&&p.date<='2026-10-09').map(([,p])=>(p.statuts||{})['el-301-06']).filter(Boolean), n=c=>v.filter(x=>x===c).length, st=l=>{const d=$$('.fh-stats>div').find(x=>x.querySelector('dt').textContent===l);return d?d.querySelector('dd').textContent.trim():'';}, t='Présence '+st('Présence')+' · Retards '+st('Retards');
 ok('student fiche + stats',!!$('.dos')&&v.length>=10&&+(t.match(/(\d+) %/)||[])[1]===Math.round((n('P')+n('R'))/v.length*100)&&/^\d+$/.test(st('Retards'))&&+st('Retards')===n('R')&&!/absence/i.test($('#main').textContent)&&$('#drawer').hidden,t+' / '+v.join(''));}
ok('fiche nav with search',$('#fi-prev').disabled&&$('#fi-next').disabled&&/1 sur 1/.test($('.fiche-nav').textContent));
click($('#fi-edit'));await wait(60);
typeIn('#st-parent','Line Ouellet');$('#st-form').requestSubmit();await wait(120);
ok('student saved',window.__store.get('eleves/el-301-06').parent==='Line Ouellet'&&/Line Ouellet/.test($('#main').textContent));
click($('#fi-back'));for(let i=0;i<40&&!(!$('.fiche')&&$$('#main tbody tr').length===1);i++)await wait(100);
ok('back to list',!$('.fiche')&&$$('#main tbody tr').length===1&&$('#s-q').value==='nath');
// personnel
click(navBtn('personnel'));await wait(40);
ok('staff table',$$('#main tbody tr').length===8);
ok('private phone shown',/418 555-0110/.test($('#main').textContent));
{const tr=$('#main tr.row-link');click(tr&&tr.children[2]);}await wait(80);
ok('staff row click',!!$('.fiche')&&!!$('#fi-name'));
click($('#fi-back'));await wait(80);
click($('[data-act=new-staff]'));await wait(40);
typeIn('#sf-nom','Paul Gendron');typeIn('#sf-tel','418 555-0199');$('#sf-form').requestSubmit();await wait(150);
const pg=store().find(([k,v])=>k.startsWith('enseignants/')&&v.nom==='Paul Gendron');
ok('staff added',!!pg&&window.__store.get('dossiers-personnel/'+pg[0].split('/')[1]).telephone==='418 555-0199');
// présences (dans les classes)
click(navBtn('classes'));await wait(120);
ok('class att cards',$$('.cl-row').length===2&&/Présence/.test($('.cl-hd').textContent)&&!!$('#cl-g-301 .cl-rate')&&!$('.att-card')&&!!$('#pp-mois'));
click($('#pp-annee'));await wait(40);
ok('class att rate',/%/.test($('#cl-g-301 .cl-rate').textContent),$('#cl-g-301 .cl-rate').textContent);
click($('#cl-g-301'));await wait(100);
ok('class att table',$$('.fiche-tabs button').length===5&&$$('.st-row').some(r=>/Nathan Ouellet/.test(r.textContent))&&/Présence/.test($('.st-hd').textContent)&&/Retards/.test($('.st-hd').textContent)&&!/Absences/.test($('.st-hd').textContent)&&$('#pp-annee').getAttribute('aria-pressed')==='true');
click($('#fi-tab-rattraper'));await wait(60);
ok('missing list',$$('[data-act=open-att]').length>=3,$$('[data-act=open-att]').length);
click($('[data-act=open-att]'));await wait(60);
ok('open missing att',$$('.att-list li').length===10);
click($('[data-act=att-all]'));await wait(20);click($('[data-act=att-save]'));await wait(150);
click($('#dr-close'));await wait(30);
click($('#fi-back'));await wait(60);
click(navBtn('personnel'));await wait(60);
click($('#pt-personnel'));await wait(40);
ok('staff att list',$$('.att-list li').length>=8,$$('.att-list li').length);
click($('#sd-0'));await wait(30);
click($('.att-list li [data-v=A]'));await wait(20);
click($('[data-act=sp-save]'));await wait(150);
const sp=Object.entries(window.__store.get('presences-personnel/'+$('#sd-0').dataset.date)?.statuts||{});
ok('staff att saved',sp.some(([k,v])=>v==='A'),JSON.stringify(sp).slice(0,90));
// examens
click(navBtn('examens'));await wait(40);
{const d=new Date(),td=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');const nm=d.getHours()*60+d.getMinutes(),up=Math.min(25,[...window.__store].filter(([k,v])=>k.startsWith('examens/')&&!v.seance&&(v.date>td||(v.date===td&&(+String(v.debut).slice(0,2)*60+ +String(v.debut).slice(3,5))>nm))).length);
ok('exams upcoming',$$('#main [data-act=exam]').length===up,$$('#main [data-act=exam]').length+' / '+up);}
click($('[data-act=new-exam]'));await wait(40);
setSel('#x-cours','c-fra-301');$('#x-cours').dispatchEvent(new Event('input',{bubbles:true}));await wait(30);
typeIn('#x-date','2026-10-12');await wait(30);
$('#x-form').requestSubmit();await wait(40);
ok('exam on holiday refused',/Action de grâce/.test($('#drawer').textContent));
typeIn('#x-date','2026-10-13');await wait(30);
ok('exam times filled',$('#x-debut').value==='09:45',$('#x-debut').value);
$('#x-form').requestSubmit();await wait(150);
ok('exam created',store().some(([k,v])=>k.startsWith('examens/')&&v.cours==='c-fra-301'&&v.date==='2026-10-13'));
// calendrier scolaire
click(navBtn('annee'));await wait(40);
ok('year kpis',/Étape 1/.test($('#main').textContent)&&/Action de grâce/.test($('#main').textContent));
$('#p-enom').value='Test étape';$('#p-edu').value='2027-06-01';$('#p-eau').value='2027-06-10';$('#p-enom').closest('form').requestSubmit();await wait(150);
ok('etape added',window.__store.get('config/ecole').etapes.length===4);
// enseignant
click($('[data-role=teacher]'));await wait(60);
ok('teacher nav',$$('#nav button').length===5&&!$('#nav-dispos')&&!!$('#nav-profil')&&!!$('#nav-mescours')&&!!$('#nav-examens'));
ok('teacher looks like the student space (top band, tabs)',document.documentElement.classList.contains('mode-ens')&&getComputedStyle($('.app')).display==='block'&&getComputedStyle($('#nav')).flexDirection==='row'&&getComputedStyle($('#nav-calendar').closest('li')).display!=='none'&&getComputedStyle($('#nav-profil').closest('li')).display==='none'&&!$('#ens-date').hidden);
click(navBtn('calendar'));await wait(60);
ok('teacher board',$$('#main .week button.cc').length>0);
{const c=$$('#main .week button.cc').find(b=>!b.classList.contains('exam'));click(c);await wait(60);const r=(e=>({left:e.offsetLeft,top:e.offsetTop,right:e.offsetLeft+e.offsetWidth,bottom:e.offsetTop+e.offsetHeight,width:e.offsetWidth,height:e.offsetHeight}))($('#drawer'));
 ok('teacher card: side panel',$('#drawer').classList.contains('sh-side')&&Math.round(r.width)===600&&Math.round(r.right)===innerWidth&&Math.round(r.height)===innerHeight,Math.round(r.width));
 click($('#dr-close'));await wait(30);}
click(navBtn('examens'));await wait(40);
ok('teacher exams',$$('#main [data-act=exam]').length>=1||/Aucun examen/.test($('#main').textContent));
// élève : son propre espace (27-eleve.js), dans une ombre ; l’administration le voit en aperçu
click($('[data-role=student]'));await wait(150);
{const E=$('#ee')&&$('#ee').shadowRoot, q=s=>E?E.querySelector(s):null;
 ok('student space',document.body.classList.contains('ee-on')&&!!q('.bandeau')&&q('#onglets').querySelectorAll('button').length===3&&getComputedStyle($('.app')).display==='none',document.body.className);
 ok('student preview bar',!!q('#apercu')&&!q('#apercu').hidden&&!!q('#ap-eleve')&&!!q('#apercu [data-role=admin]'));
 click(q('[data-vue=horaire]'));await wait(60);
 click(q('#vue .cc'));await wait(60);
 ok('student course sheet',!q('#feuille').hidden&&!!q('#f-titre')&&q('#vue').inert);
 click(q('[data-fermer]'));await wait(30);
 ok('student sheet closed',q('#feuille').hidden&&!q('#vue').inert);
 click(q('#apercu [data-role=admin]'));await wait(150);
 ok('student space left',!document.body.classList.contains('ee-on')&&$('#ee').hidden&&getComputedStyle($('.app')).display!=='none'&&location.hash==='',location.hash);
}
// clear
click($('[data-role=admin]'));await wait(60);
click($('#notices [data-act=clear-ex]'));await wait(30);
click($('[data-act=clear-ex-yes]'));await wait(1500);
const left=[...window.__store.values()].filter(v=>v.exemple).length;
ok('examples cleared',left===0,left);
ok('own kept',store().some(([k,v])=>v.nom==='Paul Gendron'));
/* ---------- sauvegarde complète et restauration (21-sauvegarde.js) ; horaire en fichier .ics (19-agenda.js) ---------- */
{const U0=window.claude.use, grab=()=>{window.__saved=null;window.claude.use=async n=>n==='downloads'?{save:async o=>{window.__saved=o;}}:U0(n);};
 const until=async(f,n)=>{for(let i=0;i<(n||150)&&!f();i++) await wait(100);};
 const saved=async()=>{await until(()=>!!window.__saved);const sv=window.__saved;return {name:sv?sv.filename:'',txt:sv&&sv.data&&sv.data.text?await sv.data.text():''};};
 const colsOf=()=>{const m={};for(const k of window.__store.keys()){const p=k.split('/');if(p.length===2)(m[p[0]]=m[p[0]]||[]).push(p[1]);}return m;};
 const ids=m=>Object.keys(m||{}).sort().join('|');
 const J=v=>JSON.stringify(v);
 const donnees=async()=>{if(!$('#ps-donnees')){click($('#nav-params'));await wait(150);}click($('#ps-donnees'));await wait(150);};
 const pickFile=async(obj,name)=>{const i=$('#p-rs-file'),dt=new DataTransfer();dt.items.add(new File([typeof obj==='string'?obj:J(obj)],name,{type:'application/json'}));i.files=dt.files;const s0=SGR;const fx=dt.files[0];i.dispatchEvent(new Event('change',{bubbles:true}));/* attend une vraie lecture du fichier : le temps simulé peut avancer plus vite qu’elle */await fx.text();await until(()=>SGR!==s0,2500);await wait(150);};
 const restore=async(mode,word)=>{click($(mode==='remplacer'?'#p-rs-remp':'#p-rs-fusion'));await wait(80);$('#p-rs-ok').value=word;$('#p-rs-go').closest('form').requestSubmit();await wait(150);await until(()=>!$('#rs-prog'));await wait(500);};
 const journal=re=>[...window.__store.entries()].filter(([k])=>k.startsWith('journal/')).some(([,v])=>Object.values(v.ev||{}).some(e=>e.cat==='donnees'&&re.test(e.txt)));
 /* les collections de la sauvegarde (21-sauvegarde.js, SG_COLS) ; les autres, d’anciens modules, ne sont plus dans le site */
 const ALL=['config','groupes','eleves','enseignants','dossiers-personnel','cours','examens','profs-absents','presences','presences-eleves','presences-personnel','presences-qr','candidatures','remplacements','disponibilites','comptes','demandes','journal'];
 window.__store.set('config/proprietaire',{uid:'u-proprio'});
 // 1. l’exportation « Toutes les données » : chaque collection de la base, document par document
 await donnees();grab();click($('#p-exp-json'));
 const f1=await saved();let E1=null;try{E1=JSON.parse(f1.txt);}catch(e){}
 const C0=Object.fromEntries(Object.entries(colsOf()).filter(([k])=>ALL.includes(k)));
 ok('backup: file and format',!!E1&&/^pompiernote-sauvegarde-2026-10-09\.json$/.test(f1.name)&&E1.version===2&&E1.site==='PompierNote'&&/^2026-10-09T/.test(E1.date)&&'ecole' in E1&&!!E1.collections,f1.name);
 ok('backup: every collection',!!E1&&ALL.every(k=>E1.collections[k]&&typeof E1.collections[k]==='object')&&Object.keys(C0).every(k=>k in E1.collections),E1&&ALL.filter(k=>!E1.collections[k]).concat(Object.keys(C0).filter(k=>!(k in E1.collections))).join(','));
 ok('backup: every document',!!E1&&Object.keys(C0).filter(k=>k!=='journal').every(k=>ids(E1.collections[k])===C0[k].slice().sort().join('|')&&C0[k].every(id=>J(E1.collections[k][id])===J(window.__store.get(k+'/'+id))))&&E1.collections.config.proprietaire.uid==='u-proprio',E1&&Object.keys(C0).filter(k=>ids(E1.collections[k])!==C0[k].slice().sort().join('|')).join(','));
 // 2. fusionner : la sauvegarde d’exemple revient, ce qui a été ajouté depuis reste ; config/proprietaire ne change jamais
 const B={version:2,site:'PompierNote',date:'2026-10-01T16:30:00.000Z',ecole:'Collège Exemple',collections:{config:{proprietaire:{uid:'pirate'}}}};
 for(const d of window.__SEED){const [k,id]=d.path.split('/');(B.collections[k]=B.collections[k]||{})[id]=d.data;}
 const nB=window.__SEED.length;
 await pickFile('pas du JSON','x.json');
 ok('restore: bad file refused',!!$('#p-rs-err')&&/JSON invalide/.test($('#p-rs-err').textContent)&&!$('#p-rs-go'));
 await pickFile(B,'exemple.json');
 const tx=($('#p-restore')||{}).textContent||'';
 ok('restore: summary before anything',!!$('#p-rs-go')&&$('#p-rs-fusion').checked&&!$('#p-rs-remp').checked&&/exemple\.json/.test(tx)&&/1(er)? octobre 2026/.test(tx)&&/Collège Exemple/.test(tx)&&new RegExp('Documents'+nB).test(tx.replace(/\s/g,''))&&/Horaire \(modules et séances\)\s*12/.test(tx)&&/RESTAURER/.test(tx),tx.slice(0,300));
 $('#p-rs-ok').value='oui';$('#p-rs-go').closest('form').requestSubmit();await wait(300);
 ok('restore: needs the word',!!$('#p-rs-err')&&/RESTAURER/.test($('#p-rs-err').textContent)&&!window.__store.has('groupes/g-301'));
 await restore('fusionner','restaurer');
 const back=window.__SEED.filter(d=>J(window.__store.get(d.path))!==J(d.data)).map(d=>d.path);
 ok('restore merge: backup documents back',!back.length&&!$('#rs-prog')&&/Restauration terminée/.test($('#p-restore').textContent),back.slice(0,5).join(','));
 ok('restore merge: the rest is kept',store().some(([k,v])=>k.startsWith('enseignants/')&&v.nom==='Paul Gendron')&&Object.keys(C0).every(k=>C0[k].every(id=>window.__store.has(k+'/'+id))));
 ok('restore merge: owner never restored',J(window.__store.get('config/proprietaire'))===J({uid:'u-proprio'}));
 ok('restore merge: in the history',journal(/a restauré une sauvegarde \(fusionner\)/));
 // 3. l’horaire en fichier .ics : classe (administration), enseignant (Mon horaire), élève (son onglet Horaire)
 const db=await U0('db');await db.collection('cours').doc('c-mat-301').update({annulees:['2026-10-13@s21']});await wait(300);
 const C=window.__store.get('config/ecole'), off=ds=>(C.conges||[]).some(k=>ds>=k.du&&ds<=(k.au||k.du))||ds<C.debut||ds>C.fin;
 const ymd=d=>d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0'), isoD=d=>ymd(d).replace(/(\d{4})(\d\d)(\d\d)/,'$1-$2-$3');
 /* les UID attendus des créneaux d’un cours, calculés à part depuis la base */
 const want=cid=>{const c=window.__store.get('cours/'+cid), out=[];for(let d=new Date(2026,9,9);isoD(d)<=C.fin;d.setDate(d.getDate()+1)){const j=(d.getDay()+6)%7+1, ds=isoD(d);if(j>5||off(ds))continue;for(const s of c.creneaux)if(+s.jour===j&&!(c.annulees||[]).includes(ds+'@'+s.id))out.push(`${cid}-${s.id}-${ymd(d)}@pompiernote`);}return out;};
 const icsParse=txt=>{const L=txt.split('\r\n'), last=L.pop(), U=[];for(const l of L){if(l.startsWith(' '))U[U.length-1]+=l.slice(1);else U.push(l);}
   const st=[];let bal=true;for(const l of U){if(l.startsWith('BEGIN:'))st.push(l.slice(6));else if(l.startsWith('END:')&&st.pop()!==l.slice(4))bal=false;}
   const ev=[];let cur=null;for(const l of U){if(l==='BEGIN:VEVENT')cur={};else if(l==='END:VEVENT'){ev.push(cur);cur=null;}else if(cur){const i=l.indexOf(':'), k=l.slice(0,i);cur[k.split(';')[0]]={p:k,v:l.slice(i+1)};}}
   return {L,U,bal:bal&&!st.length&&U[0]==='BEGIN:VCALENDAR'&&U[U.length-1]==='END:VCALENDAR',crlf:last===''&&!/\r(?!\n)|[^\r]\n/.test(txt),long:L.filter(l=>new TextEncoder().encode(l).length>75).length,ev,uid:new Set(ev.map(e=>e.UID&&e.UID.v))};};
 const valid=(n,x)=>ok(n+': valid iCalendar',x.bal&&x.crlf&&!x.long&&x.ev.length>0&&x.uid.size===x.ev.length&&x.ev.every(e=>e.UID&&e.DTSTAMP&&/^DTSTART;TZID=America\/Montreal$/.test(e.DTSTART.p)&&/^DTEND;TZID=America\/Montreal$/.test(e.DTEND.p)&&e.SUMMARY)&&x.U.includes('TZID:America/Montreal')&&x.U.filter(l=>l==='BEGIN:VEVENT').length===x.ev.length,[x.bal,x.crlf,x.long,x.ev.length,x.uid.size].join(' '));
 click(navBtn('calendar'));await wait(150);if($('#pick-g-301'))click($('#pick-g-301'));else{S.fmode='g';S.filtre='g:g-301';render();}await wait(150);
 ok('ics: button for the chosen class',!!$('#ics-btn')&&$('#ics-btn').dataset.id==='g-301');
 grab();click($('#ics-btn'));const f2=await saved(), X=icsParse(f2.txt);
 valid('ics class',X);
 const sess=(()=>{let n=0;for(const s of sessionsBetween('2026-10-09',C.fin))if(s.grp==='g-301'&&!s.cancelled)n++;return n+S.data.examens.filter(e=>!e.seance&&e.date>='2026-10-09'&&e.date<=C.fin&&examItem(e).grp==='g-301').length;})();
 const mine=[...X.uid].filter(u=>/^c-(mat|fra|sci|his|ang|eps)-301-/.test(u)).sort().join('|'), exp=['mat','fra','sci','his','ang','eps'].flatMap(k=>want('c-'+k+'-301')).sort().join('|');
 ok('ics class: one VEVENT per upcoming session',f2.name==='horaire-groupe-301.ics'&&X.ev.length===sess&&mine===exp&&X.uid.has('examen-x-mat-301@pompiernote')&&!X.uid.has('examen-x-ang-301@pompiernote'),[f2.name,X.ev.length,sess,mine.split('|').length,exp.split('|').length].join(' '));
 ok('ics class: cancelled session left out',!X.uid.has('c-mat-301-s21-20261013@pompiernote')&&X.uid.has('c-mat-301-s21-20261020@pompiernote'));
 const E=u=>X.ev.find(e=>e.UID.v===u)||{};
 ok('ics class: summary, place, escaping',E('c-ang-301-s23-20261013@pompiernote').SUMMARY.v==='ANG Anglais\\, langue seconde'&&E('c-ang-301-s23-20261013@pompiernote').LOCATION.v==='B-118'&&/Classe : Groupe 301/.test(E('c-ang-301-s23-20261013@pompiernote').DESCRIPTION.v)&&/\\n/.test(E('c-ang-301-s23-20261013@pompiernote').DESCRIPTION.v)&&/^Examen de mi-étape · MAT Mathématiques$/.test(E('examen-x-mat-301@pompiernote').SUMMARY.v),J(E('c-ang-301-s23-20261013@pompiernote')));
 /* heure locale : le VTIMEZONE du fichier donne la bonne heure UTC un jour d’heure avancée (octobre) et un jour d’heure normale (décembre) */
 const tz=(()=>{const z=X.U.slice(X.U.indexOf('BEGIN:VTIMEZONE'),X.U.indexOf('END:VTIMEZONE')), blk=n=>{const i=z.indexOf('BEGIN:'+n), g=k=>(z.slice(i).find(l=>l.startsWith(k+':'))||'').slice(k.length+1);const r=/BYMONTH=(\d+);BYDAY=(\d)SU/.exec(g('RRULE'))||[];return {to:g('TZOFFSETTO'),m:+r[1],n:+r[2],h:+g('DTSTART').slice(9,11)};};return {d:blk('DAYLIGHT'),s:blk('STANDARD')};})();
 const nthSun=(y,m,n)=>{const d=new Date(y,m-1,1);while(d.getDay()!==0)d.setDate(d.getDate()+1);d.setDate(d.getDate()+7*(n-1));return ymd(d);};
 const utc=v=>{const [,y,mo,d,h,mi]=/(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)/.exec(v).map(Number), k=v.slice(0,8), dst=k>=nthSun(y,tz.d.m,tz.d.n)&&k<nthSun(y,tz.s.m,tz.s.n), o=dst?tz.d.to:tz.s.to, off=(o[0]==='-'?-1:1)*(+o.slice(1,3)*60+ +o.slice(3,5));return Date.UTC(y,mo-1,d,h,mi)-off*60000;};
 const mtl=t=>new Intl.DateTimeFormat('fr-CA',{timeZone:'America/Montreal',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(t)).replace(/\D/g,'');
 const oct=E('c-mat-301-s21-20261020@pompiernote'), dec=E('c-mat-301-s21-20261208@pompiernote');
 ok('ics class: local time, daylight saving day',!!oct.DTSTART&&oct.DTSTART.v==='20261020T081500'&&oct.DTEND.v==='20261020T093000'&&mtl(utc(oct.DTSTART.v))==='0815'&&new Date(utc(oct.DTSTART.v)).toISOString()==='2026-10-20T12:15:00.000Z',oct.DTSTART&&oct.DTSTART.v+' '+new Date(utc(oct.DTSTART.v)).toISOString());
 ok('ics class: local time, standard time day',!!dec.DTSTART&&dec.DTSTART.v==='20261208T081500'&&mtl(utc(dec.DTSTART.v))==='0815'&&new Date(utc(dec.DTSTART.v)).toISOString()==='2026-12-08T13:15:00.000Z'&&tz.d.to==='-0400'&&tz.s.to==='-0500'&&tz.d.h===2&&tz.s.h===2,dec.DTSTART&&dec.DTSTART.v);
 {const s='Évaluation pratique ; échelles, « autopompe » et 🚒 '.repeat(4), F=agFold('DESCRIPTION:'+agTxt(s)), ls=F.split('\r\n'), un=ls.map((l,i)=>i?l.slice(1):l).join('');
  ok('ics: text escaping and 75-octet folding',agTxt('a,b;c\\d\ne')==='a\\,b\\;c\\\\d\\ne'&&ls.length>3&&ls.every(l=>new TextEncoder().encode(l).length<=75&&!/[\uD800-\uDFFF]/.test(l.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g,'')))&&ls.slice(1).every(l=>l[0]===' ')&&un==='DESCRIPTION:'+agTxt(s),ls.map(l=>new TextEncoder().encode(l).length).join(','));}
 S.filtre='';render();await wait(100);
 // enseignant : ses séances attribuées (Mon horaire)
 click($('[data-role=teacher]'));await wait(100);click(navBtn('calendar'));await wait(150);setSel('#sel-teacher','e-tremblay');await wait(150);
 ok('ics: teacher button',!!$('#ics-btn')&&/Ajouter à mon agenda/.test($('#ics-btn').textContent)&&$('#ics-btn').dataset.id==='e-tremblay');
 grab();click($('#ics-btn'));const f3=await saved(), T=icsParse(f3.txt);
 valid('ics teacher',T);
 const tw=want('c-mat-301').concat(want('c-mat-302')).sort().join('|'), tm=[...T.uid].filter(u=>u.startsWith('c-')).sort().join('|');
 ok('ics teacher: only her sessions',f3.name==='horaire-julie-tremblay.ics'&&tm===tw&&T.uid.has('examen-x-mat-301@pompiernote')&&[...T.uid].every(u=>/^(c-mat-30[12]-|examen-)/.test(u))&&T.ev.every(e=>/ · Groupe 30[12]$/.test(e.SUMMARY.v)),[f3.name,T.ev.length,tm.split('|').length,tw.split('|').length].join(' '));
 // élève : l’horaire de sa classe, dans son espace
 click($('[data-role=student]'));await wait(200);
 {const Q=s=>$('#ee').shadowRoot.querySelector(s), x=Q('#ap-eleve');x.value='el-302-01';x.dispatchEvent(new Event('change',{bubbles:true}));await wait(200);
  click(Q('[data-vue=horaire]'));await wait(100);
  ok('ics: student button',!!Q('[data-agenda]')&&/Ajouter à mon agenda/.test(Q('[data-agenda]').textContent));
  grab();click(Q('[data-agenda]'));const f4=await saved(), P=icsParse(f4.txt);
  valid('ics student',P);
  const pw=['mat','fra','sci','his','ang','eps'].flatMap(k=>want('c-'+k+'-302')).sort().join('|'), pm=[...P.uid].filter(u=>u.startsWith('c-')).sort().join('|');
  ok('ics student: the class schedule',f4.name==='horaire-groupe-302.ics'&&pm===pw&&[...P.uid].every(u=>/^(c-[a-z]+-302-|examen-)/.test(u)),[f4.name,P.ev.length].join(' '));
  click(Q('#apercu [data-role=admin]'));await wait(200);}
 // 4. remplacer : la base redevient comme la première sauvegarde ; son propre compte n’est jamais effacé
 window.__store.set('comptes/u1',{role:'admin',ref:'',fiche:{nom:'Moi'}});
 await donnees();await pickFile(E1,'e1.json');
 ok('restore: replace asks for the word too',!!$('#p-rs-go')&&$('#p-rs-fusion').checked);
 await restore('remplacer','RESTAURER');
 const KS=['groupes','eleves','enseignants','dossiers-personnel','cours','examens','presences','presences-personnel','disponibilites','candidatures'], C2=colsOf();
 const bad=KS.filter(k=>(C2[k]||[]).slice().sort().join('|')!==ids(E1.collections[k])||Object.keys(E1.collections[k]||{}).some(id=>J(window.__store.get(k+'/'+id))!==J(E1.collections[k][id])));
 ok('restore replace: collections as in the backup',!bad.length&&!window.__store.has('groupes/g-301')&&!window.__store.has('cours/c-mat-301')&&J(window.__store.get('config/ecole'))===J(E1.collections.config.ecole),bad.join(','));
 ok('restore replace: own account and owner kept',window.__store.has('comptes/u1')&&J(window.__store.get('config/proprietaire'))===J({uid:'u-proprio'}));
 ok('restore replace: in the history',journal(/a restauré une sauvegarde \(remplacer\)/));
 click(navBtn('historique'));await wait(200);
 ok('restore shown in the history page',/a restauré une sauvegarde \(remplacer\)/.test($('#main').textContent)&&/Données/.test($('#main').textContent));
 // une exportation d’avant la version 2 se lit encore (une liste vide n’efface rien)
 {const r=sgLire(J({exporte:'2026-01-01T00:00:00Z',site:'PompierNote',config:{nom:'Vieux'},groupes:[{id:'g1',nom:'A'}],comptes:[]}));
  ok('restore: old export format',!r.err&&r.cols.groupes.g1.nom==='A'&&r.cols.config.ecole.nom==='Vieux'&&!r.cols.comptes&&r.version===1,J(r));}
 window.claude.use=U0;}
}catch(e){R.push('ERROR '+e.message+' '+e.stack);}
R.push('ERRS '+JSON.stringify(window.__errs));
const pre=document.createElement('pre');pre.id='results';pre.textContent=R.join('\n');document.body.appendChild(pre);
})();
