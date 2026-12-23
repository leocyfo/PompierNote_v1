/* ---------- Sauvegarde complète et restauration (Paramètres → Données) ----------
   La sauvegarde (« Toutes les données ») : un fichier JSON
     { version, site, date, ecole, annee, par, collections: { <collection>: { <id>: données } } }
   avec chaque collection que lit l’administration (SG_COLS) ; celles du Stock et de la Compta quand leur option est là.
   config ne garde que ecole et proprietaire, et config/proprietaire ne se restaure jamais.
   Restaurer (administration seulement) : on choisit le fichier, on voit le résumé (date, documents par collection), on
   choisit « fusionner » (par défaut : ajoute les documents de la sauvegarde et remplace ceux qui ont le même identifiant,
   le reste est gardé) ou « remplacer » (efface d’abord, dans chaque collection de la sauvegarde, les documents qui n’y sont
   pas ; une collection absente du fichier ne change pas), puis on tape RESTAURER. Les écritures partent par lots de 200
   (runAll), avec la progression ; le compte de la personne qui restaure n’est jamais touché. La restauration s’inscrit
   dans l’historique (catégorie Données). Une ancienne exportation (avant la version 2) se restaure aussi. */
const SG_VER=2, SG_LOT=200, SG_MOT='RESTAURER';
/* [collection, libellé, option] : ajouter ici toute nouvelle collection de la base */
const SG_COLS=[['config','Réglages de l’école'],['groupes','Classes'],['eleves','Élèves'],['enseignants','Personnel'],['dossiers-personnel','Dossiers du personnel'],
  ['cours','Horaire (modules et séances)'],['examens','Examens'],['profs-absents','Enseignants absents'],
  ['presences','Présences'],['presences-eleves','Présences (copies des élèves)'],['presences-personnel','Présences du personnel'],['presences-qr','Présences par code QR'],
  ['candidatures','Candidatures'],['remplacements','Remplacements'],['disponibilites','Disponibilités'],
  ['comptes','Comptes'],['demandes','Demandes de compte'],['incidents-confidentialite','Incidents de confidentialité'],['journal','Historique']];
const sgLbl=k=>(SG_COLS.find(x=>x[0]===k)||[k,k])[1];
/* La restauration s’inscrit dans l’historique, dans sa propre catégorie */
if(typeof JR_CAT==='object'&&!JR_CAT.donnees) JR_CAT.donnees=['bad','Données'];

/* Lit toute la base. Une collection refusée (règles d’accès) est notée dans « absentes » et n’entre pas dans le fichier. */
async function sgSauvegarde(){
  const cols={}, absentes=[];
  await Promise.all(SG_COLS.map(async([k,,o])=>{
    if(o&&!opt(o)) return;
    try{
      const m={};
      if(k==='config'){for(const id of ['ecole','proprietaire','public']){const s=await DB.doc('config/'+id).get();if(s.exists)m[id]=s.data();}}
      else{const q=await col(k).get();for(const d of q.docs)m[d.id]=d.data();}
      cols[k]=m;
    }catch(e){absentes.push(k);}
  }));
  const collections={};for(const [k] of SG_COLS) if(cols[k]) collections[k]=cols[k];
  const ec=(collections.config||{}).ecole||{};
  return Object.assign({version:SG_VER,site:'PompierNote',date:new Date().toISOString(),ecole:ec.nom||'',annee:ec.annee||'',par:whoAmI(),collections},absentes.length?{absentes}:{});
}
async function sgExporter(){
  if(!DB){toast('Ouvrez la page connecté pour exporter la base.','bad');return false;}
  if(S.busy||(SGR&&SGR.run)) return false;
  S.busy=true;render();
  let b;try{b=await sgSauvegarde();}catch(e){S.busy=false;render();toast(errMsg(e),'bad');return false;}
  S.busy=false;render();
  const ok=await saveFile(`pompiernote-sauvegarde-${todayISO()}.json`,new Blob([JSON.stringify(b)],{type:'application/json'}));
  if(ok&&b.absentes) toast('Non comprises (accès refusé) : '+b.absentes.map(sgLbl).join(', '),'bad');
  return ok;
}

