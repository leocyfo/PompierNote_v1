// Régénère index.html (site avec connexion), demo.html (démo), site/app.css et site/app.js (leurs styles et leur code),
// demo/donnees.js et les options/<nom>.js présents à partir de src/.
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const racine=path.join(__dirname,'..');
const lire=rel=>fs.readFileSync(path.join(racine,rel),'utf8'), ecrire=(rel,texte)=>fs.writeFileSync(path.join(racine,rel),texte);
const {assembler,option,nomsOptions,dictionnaire,reglesCompletes}=require('./assembler.js'), page0=assembler();
/* Le haut de la coquille (polices, styles) va dans le <head>, et son <title> est remplacé par celui de chaque page :
   rien de cela dans le <body>, pour un HTML valide (validator.w3.org). Le <body> commence au lien « Aller au contenu ». */
const coupe=page0.indexOf('<a class="skip"');
if(coupe<0) throw new Error('page.html : le lien « Aller au contenu » (<a class="skip">) doit ouvrir le <body>');
let hautPage=page0.slice(0,coupe).replace(/<title>[^<]*<\/title>\n?/,'').trimEnd()+'\n', page=page0.slice(coupe);

/* Polices : index.html et demo.html prennent celles du site (site/polices/), sans appel à Google Fonts. La page autonome
   (assembler.js, claude.ai) garde le lien de page.html : chaque graisse qu’il demande doit donc exister dans site/polices/. */
