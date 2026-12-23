/* ---------- Agenda du téléphone : l’horaire en fichier iCalendar (.ics, RFC 5545) ----------
   « Ajouter à mon agenda (.ics) » remet un fichier que l’agenda du téléphone, Outlook ou Google Agenda importe :
   les séances à venir (à partir d’aujourd’hui, jusqu’à la fin de l’année scolaire) de l’enseignant (Mon horaire),
   de la classe de l’élève (onglet Horaire de son espace) ou, pour l’administration, de la classe ou de l’enseignant
   choisi dans le calendrier. Les séances annulées n’y sont pas ; un examen inscrit à part (sans séance) y est.
   - UID stable par séance : <cours>-<séance>@pompiernote pour une séance datée (son identifiant ne change jamais, même
     déplacée), <cours>-<créneau>-<date> pour un créneau de la semaine, examen-<id> pour un examen. Réimporter le fichier
     met donc l’événement à jour au lieu de le doubler.
   - Les heures sont celles de l’école : DTSTART;TZID=America/Montreal, avec la définition du fuseau (VTIMEZONE) :
     heure avancée (−4 h) du deuxième dimanche de mars au premier dimanche de novembre, heure normale (−5 h) sinon.
   - Le texte est échappé (\ ; , et retours de ligne), les lignes sont coupées à 75 octets (UTF-8, sans couper un
     caractère) et finissent par CRLF. */
const AG_TZ='America/Montreal';
const AG_VTZ=['BEGIN:VTIMEZONE','TZID:'+AG_TZ,'X-LIC-LOCATION:'+AG_TZ,
  'BEGIN:DAYLIGHT','TZOFFSETFROM:-0500','TZOFFSETTO:-0400','TZNAME:EDT','DTSTART:19700308T020000','RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU','END:DAYLIGHT',
  'BEGIN:STANDARD','TZOFFSETFROM:-0400','TZOFFSETTO:-0500','TZNAME:EST','DTSTART:19701101T020000','RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU','END:STANDARD',
  'END:VTIMEZONE'];
