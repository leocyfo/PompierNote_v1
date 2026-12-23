// Compacte le code du site (site/app.js, options/*.js) avec terser : moins d’octets à télécharger, surtout sur téléphone.
// Usage interne (outils/construire.js) : le code arrive par l’entrée standard, le code compacté sort par la sortie standard.
// Les noms de premier niveau (fonctions, constantes partagées entre les fichiers) ne sont jamais renommés : le site,
// les options et les tests les appellent par leur nom. Les textes ne changent pas (le dictionnaire anglais les reconnaît).
// terser se trouve par la variable PN_TERSER (chemin du dossier terser), sinon dans node_modules du dépôt, sinon dans le
// dossier global de npm (il vient avec webpack). Version attendue : TERSER_VERSION ; une autre version donnerait un fichier
// différent de celui du dépôt (la vérification de GitHub Actions le verrait).
const path=require('path'), fs=require('fs');
const TERSER_VERSION='5.8.0';
function trouver(){
  const essais=[process.env.PN_TERSER,path.join(__dirname,'..','node_modules','terser')];
  try{essais.push(path.join(require('child_process').execSync('npm root -g',{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim(),'webpack','node_modules','terser'));}catch(e){}
  for(const d of essais.filter(Boolean)){
    try{const p=JSON.parse(fs.readFileSync(path.join(d,'package.json'),'utf8'));if(p.version===TERSER_VERSION) return require(d);}catch(e){}
  }
  return null;
}
module.exports={trouver,TERSER_VERSION};
if(require.main===module){
  const terser=trouver();
  if(!terser){process.stderr.write('terser '+TERSER_VERSION+' introuvable\n');process.exit(3);}
  let code='';process.stdin.setEncoding('utf8');process.stdin.on('data',c=>{code+=c;});
  process.stdin.on('end',async()=>{
    const tete=/^\/\*[^\n]*\*\/\n/.exec(code);
    const r=await terser.minify(code,{ecma:2020,toplevel:false,compress:{passes:1,keep_fargs:true},mangle:true,format:{comments:false,ascii_only:false}});
    process.stdout.write((tete?tete[0]:'')+r.code+'\n');
  });
}