/* ---------- Restaurer ---------- */
let SGR=null, SG_FAIT=null;
const sgId=id=>typeof id==='string'&&id.length>0&&id.length<=1500&&!id.includes('/')&&id!=='.'&&id!=='..'&&!/^__.*__$/.test(id);
const sgObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
/* L’exportation d’avant la version 2 : des listes et des tables, à côté de config */
function sgAncien(j){
  const arr=a=>{const m={};for(const x of Array.isArray(a)?a:[]) if(x&&x.id){const o=Object.assign({},x);delete o.id;m[x.id]=o;}return m;};
  const c={config:sgObj(j.config)?{ecole:j.config}:{},groupes:arr(j.groupes),eleves:arr(j.eleves),enseignants:arr(j.enseignants),'dossiers-personnel':j.dossiersPersonnel,
    cours:arr(j.cours),examens:arr(j.examens),candidatures:arr(j.candidatures),remplacements:arr(j.remplacements),disponibilites:j.disponibilites,
    'presences-personnel':j.presencesPersonnel,comptes:arr(j.comptes)};
  /* une liste vide de l’ancien format veut souvent dire « pas lue » : on ne la prend pas */
  for(const k of Object.keys(c)) if(!sgObj(c[k])||!Object.keys(c[k]).length) delete c[k];
  return c;
}
/* Lit et vérifie le fichier : { cols, ign, date, ecole, annee, version, total } ou { err } */
function sgLire(txt){
  let j;try{j=JSON.parse(String(txt).replace(/^﻿/,''));}catch(e){return {err:'Ce fichier n’est pas une sauvegarde lisible (JSON invalide).'};}
  if(!sgObj(j)) return {err:'Ce fichier n’est pas une sauvegarde de PompierNote.'};
  const src=sgObj(j.collections)?j.collections:j.site==='PompierNote'&&j.exporte?sgAncien(j):null;
  if(!src) return {err:j.archive?'C’est l’exportation d’une année archivée : elle se consulte dans Paramètres → Année scolaire, mais ne se restaure pas.':'Ce fichier n’est pas une sauvegarde de PompierNote.'};
  const known=new Set(SG_COLS.filter(x=>!x[2]||opt(x[2])).map(x=>x[0])), cols={}, ign=[];let total=0;
  for(const [k,m] of Object.entries(src)){
    if(!known.has(k)||!sgObj(m)){ign.push(k);continue;}
    const docs={};
    for(const [id,v] of Object.entries(m)) if(sgId(id)&&sgObj(v)&&(k!=='config'||id==='ecole')) docs[id]=v;
    cols[k]=docs;total+=Object.keys(docs).length;
  }
  if(!Object.keys(cols).length) return {err:'Aucune collection de PompierNote dans ce fichier.'};
  const ec=(cols.config||{}).ecole||{};
  return {cols,ign,total,date:String(j.date||j.exporte||''),ecole:String(j.ecole||ec.nom||''),annee:String(j.annee||ec.annee||''),version:+j.version||1};
}
const sgQuand=s=>{const d=new Date(s);return isNaN(d)?'date inconnue':`${longDate(d)} à ${d.getHours()} h ${pad(d.getMinutes())}`;};
/* Met à jour la barre sans redessiner la page */
function sgProg(){
  const r=SGR&&SGR.run;if(!r) return;
  const p=document.getElementById('rs-prog'), t=document.getElementById('rs-prog-t');
  if(p) p.value=r.done;
  if(t) t.textContent=`${r.done} sur ${pl(r.total,'opération','opérations')}`;
}
async function sgRestaurer(){
  const R=SGR;if(!R||!R.cols||R.run||S.busy||!isAdmin()||S.archive||!DB) return;
  const me=S.me&&S.me.id, mode=R.mode==='remplacer'?'remplacer':'fusionner';
  R.err='';R.run={phase:mode==='remplacer'?'Lecture de la base…':'Écriture…',done:0,total:0};SG_FAIT=null;render();
  /* 1. remplacer : ce qui, dans chaque collection de la sauvegarde, n’y est pas (jamais config ni son propre compte) */
  const del=[];
  if(mode==='remplacer') for(const k of Object.keys(R.cols)){
    /* une signature électronique ne s’efface jamais (22-signatures.js, firestore.rules) */
    if(k==='config'||k==='signatures') continue;
    let q;try{q=await col(k).get();}
    catch(e){R.run=null;R.err=`La collection « ${sgLbl(k)} » n’a pas pu être lue : rien n’a été modifié.`;render();return;}
    for(const d of q.docs) if(!(d.id in R.cols[k])&&!(k==='comptes'&&d.id===me)) del.push([k,d.id]);
  }
  del.sort((a,b)=>(a[0]==='archives'?0:1)-(b[0]==='archives'?0:1));
  /* 2. les documents de la sauvegarde ; le résumé d’une archive après son contenu */
  const put=[];
  for(const [k,m] of Object.entries(R.cols)) for(const [id,v] of Object.entries(m)){
    if((k==='config'&&id!=='ecole')||(k==='comptes'&&id===me)) continue;
    /* une signature ne se recrée que par la personne elle-même : celles de la sauvegarde restent dans le fichier (preuve) */
    if(k==='signatures'&&!(v&&v.exemple)) continue;
    put.push([k,id,v]);
  }
  put.sort((a,b)=>(a[0]==='archives'?1:0)-(b[0]==='archives'?1:0));
  const jobs=del.map(([k,id])=>()=>col(k).doc(id).delete()).concat(put.map(([k,id,v])=>()=>col(k).doc(id).set(v)));
  R.run={phase:'Écriture…',done:0,total:jobs.length};render();
  const resume=`${R.nom||'sauvegarde'}${R.date?' du '+sgQuand(R.date):''} · ${pl(put.length,'document écrit','documents écrits')}${del.length?' · '+pl(del.length,'document effacé','documents effacés'):''}`;
  for(let i=0;i<jobs.length;i+=SG_LOT){
    const lot=jobs.slice(i,i+SG_LOT).map(f=>async()=>{await f();R.run.done++;sgProg();});
    if(!await runAll(lot,'')){
      const n=R.run.done;R.run=null;
      R.err=`La restauration s’est arrêtée après ${n} opérations sur ${jobs.length}. Vérifiez la connexion, puis recommencez : elle peut être refaite sans risque.`;
      logEv('donnees',`a commencé à restaurer une sauvegarde (${mode}), interrompue`,resume);
      render();return;
    }
  }
  logEv('donnees',`a restauré une sauvegarde (${mode})`,resume);
  SGR=null;SG_FAIT={mode,ecrits:put.length,effaces:del.length,nom:R.nom};
  toast(`Sauvegarde restaurée : ${pl(put.length,'document écrit','documents écrits')}${del.length?', '+pl(del.length,'effacé','effacés'):''}`);
  render();
}
/* La carte de la page Données (administration) */
function sgRestoreHTML(can){
  const R=SGR, F=SG_FAIT;
  if(!can&&!(R&&R.run)) return '';
  let body;
  if(R&&R.run) body=`<p class="help" role="status" id="rs-etat"><b>${esc(R.run.phase)}</b> Ne fermez pas la page avant la fin.</p>
      <progress id="rs-prog" class="sg-prog" max="${Math.max(1,R.run.total)}" value="${R.run.done}" aria-labelledby="rs-etat"></progress>
      <p class="help" id="rs-prog-t">${R.run.done} sur ${pl(R.run.total,'opération','opérations')}</p>`;
  else if(R&&R.cols){
    const ks=SG_COLS.map(x=>x[0]).filter(k=>R.cols[k]), pleins=ks.filter(k=>Object.keys(R.cols[k]).length), vides=ks.filter(k=>!Object.keys(R.cols[k]).length);
    const rem=R.mode==='remplacer';
    body=`<dl class="facts"><div><dt>Fichier</dt><dd>${esc(R.nom)}</dd></div><div><dt>Sauvegarde du</dt><dd>${esc(R.date?sgQuand(R.date):'Date inconnue')}</dd></div>
        <div><dt>École</dt><dd>${esc(R.ecole||'—')}${R.annee?' · '+esc(R.annee):''}</dd></div><div><dt>Documents</dt><dd>${R.total}</dd></div></dl>
      <h4 class="sg-h4">Documents par collection</h4><ul class="sg-cols">${pleins.map(k=>`<li><span>${esc(sgLbl(k))}</span><b>${Object.keys(R.cols[k]).length}</b></li>`).join('')}</ul>
      ${vides.length?`<p class="help">Vides dans la sauvegarde : ${esc(vides.map(sgLbl).join(', '))}.</p>`:''}
      ${R.ign.length?`<p class="help">Ignorées (inconnues de PompierNote) : ${esc(R.ign.join(', '))}.</p>`:''}
      ${R.version<SG_VER?'<p class="help">Ancienne exportation : elle ne contient que les réglages, les classes, les élèves, le personnel, l’horaire, les candidatures et les disponibilités.</p>':''}
      <form data-form="p-rs" class="sg-form" novalidate>
        <fieldset class="sg-modes"><legend>Comment restaurer</legend>
          <label class="ps-chk"><input type="radio" name="p-rs-mode" id="p-rs-fusion" value="fusionner"${rem?'':' checked'}><span><b>Fusionner</b><small>Ajoute les documents de la sauvegarde et remplace ceux qui ont le même identifiant. Tout le reste est gardé.</small></span></label>
          <label class="ps-chk"><input type="radio" name="p-rs-mode" id="p-rs-remp" value="remplacer"${rem?' checked':''}><span><b>Remplacer</b><small>Efface d’abord, dans chaque collection de la sauvegarde, les documents qui n’y sont pas : ces collections redeviennent comme à la date de la sauvegarde. Les collections absentes du fichier ne changent pas.</small></span></label>
        </fieldset>
        <div class="notice warn" role="note"><p><b>Attention : la restauration ne s’annule pas.</b> Elle change les données de toute l’école, pour tout le monde${rem?', et efface ce qui n’est pas dans la sauvegarde':''}. Exportez d’abord une sauvegarde de l’état actuel. Votre propre compte et le propriétaire du site ne changent jamais.</p></div>
        <label class="field"><span>Pour confirmer, tapez ${SG_MOT}</span><input id="p-rs-ok" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20"${R.err?' aria-invalid="true" aria-describedby="p-rs-err"':''}></label>
        ${R.err?`<p class="form-err" id="p-rs-err" role="alert">${esc(R.err)}</p>`:''}
        <div class="row"><button class="btn danger" type="submit" id="p-rs-go"${dis()}>${rem?'Remplacer par la sauvegarde':'Restaurer la sauvegarde'}</button><button class="btn ghost" type="button" id="p-rs-no" data-act="p-rs-no">Annuler</button></div>
      </form>`;
  }else body=`<p class="help">Remet dans la base le contenu d’une sauvegarde complète (« Toutes les données », ci-dessus). Vous verrez son contenu, et rien ne change avant votre confirmation.</p>
      <p class="ps-suite"><b>Conséquence :</b> des données de toute l’école sont remplacées, et parfois effacées. Cela ne s’annule pas.</p>
      ${F?`<p class="notice" role="status"><span>Restauration terminée (${esc(F.mode)}) : ${pl(F.ecrits,'document écrit','documents écrits')}${F.effaces?', '+pl(F.effaces,'document effacé','documents effacés'):''}.</span></p>`:''}
      <label class="field"><span>Fichier de sauvegarde (.json)</span><input type="file" id="p-rs-file" accept=".json,application/json"${R&&R.err?' aria-invalid="true" aria-describedby="p-rs-err"':''}${dis()}></label>
      ${R&&R.err?`<p class="form-err" id="p-rs-err" role="alert">${esc(R.err)}</p>`:''}`;
  return `<section class="panel ps-card ps-wide ps-risque" id="p-restore"><h3 id="p-rs-h" tabindex="-1">Restaurer une sauvegarde</h3>${body}</section>`;
}
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.name==='p-rs-mode'){if(SGR&&!SGR.run){SGR.mode=t.value==='remplacer'?'remplacer':'fusionner';render();}return;}
  if(t.id!=='p-rs-file') return;
  const f=t.files&&t.files[0];t.value='';
  if(!f||!isAdmin()) return;
  let txt='';try{txt=await readTextFile(f);}catch(err){SGR={err:'Ce fichier n’a pas pu être lu.'};render();return;}
  const r=sgLire(txt);
  SGR=r.err?{err:r.err}:Object.assign(r,{nom:f.name,mode:'fusionner',err:'',run:null});SG_FAIT=null;
  render();
  const x=document.getElementById(r.err?'p-rs-file':'p-rs-h');if(x){if(!r.err)x.scrollIntoView({block:'start'});x.focus({preventScroll:true});}
});
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-act="p-rs-no"]');if(!b||!SGR||SGR.run) return;
  SGR=null;render();const i=document.getElementById('p-rs-file');if(i)i.focus();
});
document.addEventListener('submit',async e=>{
  const f=e.target;if(!f.dataset||f.dataset.form!=='p-rs') return;
  e.preventDefault();
  const R=SGR;if(!R||!R.cols||R.run||S.busy) return;
  const m=f.querySelector('[name=p-rs-mode]:checked');R.mode=m&&m.value==='remplacer'?'remplacer':'fusionner';
  const w=String((f.querySelector('#p-rs-ok')||{}).value||'').trim();
  if(w.toLocaleUpperCase('fr-CA')!==SG_MOT){R.err=`Pour confirmer, tapez le mot ${SG_MOT}.`;render();const i=document.getElementById('p-rs-ok');if(i)i.focus();return;}
  await sgRestaurer();
});