/* Texte d’une propriété : barre oblique inverse, point-virgule, virgule et retour de ligne échappés */
const agTxt=v=>String(v==null?'':v).replace(/\r\n?/g,'\n').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');
/* Une ligne de plus de 75 octets continue sur la suivante, qui commence par une espace */
function agFold(line){
  const out=[];let cur='', n=0, max=75;
  for(const ch of line){
    const c=ch.codePointAt(0), b=c<0x80?1:c<0x800?2:c<0x10000?3:4;
    if(n+b>max){out.push(cur);cur=' ';n=1;}
    cur+=ch;n+=b;
  }
  out.push(cur);
  return out.join('\r\n');
}
const agDT=(date,hm)=>String(date).replace(/-/g,'')+'T'+String(hm).replace(':','').padEnd(4,'0').slice(0,4)+'00';
const agStamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
const agHM=m=>pad(Math.floor(m/60))+':'+pad(m%60);
const agH=m=>Math.floor(m/60)+' h'+(m%60?' '+pad(m%60):'');
const agUid=v=>String(v).replace(/[^A-Za-z0-9._-]/g,'-')+'@pompiernote';
/* Le calendrier : evs = [{ uid, date (AAAA-MM-JJ), debut, fin (HH:MM), titre, lieu, desc }] */
function agIcs(nom,evs){
  const st=agStamp(new Date());
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PompierNote//Horaire//FR','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:'+agTxt(nom),'X-WR-TIMEZONE:'+AG_TZ].concat(AG_VTZ);
  for(const e of evs){
    L.push('BEGIN:VEVENT','UID:'+e.uid,'DTSTAMP:'+st,`DTSTART;TZID=${AG_TZ}:${agDT(e.date,e.debut)}`,`DTEND;TZID=${AG_TZ}:${agDT(e.date,e.fin)}`,'SUMMARY:'+agTxt(e.titre));
    if(e.lieu) L.push('LOCATION:'+agTxt(e.lieu));
    if(e.desc) L.push('DESCRIPTION:'+agTxt(e.desc));
    L.push('STATUS:CONFIRMED','TRANSP:OPAQUE','END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(agFold).join('\r\n')+'\r\n';
}
/* Une séance (ou un examen) du site devient un événement. kind : 'g' (l’horaire d’une classe) ou 'e' (d’un enseignant :
   le nom de la classe s’ajoute au titre). */
function agEvent(s,kind){
  const ex=s.kind==='exam', c=s.c, tags=ex?[]:tagsOf(s), exam=!ex&&tags.includes('Examen'), rep=!ex&&!exam&&tags.includes('Reprise');
  const nomC=c?`${c.code?c.code+' ':''}${c.titre||''}`.trim():'';
  const titre=(ex?[s.e.titre||'Examen',nomC]:[exam?'Examen':rep?'Reprise':'',nomC,sessLabel(s)]).filter(Boolean).join(' · ')+(kind==='e'&&s.grp?' · '+gName(s.grp):'');
  const rs=ex?[]:ressOf(s).map(id=>ressCat().find(r=>r.id===id)).filter(Boolean);
  const lieu=[s.salle].concat(rs.filter(r=>r.type==='local').map(r=>r.nom)).filter(Boolean).join(', ');
  const ids=(s.tch||[]).filter((t,i,a)=>t&&a.indexOf(t)===i&&byId(S.data.enseignants,t));
  const autres=tags.filter(t=>t!=='Examen'&&t!=='Reprise'&&!CHORE_TAGS.has(t));
  const desc=[`${momentOf(s)}, de ${agH(s.start)} à ${agH(s.end)}`,
    s.grp?'Classe : '+gName(s.grp):'',
    ids.length?(ids.length>1?'Enseignants : ':'Enseignant : ')+ids.map(tName).join(', '):'',
    autres.length?autres.join(', '):'',
    rs.length?'Locaux et équipements : '+rs.map(r=>r.nom).join(', '):'',
    choreOf(s)==='oui'?'Corvée de ménage de la classe':'',
    ex&&s.e.notes?'À savoir : '+s.e.notes:'',
    cfg().nom||''].filter(Boolean).join('\n');
  const uid=ex?'examen-'+s.e.id:s.extra?`${c.id}-${s.extra.id}`:`${c.id}-${s.sl.id}-${s.date.replace(/-/g,'')}`;
  return {uid:agUid(uid),date:s.date,debut:agHM(s.start),fin:agHM(s.end),titre,lieu,desc};
}
/* Les séances à venir d’une classe (kind 'g') ou d’un enseignant (kind 'e'), sans les séances annulées */
function agListe(kind,id){
  const t=todayISO(), c=cfg(), fin=c.fin&&c.fin>=t?c.fin:iso(addDays(parse(t),365)), out=[];
  const match=kind==='e'?(s=>(s.tch||[]).includes(id)):(s=>s.grp===id);
  for(let d=parse(t),n=0;iso(d)<=fin&&n<400;d=addDays(d,1),n++) for(const s of sessionsOn(iso(d))) if(!s.cancelled&&match(s)) out.push(s);
  for(const e of S.data.examens||[]) if(!e.seance&&e.date&&e.date>=t&&e.date<=fin){const x=examItem(e);if(match(x)) out.push(x);}
  return out.sort((a,b)=>a.date.localeCompare(b.date)||a.start-b.start).map(s=>agEvent(s,kind));
}
async function agTelecharger(kind,id){
  if(!id) return false;
  const nom=kind==='e'?tName(id):gName(id), evs=agListe(kind,id);
  if(!evs.length){toast(kind==='e'&&S.role==='teacher'?'Aucune séance à venir à votre horaire.':`Aucune séance à venir pour ${nom}.`,'bad');return false;}
  return saveFile(`horaire-${prSlug(nom)}.ics`,new Blob([agIcs('Horaire · '+nom,evs)],{type:'text/calendar;charset=utf-8'}));
}
/* L’élève : l’horaire de sa classe (onglet Horaire de son espace, 27-eleve.js) */
function agEleve(){return agTelecharger("g",S.group);}
/* Le bouton : « mon » agenda pour l’enseignant, l’agenda d’une classe ou d’un enseignant pour l’administration */
function agBtnHTML(kind,id,mien){
  const nom=kind==='e'?tName(id):gName(id);
  return `<button class="btn" type="button" id="ics-btn" data-act="ics" data-k="${kind}" data-id="${esc(id)}" title="${esc((mien?'Vos séances à venir':'Les séances à venir de '+nom)+', en fichier pour l’agenda du téléphone, Outlook ou Google Agenda')}">${icon('calok')}<span class="t-long">${mien?'Ajouter à mon agenda (.ics)':'Ajouter à l’agenda (.ics)'}</span><span class="t-short">Agenda</span></button>`;
}
document.addEventListener('click',async e=>{
  const b=e.target.closest&&e.target.closest('[data-act="ics"]');if(!b||b.disabled)return;
  await agTelecharger(b.dataset.k==='e'?'e':'g',b.dataset.id||'');
});