const faces=lire('site/polices/polices.css').match(/@font-face\s*\{[^}]*\}/g)||[];
const google=/fonts\.googleapis\.com\/css2\?([^"]+)"/.exec(hautPage);
if(google) for(const [,fam,poids] of google[1].replace(/&amp;/g,'&').matchAll(/family=([^:&]+)(?::wght@([\d;]+))?/g)){
  const nom=fam.replace(/\+/g,' ');
  for(const p of (poids||'400').split(';').map(Number)) if(!faces.some(f=>{
    const g=/font-weight:\s*(\d+)(?:\s+(\d+))?/.exec(f);
    return f.includes('font-family:"'+nom+'"')&&g&&p>=+g[1]&&p<=+(g[2]||g[1]);
  })) throw new Error('page.html demande '+nom+' '+p+' à Google Fonts : ajoutez cette graisse dans site/polices/ (fichier .woff2 et polices.css)');
}
hautPage=hautPage.replace(/^<link [^>]*\/\/fonts\.(googleapis|gstatic)\.com[^>]*>\n/gm,'');
if(/fonts\.(googleapis|gstatic)\.com/.test(hautPage)) throw new Error('page.html : un appel à Google Fonts reste dans le <head> (une balise <link> par ligne)');

/* Les styles et le code vont dans site/app.css et site/app.js, chargés au même endroit que le <style> et le <script> de
   page.html (le code garde la même portée globale, entre les mêmes scripts). Le navigateur les garde pour index.html et
   demo.html, et d’une version à l’autre tant qu’ils ne changent pas ; ?v= (empreinte du contenu) : une page ne reçoit
   jamais les styles ou le code d’une autre version. La page autonome (assembler.js) reste en un seul fichier. */
const s0=hautPage.indexOf('<style>\n'), s1=hautPage.indexOf('</style>\n'), j0=page.indexOf('<script>\n'), j1=page.lastIndexOf('</script>');
if(s0<0||s1<s0||hautPage.indexOf('<style',s0+1)>=0) throw new Error('page.html : le haut de la page doit avoir un seul <style>');
if(j0<0||page.indexOf('<script')!==j0||page.slice(j1).trim()!=='</script>') throw new Error('page.html : le <body> doit finir par son seul <script>');
const css='/* PompierNote : styles du site, générés par outils/construire.js à partir de src/styles/ (ne pas modifier ici) */\n'+hautPage.slice(s0+8,s1);
const js='/* PompierNote : code du site, généré par outils/construire.js à partir de src/js/ (ne pas modifier ici) */\n'+page.slice(j0+9,j1);
const empreinte=t=>crypto.createHash('sha1').update(t).digest('hex').slice(0,10);
/* le code est compacté (outils/compacter.js, terser) ; sans terser, il reste tel quel et on le dit (PN_NO_COMPACT=1 : jamais) */
let terserAbsent=false;
const compacter=t=>{
  if(process.env.PN_NO_COMPACT==='1'||terserAbsent) return t;
  try{return require('child_process').execFileSync(process.execPath,[path.join(__dirname,'compacter.js')],{input:t,encoding:'utf8',maxBuffer:64*1024*1024,stdio:['pipe','pipe','pipe']});}
  catch(e){terserAbsent=true;console.warn('Attention : code non compacté ('+String(e.stderr||e.message).trim()+'). Installez terser '+require('./compacter.js').TERSER_VERSION+' (npm install --no-save terser@'+require('./compacter.js').TERSER_VERSION+').');return t;}
};
const jsC=compacter(js);
ecrire('site/app.css',css);
ecrire('site/app.js',jsC);
hautPage=hautPage.slice(0,s0)+'<link rel="stylesheet" href="site/polices/polices.css">\n<link rel="stylesheet" href="site/app.css?v='+empreinte(css)+'">\n'+hautPage.slice(s1+9);
page=page.slice(0,j0)+'<script src="site/app.js?v='+empreinte(jsC)+'"></script>'+page.slice(j1+9);

/* manifest.webmanifest et theme-color : le site s’installe comme une application (écran d’accueil, bureau) */
/* Politique de sécurité du contenu : le code ne vient que du site et de Firebase (gstatic) ; aucun script en ligne ;
   la base et la connexion passent par les serveurs de Google ; images du site, des photos (data:, blob:) et de la caméra */
const CSP='<meta http-equiv="Content-Security-Policy" content="'+["default-src 'self'","script-src 'self' https://www.gstatic.com","style-src 'self' 'unsafe-inline'","img-src 'self' data: blob:","font-src 'self'","media-src 'self' blob:","connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebaseapp.com https://www.gstatic.com","frame-src https://*.firebaseapp.com https://*.web.app","worker-src 'self'","manifest-src 'self'","object-src 'none'","base-uri 'self'","form-action 'self'"].join('; ')+'">';
const tete=(titre,desc)=>'<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'+CSP+'\n<title>'+titre+'</title>\n<meta name="description" content="'+desc+'">\n<meta name="author" content="PompierNote">\n<meta name="theme-color" content="#0E1A2B">\n<link rel="icon" type="image/svg+xml" href="site/embleme.svg">\n<link rel="apple-touch-icon" href="site/icone-180.png">\n<link rel="manifest" href="site/manifest.webmanifest">\n'+hautPage+'</head>\n<body>\n';
ecrire('demo/donnees.js','/* Données d’exemple (générées par outils/construire.js) */\nwindow.__SEED='+lire('tests/seed-academy.json').trim()+';\n');
ecrire('demo.html',tete('PompierNote (démo) · Académie des pompiers','Démo de PompierNote : horaire, classes, élèves, personnel, présences, examens, stock et comptes.')+'<script src="demo/donnees.js"></script>\n<script src="site/connexion.js"></script>\n<script src="demo/connexion-demo.js"></script>\n'+page+'\n</body>\n</html>\n');
ecrire('index.html',tete('PompierNote · Académie des pompiers','Horaire, présences, examens et stock de l’Académie des pompiers.')+'<script src="config.js"></script>\n<script src="site/connexion.js"></script>\n<script type="module" src="site/firebase.js"></script>\n'+page+'\n</body>\n</html>\n');
/* le dictionnaire anglais (02-langue.js) : src/i18n/en/*.json et ceux des modules, réunis dans site/en.js, chargé seulement en anglais */
ecrire('site/en.js','/* PompierNote : textes de l’interface en anglais (généré par outils/construire.js depuis src/i18n/en/) */\nwindow.__PN_EN='+JSON.stringify(dictionnaire())+';\n');
/* les modules présents (src/options/) : leur fichier, leurs règles d’accès, et leur place dans le service worker */
const presentes=nomsOptions(), dOpt=path.join(racine,'options');
if(fs.existsSync(dOpt)) for(const f of fs.readdirSync(dOpt)) if(f.endsWith('.js')&&!presentes.includes(f.slice(0,-3))) fs.rmSync(path.join(dOpt,f));
if(presentes.length) fs.mkdirSync(dOpt,{recursive:true});else fs.rmSync(dOpt,{recursive:true,force:true});
for(const k of presentes) ecrire('options/'+k+'.js',compacter(option(k)));
if(presentes.length) ecrire('regles-completes.rules',reglesCompletes(lire('firestore.rules')));else fs.rmSync(path.join(racine,'regles-completes.rules'),{force:true});
{let sw=lire('sw.js');const L=presentes.map(k=>'./options/'+k+'.js'), v=/const COPIE='(pompiernote-v\d+)[^']*'/.exec(sw);
 if(!v||!/^const OPTIONS=\[.*\];$/m.test(sw)) throw new Error('sw.js : COPIE ou OPTIONS introuvable');
 /* la copie gardée change de nom quand la liste des modules change : les anciens fichiers partent */
 sw=sw.replace(v[0],()=>`const COPIE='${v[1]}${L.length?'-'+empreinte(L.join()).slice(0,6):''}'`).replace(/^const OPTIONS=\[.*\];$/m,()=>'const OPTIONS=['+L.map(f=>`'${f}'`).join(',')+'];');
 ecrire('sw.js',sw);}
console.log('index.html, demo.html, site/app.css, site/app.js, site/en.js, demo/donnees.js, sw.js'+(presentes.length?', regles-completes.rules':'')+' et options/ ('+(presentes.join(', ')||'aucun')+') régénérés');
