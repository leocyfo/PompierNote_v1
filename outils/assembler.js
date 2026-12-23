// Assemble la page du site à partir de ses morceaux :
//   src/page.html          la coquille (titre, structure de la page, emplacements des styles et du code)
//   src/styles/NN-nom.css  les styles, dans l’ordre des numéros
//   src/js/NN-nom.js       le code, dans l’ordre des numéros (les morceaux partagent la même portée)
//   src/options/<nom>/     un module, un fichier à part chargé par la page s’il est ajouté : ses NN-*.css et NN-*.js, en.json, regles.rules
//                          (copié du dossier du module par outils/options.js : ne pas modifier ici)
// Usage : const {assembler,option}=require('./assembler.js'); const page=assembler(), stock=option('stock');
//         avecOptions() : la page et ses options dans un seul fichier (pages de test)
//         node outils/assembler.js [fichier de sortie]   (sans fichier : affiche la taille)
const fs=require('fs'), path=require('path'), crypto=require('crypto'), vm=require('vm');
const lire=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const SRC=fs.existsSync(path.join(__dirname,'src','page.html'))?path.join(__dirname,'src'):path.join(__dirname,'..','src');
function morceaux(src,dir,ext){
  return fs.readdirSync(path.join(src,dir)).filter(f=>new RegExp('^\\d\\d-.+\\.'+ext+'$').test(f)).sort();
}
/* Où sont les modules : { nom : dossier } — src/options/<nom>/ (posés par options.js), plus ceux de « extra » : un dossier de
   module (Pompier note/<nom>), avec son code dans src/. PN_SANS=1 : sans ceux de src/options/ (les tests du site seul). Un module en double prend celui de « extra » (tests). */
function dossiers(src,extra){
  const d=path.join(src||SRC,'options'), m={};
  if(fs.existsSync(d)&&process.env.PN_SANS!=='1') for(const k of fs.readdirSync(d).sort()) if(fs.statSync(path.join(d,k)).isDirectory()) m[k]=path.join(d,k);
  for(const [k,v] of Object.entries(extra||{})) m[k]=v;
  return Object.fromEntries(Object.entries(m).sort((a,b)=>a[0]<b[0]?-1:1));
}
const nomsOptions=(src,extra)=>Object.keys(dossiers(src,extra));
/* Les fichiers numérotés d’un module, dans son dossier ou dans son sous-dossier src/ */
function fichiersModule(dir,ext){
  const d=fs.existsSync(path.join(dir,'src'))?path.join(dir,'src'):dir;
  return fs.readdirSync(d).filter(f=>new RegExp('^\\d\\d-.+\\.'+ext+'$').test(f)).sort().map(f=>path.join(d,f));
}
const joint=L=>L.map(f=>{const t=lire(f);return t.endsWith('\n')?t:t+'\n';}).join('');
/* Le contenu du fichier options/<nom>.js : les styles arrivent avec le code */
function option(k,src,extra){
  const dir=dossiers(src,extra)[k];if(!dir) throw new Error('option inconnue : '+k);
  return `/* PompierNote · option « ${k} » : généré par outils/construire.js à partir du module ${k} */\n'use strict';\noptStyles(${JSON.stringify(joint(fichiersModule(dir,'css')))});\n${joint(fichiersModule(dir,'js'))}`;
}
/* Tout le code partage une seule portée : un nom déjà pris empêcherait un module de charger, ou remplacerait une fonction du
   site sans le dire. On refuse, en nommant le nom et les deux endroits. */
const FONCTION=/^(?:async\s+)?function\*?\s+([\w$]+)/gm;
function verifierNoms(src,extra){
  const D=dossiers(src,extra), noms=Object.keys(D);if(!noms.length) return;
  const site=morceaux(src||SRC,'js','js').map(f=>lire(path.join(src||SRC,'js',f))).join('\n').replace(/^init\(\);\s*$/m,'');
  const vus=new Map(), note=(code,qui)=>{for(const m of code.matchAll(FONCTION)){const q=vus.get(m[1]);if(q) throw new Error(`Nom en double : « ${m[1]} » est dans ${q} et dans ${qui}. Renommez-le dans le module.`);vus.set(m[1],qui);}};
  note(site,'le site');
  const faits=[['le site',site]];
  for(const k of noms){
    const qui='le module « '+k+' »', code=joint(fichiersModule(D[k],'js'));
    try{new vm.Script(code);}catch(e){throw new Error('Erreur dans '+qui+' : '+e.message);}
    note(code,qui);
    for(const [q,c] of faits) try{new vm.Script(c+'\n'+code);}catch(e){
      const n=(/Identifier '([^']+)'/.exec(e.message)||[])[1];
      throw new Error(n?`Nom en double : « ${n} » est dans ${q} et dans ${qui}. Renommez-le dans le module.`:'Erreur dans '+qui+' : '+e.message);}
    faits.push([qui,code]);
  }
}
/* Les textes anglais : ceux du site, puis ceux de chaque module (en.json) */
function dictionnaire(src,extra){
  const d=path.join(src||SRC,'i18n','en'), D={};
  if(fs.existsSync(d)) for(const f of fs.readdirSync(d).filter(x=>x.endsWith('.json')).sort()) Object.assign(D,JSON.parse(lire(path.join(d,f))));
  for(const dir of Object.values(dossiers(src,extra))){const f=path.join(dir,'en.json');if(fs.existsSync(f)) for(const [k,v] of Object.entries(JSON.parse(lire(f)))) if(!(k in D)) D[k]=v;}
  return D;
}
/* firestore.rules, plus regles.rules de chaque module, dans le même bloc. Deux règles pour la même collection s’ajouteraient
   (la plus permissive gagne) : on refuse, comme une fonction en double. */
