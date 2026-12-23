// Le socle des modules : le site avec le module d’essai (tests/temoin), pour l’administration, un élève connecté et le téléphone
const fs=require('fs'), path=require('path'), {pageModule}=require('./page-module.js');
const T={temoin:path.join(__dirname,'temoin')}, lire=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const plus=[
  {path:'temoin/t-1',data:{nom:'Alpha',eleve:'el-119-01',afaire:true}},
  {path:'temoin/t-2',data:{nom:'Bravo',eleve:'el-119-02'}},
  {path:'temoin/m-el-119-02',data:{nom:'Miroir',eleve:'el-119-02'}}];
pageModule({sortie:'test-socle-ad.html',modules:T,plus,etapes:lire('steps-socle.js')});
pageModule({sortie:'test-socle-el.html',modules:T,plus,compte:{id:'u9',role:'student',ref:'el-119-01'},refuse:['eleves','presences','candidatures','remplacements','disponibilites','dossiers-personnel','presences-personnel','comptes'],etapes:lire('steps-socle-eleve.js')});
pageModule({sortie:'test-socle-tel.html',modules:T,plus,telephone:true,etapes:lire('steps-socle-tel.js')});
pageModule({sortie:'test-socle-sans.html',etapes:lire('steps-socle-sans.js')});
