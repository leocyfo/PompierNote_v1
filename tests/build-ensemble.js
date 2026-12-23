// Les modules posés dans le site (src/options/), tous ensemble, pour chaque rôle. Écrit la liste des pages construites (JSON).
const fs=require('fs'), path=require('path'), {pageModule}=require('./page-module.js'), {nomsOptions}=require('../outils/assembler.js');
const etapes=fs.readFileSync(path.join(__dirname,'steps-ensemble.js'),'utf8'), L=[];
if(nomsOptions().length) for(const [k,o] of [
  ['ad',{}],['tel',{telephone:true}],
  ['en',{compte:{id:'u8',role:'teacher',ref:'e-mleduc'},refuse:['comptes','historique']}],
  ['el',{compte:{id:'u9',role:'student',ref:'el-119-01'},refuse:['eleves','presences','candidatures','remplacements','comptes']}],
  ['el-tel',{telephone:true,compte:{id:'u9',role:'student',ref:'el-119-01'},refuse:['eleves','presences','candidatures','remplacements','comptes']}]]){
  const f='test-ens-'+k+'.html';pageModule(Object.assign({sortie:f,etapes},o));L.push(f);
}
console.log(JSON.stringify(L));
