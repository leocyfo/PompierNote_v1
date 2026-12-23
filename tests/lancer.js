// Lance les pages de test dans Chrome sans fenêtre et affiche les résultats.
//   node tests/lancer.js             toute la suite
//   node tests/lancer.js ac lock     seulement les pages dont le nom contient « ac » ou « lock »
// Chrome : variable CHROME_PATH, sinon les emplacements habituels (Windows, macOS, Linux).
// Code de sortie : 0 si tout passe, 1 s’il y a un échec, une erreur ou une page sans résultat.
const path=require('path'), {spawnSync}=require('child_process'), {lancerPages}=require('./chrome.js');
process.chdir(__dirname);

// Les pages de test sont construites à partir des sources (src/) à chaque lancement
for(const b of ['build-test.js','build-ac.js','build-lock.js','build-auth.js','build-phone.js','build-socle.js']){
  const r=spawnSync(process.execPath,[b],{encoding:'utf8',env:Object.assign({},process.env,{PN_SANS:'1'})});
  if(r.status!==0){console.error('construction impossible ('+b+') :\n'+(r.stderr||r.stdout));process.exit(1);}
}

/* les modules posés dans le site (src/options/) : les pages d’avant vérifient le site seul (PN_SANS), celles-ci le tout ensemble */
const ENS=JSON.parse(spawnSync(process.execPath,['build-ensemble.js'],{encoding:'utf8'}).stdout||'null');
if(!ENS){console.error('construction impossible (build-ensemble.js)');process.exit(1);}
const PAGES=['test.html','test-ac.html','test-lock-s.html','test-lock-t.html','test-phone.html','test-socle-ad.html','test-socle-el.html','test-socle-tel.html','test-socle-sans.html']
  .concat(['setup','request','approve','refused','signin','demo-login','demo-request','demo-stale'].map(n=>'test-auth-'+n+'.html'),ENS);
const filtres=process.argv.slice(2), pages=PAGES.filter(p=>!filtres.length||filtres.some(f=>p.includes(f)));
if(!pages.length){console.error('aucune page de test ne correspond à : '+filtres.join(' '));process.exit(1);}

// Sur GitHub, chaque problème devient aussi une annotation visible dans le résumé de l’exécution
const CI=!!process.env.GITHUB_ACTIONS, note=(p,l)=>{if(CI) console.log('::error title='+p+'::'+l.slice(0,400).replace(/%/g,'%25').replace(/\r/g,'%0D').replace(/\n/g,'%0A'));};
let total=0, rates=0, reprises=0;
function dit({page},res){
  const p=path.basename(page);total+=res.ok;
  if(res.avant){reprises++;console.log(p+' : '+res.ok+' réussis au 2e essai (1er essai : '+res.avant.pb.map(l=>l.slice(0,120)).join(' | ')+')');return;}
  if(!res.fini){rates++;console.log(p+' : AUCUN RÉSULTAT');for(const l of res.pb){console.log('  '+l);note(p,l);}return;}
  rates+=res.pb.length;
  console.log(p+' : '+res.ok+' réussis, '+res.ko+' échoués'+(res.errs?' · erreurs de la page':''));
  for(const l of res.pb){console.log('  '+l.slice(0,400));note(p,l);}
}
lancerPages(pages.map(p=>({page:path.join(__dirname,p),sortie:path.join(__dirname,p.replace(/^test/,'out'))})),dit).then(()=>{
  /* sans filtre : les outils des modules aussi (construction, règles réunies) ; node outils/tester-regles.js joue les vraies règles, à part (Java) */
  if(!filtres.length){const r=spawnSync(process.execPath,['outils-socle.js'],{encoding:'utf8'});console.log(r.stdout.trim());if(r.status!==0){rates++;console.log(r.stderr);}}
  if(reprises) console.log(reprises+' page(s) réussie(s) au 2e essai');
  console.log(rates?'ÉCHEC : '+rates+' problème(s), '+total+' vérifications réussies':'TOUT PASSE : '+total+' vérifications sur '+pages.length+' pages');
  process.exit(rates?1:0);
}).catch(e=>{console.error(e.message);process.exit(1);});
