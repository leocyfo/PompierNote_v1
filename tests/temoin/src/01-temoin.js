/* ---------- Module d’essai ----------
   Il ne sert qu’aux tests (tests/steps-socle.js) : il utilise chaque prise de src/js/02-options.js, avec le moins de code possible. */
const TM={clics:[],retires:[],ferme:0,rendu:0,mine:0,eeMaj:0};
const tmL=()=>S.data.temoin||[];
function tmPage(){
  return `<div class="toolbar"><button class="btn" type="button" id="tm-plus" data-act="tm-plus">Ajouter un témoin</button></div>
    <section class="panel tm-carte"><h2>Témoins</h2><p id="tm-n">${pl(tmL().length,'témoin','témoins')}</p>
    <form data-form="tm-form"><label class="field"><span>Nom</span><input id="tm-nom" data-tm="nom"></label><label class="field"><span>Genre</span><select id="tm-genre" data-tm="genre"><option value="a">A</option><option value="b">B</option></select></label><button class="btn" type="submit">Enregistrer</button></form></section>`;
}
const tmSuit=(key)=>tmL().filter(x=>x.seance===key).map(x=>x.nom).join(', ');
addOption('temoin',{
  donnees:{temoin:[]},
  icones:{temoin:'<circle cx="12" cy="12" r="8"/>'},
  nav:{admin:{lbl:'Témoin',ic:'temoin',apres:'modules',todo:()=>tmL().filter(x=>x.afaire).length},teacher:{lbl:'Mon témoin',ic:'temoin',apres:'examens'}},
  titre:['Témoin','La page du module d’essai.'],
  page:tmPage,
  cols:[
    {col:'temoin',cle:'temoin',lbl:'Témoins',cat:'donnees',eleve:'eleve'},
    {col:'temoin-prive',lbl:'Témoins privés',cat:'donnees',prive:true}],
  listen(){ecoute('temoin','temoin');},
  mine(){TM.mine++;},
  render(){TM.rendu++;},
  click(a,b){
    if(a==='tm-plus'){TM.clics.push('clic');openDrawer({kind:'tm',nom:'',sale:false});return true;}
    if(a==='tm-suivant'){TM.clics.push('suivant');return true;}
  },
  async submit(k,f){
    if(k!=='tm-form') return;
    TM.clics.push('formulaire');await write(()=>col('temoin').doc('t-form').set({nom:$('#tm-nom').value,exemple:true}),'Témoin enregistré');return true;
  },
  input(t){
    if(t.dataset.tm==='nom'){TM.clics.push('saisie:'+t.value);return true;}
    if(t.dataset.tm==='tiroir'){S.dr.nom=t.value;S.dr.sale=true;return true;}
  },
  change(t){if(t.dataset.tm==='genre'){TM.clics.push('choix:'+t.value);return true;}},
  drawers:{tm:d=>dTop('Témoin','Un témoin')+`<div class="dr-body"><label class="field"><span>Nom</span><input id="tm-d-nom" data-tm="tiroir" value="${esc(d.nom)}"></label></div><div class="dr-foot">${d.confirmClose?closeAsk('Le témoin n’est pas enregistré.'):'<button class="btn" type="button" data-act="close">Fermer</button>'}</div>`},
  shapes:{tm:['center',500]},
  sale:d=>d.kind==='tm'&&!!d.sale,
  async enregistre(d){if(d.kind!=='tm') return false;await write(()=>col('temoin').doc('t-tiroir').set({nom:d.nom}),'Témoin enregistré');S.dr=null;render();return true;},
  closeDrawer(){TM.ferme++;},
  notifs(D,jour,qui){return S.role==='admin'?tmL().filter(x=>x.avis).map(x=>({id:'tm:'+x.id,t:'',tone:'bad',title:'Témoin à voir',text:x.nom,go:{k:'nav',page:'temoin'}})):[];},
  search(add){for(const x of tmL()) add('Témoins',x.nom||'','',()=>goPage('temoin'));},
  actions(A){A('Ajouter un témoin d’essai','Témoin',()=>goPage('temoin'));},
  profileStudent:e=>`<section class="panel" id="tm-pf-e">Témoin de ${esc(e.nom)}</section>`,
  profileTeacher:id=>`<section class="panel" id="tm-pf-t">Témoin de ${esc(tName(id))}</section>`,
  ficheEleve:e=>[{k:'tm',l:'Témoin',html:()=>`<section class="panel" id="tm-fe">Fiche témoin de ${esc(e.nom)}</section>`}],
  fichePersonnel:p=>[{k:'tm',l:'Témoin',html:()=>`<section class="panel" id="tm-fp">Fiche témoin de ${esc(p.nom)}</section>`}],
  resources:()=>[{id:'tm:camion',nom:'Camion témoin',type:'equip'}],
  seance:s=>tmSuit(s.key)?`<section class="af-box" id="tm-se"><h3 class="sb-h3">Témoin de la séance</h3><p>${esc(tmSuit(s.key))}</p></section>`:'',
  occupe:date=>tmL().filter(x=>x.occ&&x.occ.date===date).map(x=>x.occ),
  indispo:(id,date)=>tmL().some(x=>x.hs===id)?'hors service':'',
  peutEnseigner:(tid,s)=>tmL().some(x=>x.expire===tid)?'secourisme expiré':'',
  suit:[{col:'temoin',cle:'seance'}],
  fige:key=>tmL().some(x=>x.seance===key),
  async retire(sorte,id){TM.retires.push(sorte+':'+id);if(sorte==='eleve') await col('temoin').doc('m-'+id).delete();},
  reglages:{k:'temoin',l:'Témoin',i:'temoin',html:can=>`<div class="ps-top"><h2 class="ps-h">Réglages du témoin</h2></div><p id="tm-ps">${can?'Modifiable':'Lecture'}</p>`},
  notifsOpt:[['tmNf','Administration','Les témoins à voir']],
  permsOpt:[['tmPerm','Voir les témoins','']],
  roles:{temoin:{lbl:'Partenaire témoin',chip:'k4',acces:'Lecteur',espace:'partenaire témoin',champ:'Partenaire',choisir:'Choisissez le partenaire.',pluriel:'Partenaires témoins',
    fiches:()=>[{id:'p-1',nom:'Partenaire un',courriel:'un@exemple.ca'}],nav:[['temoin','Mes témoins','temoin']],page:'temoin'}},
  eleve:{css:'.x-tm{color:rgb(1,2,3)}',
    donnees:sid=>({n:tmL().filter(x=>x.eleve===sid).length}),
    bandeau:()=>'<span id="x-tm-b">b</span>',
    accueil:X=>`<section class="carte s12 x-tm" id="x-tm-a"><h2>Témoins : ${X.D().ext.temoin.n}</h2><button type="button" class="btn" data-tm-clic="1">Toucher</button></section>`,
    seance:(X,s)=>`<p id="x-tm-s">${X.esc(s.id)}</p>`,
    module:(X,c)=>`<p id="x-tm-m">${X.esc(c)}</p>`,
    moi:()=>({id:'moi-temoin',lbl:'Témoin',html:'<section class="carte s4" id="moi-temoin"><div class="ent"><h2 tabindex="-1">Mon témoin</h2></div></section>'}),
    vues:[{k:'formation',l:'Formation',ic:'doc',html:()=>'<section class="carte s12" id="x-tm-v"><h2>Vue du témoin</h2></section>',pastille:()=>[2,'2 à faire']}],
    clic(X,d){if(!d.tmClic) return false;TM.clics.push('élève');X.ouvrirFeuille(X.haut('Témoin','')+'<form id="x-tm-f"><input id="x-tm-i"><button type="submit" class="btn">Envoyer</button></form>');return true;},
    submit(X,f){if(f.id!=='x-tm-f') return false;TM.clics.push('élève envoie '+X.$('#x-tm-i').value);X.fermerFeuille();return true;},
    maj(){TM.eeMaj++;}},
  cloture:{temoin:{fait:'copier'}}
});
