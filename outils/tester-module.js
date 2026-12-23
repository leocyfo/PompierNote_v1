// Teste un module sans le mettre dans le site : le site est assemblé avec lui en mémoire, le dépôt ne change pas.
//   node outils/tester-module.js ../stock                 tout : noms, conventions, pages, règles d’accès
//   node outils/tester-module.js ../stock admin           seulement les pages dont le nom contient « admin »
//   node outils/tester-module.js ../stock regles          seulement les règles d’accès (Java)
// Le module : <nom>/tests/pages.js exporte la liste des pages (voir tests/page-module.js) :
//   [{ nom:'admin', etapes:'steps-admin.js' (dans tests/), avec:['compta'] (autres modules, dossiers frères), semis, plus, compte, acces, refuse, telephone }]
// et <nom>/tests/regles-test.js les cas d’accès (voir outils/tester-regles.js). Les pages produites vont dans un dossier temporaire
// (PN_GARDE=1 : <nom>/tests/sortie/, pour les regarder dans un navigateur).
const fs=require('fs'), path=require('path'), os=require('os');
const {verifierNoms,reglesCompletes}=require('./assembler.js'), {pageModule}=require('../tests/page-module.js'), {lancerPages}=require('../tests/chrome.js'), {jouer}=require('./tester-regles.js');
const [,,arg,...filtres]=process.argv;
if(!arg){console.error('Usage : node outils/tester-module.js <dossier du module> [page…|regles]');process.exit(1);}
const DIR=path.resolve(arg), NOM=path.basename(DIR), frere=k=>{const d=path.join(DIR,'..',k);if(!fs.existsSync(path.join(d,'src'))) throw new Error('module introuvable : '+d);return d;};
/* PN_AVEC=tous : chaque page avec tous les modules frères (les pages qui vérifient l’absence d’un module échouent alors, c’est normal) */
const TOUS=process.env.PN_AVEC==='tous'?fs.readdirSync(path.join(DIR,'..')).filter(k=>k!==NOM&&k!=='site-horaire'&&fs.existsSync(path.join(DIR,'..',k,'src'))):null;
/* Les règles du site qui se vérifient dans le texte du code */
const INTERDITS=[[/\son(click|change|input|submit|load|error)=/,'un gestionnaire en ligne (onclick=…) : utiliser data-act'],[/<script\b/,'un <script> dans le code'],[/\bstyle="[^"$]*"/,'un style fixe en ligne : le mettre dans un fichier .css'],
  [/toISOString\(\)\.slice\(0,\s*10\)/,'toISOString() pour un jour : utiliser iso() ou todayISO()'],[/\b(src|href)="https?:\/\//,'un domaine externe'],[/\b(alert|confirm|prompt)\(/,'alert, confirm ou prompt']];
(async()=>{
  let ko=0;const veut=k=>!filtres.length||filtres.some(f=>k.includes(f));
  const src=path.join(DIR,'src');
  for(const f of fs.readdirSync(src).filter(f=>/\.js$/.test(f))) fs.readFileSync(path.join(src,f),'utf8').split('\n').forEach((l,i)=>{for(const [re,q] of INTERDITS) if(re.test(l)){ko++;console.log(`FAIL ${f}:${i+1} : ${q}`);}});
  const P=require(path.join(DIR,'tests','pages.js')), tmp=process.env.PN_GARDE==='1'?path.join(DIR,'tests','sortie'):fs.mkdtempSync(path.join(os.tmpdir(),'pn-module-'));
  fs.mkdirSync(tmp,{recursive:true});
  verifierNoms(null,{[NOM]:DIR});
  const L=[];
  for(const p of P.filter(p=>veut(p.nom))){
    const modules=Object.fromEntries([[NOM,DIR]].concat((TOUS||p.avec||[]).map(k=>[k,frere(k)])));
    const page=path.join(tmp,'test-'+p.nom+'.html');
    pageModule(Object.assign({},p,{sortie:page,modules,etapes:fs.readFileSync(path.join(DIR,'tests',p.etapes),'utf8')}));
    L.push({page,nom:p.nom,sortie:path.join(tmp,'out-'+p.nom+'.html')});
  }
  let total=0;
  const joue=lancerPages(L,(x,r)=>{total+=r.ok;ko+=r.pb.length;console.log(`${NOM}/${x.nom} : ${r.ok} réussis, ${r.pb.length} échoués${r.avant?' (2e essai ; 1er : '+r.avant.pb.map(l=>l.slice(0,160)).join(' | ')+')':''}`);for(const l of r.pb) console.log('  '+l.slice(0,600));});
  const rt=path.join(DIR,'tests','regles-test.js');let regles=null;
  if(fs.existsSync(path.join(DIR,'regles.rules'))&&veut('regles')){
    if(!fs.existsSync(rt)){ko++;console.log('FAIL tests/regles-test.js manque : chaque collection a au moins un accès refusé vérifié');}
    else regles=jouer(reglesCompletes(fs.readFileSync(path.join(__dirname,'..','firestore.rules'),'utf8'),null,{[NOM]:DIR}),[Object.assign({nom:NOM},require(rt))]);
  }
  await joue;
  if(regles){const r=await regles;ko+=r.ko;console.log(`${NOM}/regles : ${r.n-r.ko} accès justes, ${r.ko} faux`);}
  if(process.env.PN_GARDE!=='1') fs.rmSync(tmp,{recursive:true,force:true});else console.log('pages dans '+tmp);
  console.log(ko?`ÉCHEC : ${ko} problème(s), ${total} vérifications réussies`:`TOUT PASSE : ${total} vérifications`);process.exit(ko?1:0);
})().catch(e=>{console.error(e.message);process.exit(1);});