function reglesCompletes(base,src,extra){
  const D=dossiers(src,extra);let t=base.replace(/\r\n/g,'\n').trimEnd();
  const fin=/\n  \}\n\}$/.exec(t);if(!fin) throw new Error('firestore.rules : la fin attendue est « } } »');
  /* le chemin au premier niveau seulement (4 espaces dans le site, aucun dans un module) */
  const cles=(x,m)=>[...x.matchAll(new RegExp('^'+m+'(?:match (/[^\\s{]+/\\{[^}]+\\}|/[^\\s{]+)|function (\\w+))','gm'))].map(z=>z[1]?'match '+z[1].replace(/\{[^}]+\}/g,'{}'):'function '+z[2]);
  const vus=new Map(cles(t,'    ').map(c=>[c,'le site'])), ajouts=[];
  for(const [k,dir] of Object.entries(D)){
    const f=path.join(dir,'regles.rules');if(!fs.existsSync(f)) continue;
    const r=lire(f).trimEnd();
    for(const c of cles(r,'')){if(vus.has(c)) throw new Error(`Règle en double : « ${c} » est dans ${vus.get(c)} et dans le module « ${k} ».`);vus.set(c,'le module « '+k+' »');}
    ajouts.push(`\n    // ---- Module ${k} ----\n`+r.split('\n').map(l=>l?'    '+l:l).join('\n'));
  }
  return t.slice(0,fin.index)+(ajouts.length?'\n'+ajouts.join('\n'):'')+t.slice(fin.index)+'\n';
}
function assembler(src,extra){
  src=src||SRC;verifierNoms(src,extra);
  let page=lire(path.join(src,'page.html'));
  for(const [repere,dir,ext] of [['/*@@STYLES@@*/\n','styles','css'],['/*@@SCRIPTS@@*/\n','js','js']]){
    if(page.split(repere).length!==2) throw new Error('page.html : le repère '+repere.trim()+' doit apparaître une seule fois');
    const noms=morceaux(src,dir,ext);
    if(!noms.length) throw new Error('aucun morceau dans '+path.join(src,dir));
    const texte=noms.map(f=>{const t=lire(path.join(src,dir,f));return t.endsWith('\n')?t:t+'\n';}).join('');
    page=page.replace(repere,()=>texte);
  }
  /* la page et ses options vont ensemble : le navigateur ne garde pas une option d’une version précédente */
  const ver=crypto.createHash('sha1').update(nomsOptions(src,extra).map(k=>option(k,src,extra)).join('')).digest('hex').slice(0,10);
  return page.replace('/*@@OPTIONS@@*/',()=>nomsOptions(src,extra).map(k=>JSON.stringify(k)).join(',')).replace('@@OPT_VER@@',()=>ver);
}
/* Les options sont déjà là quand le site démarre : il ne va pas chercher leurs fichiers */
function avecOptions(src,extra){
  const page=assembler(src,extra), cut=page.lastIndexOf('init();');
  return page.slice(0,cut)+nomsOptions(src,extra).map(k=>option(k,src,extra).replace("'use strict';\n",'')).join('')+page.slice(cut);
}
module.exports={assembler,dossiers,dictionnaire,reglesCompletes,verifierNoms,avecOptions,option,nomsOptions,morceaux,SRC};
if(require.main===module){
  /* la version d’un seul fichier (claude.ai) n’a pas le dossier site/lib : elle charge les deux bibliothèques du code QR
     depuis leur site, avec l’empreinte de la copie locale (SRI) : un fichier modifié là-bas serait refusé */
  const sri=f=>'sha384-'+crypto.createHash('sha384').update(fs.readFileSync(path.join(SRC,'..','site','lib',f))).digest('base64');
  const page=assembler().replace("'site/lib/qrcode.min.js'",()=>JSON.stringify('https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js#'+sri('qrcode.min.js'))).replace("'site/lib/jsQR.min.js'",()=>JSON.stringify('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js#'+sri('jsQR.min.js'))), sortie=process.argv[2];
  if(sortie){fs.writeFileSync(sortie,page);console.log(sortie+' écrit ('+page.length+' caractères)');}
  else console.log('page assemblée : '+page.length+' caractères, '+morceaux(SRC,'styles','css').length+' fichiers de styles, '+morceaux(SRC,'js','js').length+' fichiers de code, options : '+nomsOptions().join(', '));
}
