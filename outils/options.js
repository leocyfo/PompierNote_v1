// Met un module dans le site, ou l’enlève. Un module est un dossier à côté de site-horaire : Pompier note/<nom>/ avec
//   src/ (NN-*.js, NN-*.css), en.json (textes anglais), regles.rules (accès à ses collections), tests/, PLAN.md.
//   node outils/options.js                    l’état de chaque module
//   node outils/options.js stock on           copie le module dans src/options/stock/, puis reconstruit le site
//   node outils/options.js stock compta on    plusieurs à la fois ; « tous » : chaque dossier frère qui a du code
//   node outils/options.js stock off          l’enlève du site ; ses données restent dans la base
//   node outils/options.js maj                reprend la dernière version de chaque module déjà présent
// PN_MODULES : un autre dossier que le dossier parent. src/options/ est généré : on modifie seulement le dossier du module.
// Après on, off ou maj, les règles changent : publier regles-completes.rules (ou firestore.rules sans module) dans la console Firebase.
const fs=require('fs'), path=require('path'), {execFileSync}=require('child_process');
const {nomsOptions,verifierNoms,reglesCompletes}=require('./assembler.js');
const RACINE=path.join(__dirname,'..'), OPT=path.join(RACINE,'src','options'), MODULES=process.env.PN_MODULES?path.resolve(process.env.PN_MODULES):path.join(RACINE,'..');
const aDuCode=d=>fs.existsSync(path.join(d,'src'))&&fs.readdirSync(path.join(d,'src')).some(f=>/^\d\d-.+\.js$/.test(f));
/* un nom de module est un nom de dossier simple : rien ne sort de src/options */
const nomOk=k=>/^[a-z][a-z0-9-]*$/.test(k);
const freres=()=>fs.existsSync(MODULES)?fs.readdirSync(MODULES).filter(k=>nomOk(k)&&k!==path.basename(RACINE)&&fs.statSync(path.join(MODULES,k)).isDirectory()&&aDuCode(path.join(MODULES,k))).sort():[];
function etat(){const P=nomsOptions();return [...new Set(P.concat(freres()))].sort().map(k=>({id:k,actif:P.includes(k)}));}
function copier(k){
  const de=path.join(MODULES,k), a=path.join(OPT,k);
  fs.rmSync(a,{recursive:true,force:true});fs.mkdirSync(a,{recursive:true});
  for(const f of fs.readdirSync(path.join(de,'src'))) if(/^\d\d-.+\.(js|css)$/.test(f)) fs.copyFileSync(path.join(de,'src',f),path.join(a,f));
  for(const f of ['en.json','regles.rules']) if(fs.existsSync(path.join(de,f))) fs.copyFileSync(path.join(de,f),path.join(a,f));
}
/* Tout est vérifié avant de toucher au site : noms et règles en double */
function regler(noms,actif){
  const P=nomsOptions(), F=freres();
  for(const k of noms) if(actif?!F.includes(k):!P.includes(k)) throw new Error('module '+(actif?'introuvable dans '+MODULES:'absent du site')+' : '+k);
  if(actif){
    const extra=Object.fromEntries(noms.map(k=>[k,path.join(MODULES,k)]));
    verifierNoms(null,extra);reglesCompletes(fs.readFileSync(path.join(RACINE,'firestore.rules'),'utf8'),null,extra);
    for(const k of noms) copier(k);
  }else{
    for(const k of noms) fs.rmSync(path.join(OPT,k),{recursive:true,force:true});
    if(fs.existsSync(OPT)&&!fs.readdirSync(OPT).length) fs.rmSync(OPT,{recursive:true});
  }
  execFileSync(process.execPath,[path.join(__dirname,'construire.js')],{stdio:'inherit'});
}
module.exports={etat,regler,freres};
if(require.main===module){
  let a=process.argv.slice(2), v=a.pop();
  try{
    if(v==='maj'&&!a.length) regler(nomsOptions().filter(k=>freres().includes(k)),true);
    else if(v){if(!a.length||(v!=='on'&&v!=='off')) throw new Error('Usage : node outils/options.js <module>… on|off   (ou « tous on », « maj »)');
      regler(a[0]==='tous'?(v==='on'?freres():nomsOptions()):a,v==='on');}
  }catch(e){console.error(e.message);process.exit(1);}
  for(const o of etat()) console.log(o.id+' : '+(o.actif?'dans le site':'pas dans le site'));
}
