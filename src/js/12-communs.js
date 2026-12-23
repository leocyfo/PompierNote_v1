/* ---------- Petites fonctions communes aux modules ----------
   Elles restent dans le site pour qu’un module n’ait pas à les refaire, ni à dépendre d’un autre module. */
/* L’élève affiché (l’élève connecté ne lit que sa propre fiche) */
const foMe=()=>eeFiche(S.student);
/* Un identifiant neuf, avec un préfixe : foId('q') */
const foId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
/* Un chronomètre en mm:ss */
const foClock=s=>`${pad(Math.floor(s/60))}:${pad(s%60)}`;
/* Un nom qui peut servir d’identifiant ou de nom de fichier */
const foSlug=s=>fold(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,24)||'x';
/* Les choix d’une liste [clé, nom] ou d’une liste de textes ; la valeur actuelle reste offerte, même retirée de la liste */
const sstOpts=(L,cur)=>(cur&&!L.some(x=>x[0]===cur)&&lsNom(L,cur)?[...L,[cur,lsNom(L,cur)]]:L).map(([k,l])=>`<option value="${esc(k)}"${k===(cur||'')?' selected':''}>${esc(l)}</option>`).join('');
const sstOptsS=(L,cur,vide)=>(vide!=null?`<option value="">${esc(vide)}</option>`:'')+(cur&&!L.includes(cur)?[...L,cur]:L).map(l=>`<option${l===cur?' selected':''}>${esc(l)}</option>`).join('');
/* Les services incendie qui parrainent des élèves (config/ecole.formation.services) */
const svcList=()=>(cfg().formation||{}).services||[];
const svcOf=id=>svcList().find(s=>s.id===id)||null;
/* Les styles communs des formulaires qu’un module ajoute à l’espace élève */
const EE_X_CSS=`.x-form{display:flex;flex-direction:column;gap:14px}
.x-form fieldset{border:0;margin:0;padding:0;min-width:0}
.x-form legend{padding:0}
.x-form>label{display:flex;flex-direction:column;gap:4px;font-weight:600}
.x-form select,.x-form .x-in{width:100%}
.x-seg{display:flex;gap:8px;flex-wrap:wrap}
.x-seg label{display:flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:1px solid var(--line-strong);border-radius:10px;font-weight:600;cursor:pointer}
.x-seg label:has(input:checked){border-color:var(--rouge);background:#FDF1F0}
.x-zone{width:100%;min-height:96px;padding:10px 12px;border:1px solid var(--line-strong);border-radius:10px;background:var(--surface);color:var(--ink);font:inherit;font-size:1rem;resize:vertical}
.x-compte{color:var(--muted);font-size:.875rem;text-align:right}
@media (max-width:760px){.x-form .actions .btn{flex:1 1 100%}}`;

/* ---------- Ce que les modules prennent dans l’horaire ----------
   occupe(date) : { ress:[…], ens:[…], debut, fin, libelle, etat, date } — un local, un équipement ou un enseignant pris ailleurs
   (location, cours externe). Seul l’état « confirmee » (ou aucun état) bloque ; une demande reste une information.
   indispo(ressource, date) : la raison (« hors service »), ou '' — toute la journée. */
const _occDe=(o,ds)=>({ext:true,key:'x:'+ds+':'+o.debut+':'+(o.libelle||''),grp:'',date:ds,start:toMin(o.debut),end:toMin(o.fin),ress:o.ress||[],ens:o.ens||[],libelle:o.libelle||'une autre activité',c:{titre:o.libelle||'',code:''}});
const occDuJour=ds=>optListe('occupe',ds).filter(o=>o&&(!o.etat||o.etat==='confirmee')).map(o=>_occDe(o,ds)).filter(o=>o.end>o.start);
const occPendant=(ds,a,b)=>occDuJour(ds).filter(o=>o.start<b&&a<o.end);
const ressIndispo=(id,ds)=>optDo('indispo',id,ds).find(x=>typeof x==='string'&&x)||'';
const ensPris=(tid,s)=>occPendant(s.date,s.start,s.end).find(o=>o.ens.includes(tid))||null;
const ensAvis=(tid,s)=>optDo('peutEnseigner',tid,s).filter(x=>typeof x==='string'&&x).join(', ');
/* Ce qui prend un local ou un équipement ce jour-là, entre deux heures, la fin de semaine comprise :
   les séances, les occupations des modules et « hors service ». sauf : la clé d’une séance à ne pas compter.
   Rend [{ libelle, key, start, end, ext }] ; une liste vide : libre. */
function ressPris(id,ds,debut,fin,sauf){
  const a=typeof debut==='number'?debut:toMin(debut), b=typeof fin==='number'?fin:toMin(fin), h=ressIndispo(id,ds);
  return (h?[{libelle:h,key:'',start:0,end:1440,ext:true}]:[])
    .concat(sessionsOn(ds).filter(o=>o.key!==sauf&&!o.cancelled&&o.start<b&&a<o.end&&ressOf(o).includes(id)).map(o=>({libelle:`${o.c.titre} (${gName(o.grp)})`,key:o.key,start:o.start,end:o.end,ext:false})))
    .concat(occPendant(ds,a,b).filter(o=>o.ress.includes(id)).map(o=>({libelle:o.libelle,key:o.key,start:o.start,end:o.end,ext:true})));
}
/* Pour le générateur : les mêmes empêchements, sur les jours demandés */
function geOccupations(jours){
  if(!optAll().some(o=>o.occupe||o.indispo)) return [];
  const out=[], vide={grp:'',mod:null,items:[],theo:false,prat:false}, R=ressCat().map(r=>r.id);
  for(const ds of jours){
    for(const o of occDuJour(ds)) out.push(Object.assign({},vide,{date:ds,a:o.start,b:o.end,min:o.end-o.start,tch:o.ens,ress:o.ress}));
    const hs=R.filter(id=>ressIndispo(id,ds));if(hs.length) out.push(Object.assign({},vide,{date:ds,a:0,b:1440,min:0,tch:[],ress:hs}));
  }
  return out;
}
