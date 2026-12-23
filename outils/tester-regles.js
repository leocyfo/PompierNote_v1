// Joue des lectures et des écritures contre les vraies règles d’accès, dans l’émulateur Firestore de Google (outil de test seulement :
// rien n’est ajouté au site, aucune donnée ne sort de l’ordinateur).
//   node outils/tester-regles.js                       les cas du site (tests/regles-site.js)
//   node outils/tester-regles.js ../stock ../compta    aussi les règles et les cas (regles-test.js) de ces modules
// Il faut Java 21 ou plus. L’émulateur (un fichier .jar) est téléchargé une seule fois dans ~/.cache/pompiernote ; PN_EMULATEUR : un autre chemin.
// Un cas : { nom, qui:'admin'|'enseignant'|'eleve'|'proprietaire'|'personne'|<autre, voir comptes>, op:'get'|'list'|'set'|'update'|'delete',
//            chemin, data, ou:[champ,op,valeur], permis:true|false }   set : créer ou remplacer ; update : fusionne ; null retire un champ.
const fs=require('fs'), path=require('path'), os=require('os'), crypto=require('crypto'), net=require('net'), {spawn}=require('child_process');
const {reglesCompletes}=require('./assembler.js');
const RAC=path.join(__dirname,'..'), VER='cloud-firestore-emulator-v1.20.2.jar', URL_JAR='https://storage.googleapis.com/firebase-preview-drop/emulator/'+VER, SHA='4a117fc297b1441eac1b7756e80442e86ef88865b9e3caf6f59eabf83da574f8';
const JAR=process.env.PN_EMULATEUR||path.join(os.homedir(),'.cache','pompiernote',VER);
async function telecharger(){
  if(fs.existsSync(JAR)) return;
  console.log('Téléchargement de l’émulateur Firestore (une seule fois)…');
  const r=await fetch(URL_JAR);if(!r.ok) throw new Error('émulateur introuvable ('+r.status+')');
  const b=Buffer.from(await r.arrayBuffer());
  if(crypto.createHash('sha256').update(b).digest('hex')!==SHA) throw new Error('le fichier de l’émulateur n’est pas celui attendu');
  fs.mkdirSync(path.dirname(JAR),{recursive:true});fs.writeFileSync(JAR,b);
}
const port=()=>new Promise(ok=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>ok(p));});});
/* Les valeurs dans le format de l’API */
const val=v=>v===null?{nullValue:null}:typeof v==='boolean'?{booleanValue:v}:typeof v==='number'?(Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v}):typeof v==='string'?{stringValue:v}
  :Array.isArray(v)?{arrayValue:{values:v.map(val)}}:{mapValue:{fields:champs(v)}};
const champs=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,val(v)]));
const nomCh=k=>/^[A-Za-z_]\w*$/.test(k)?k:'`'+k.replace(/([\\`])/g,'\\$1')+'`';
const feuilles=(o,p)=>Object.entries(o).flatMap(([k,v])=>{const c=(p?p+'.':'')+nomCh(k);return v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length?feuilles(v,c):[c];});
const jeton=(uid,mail)=>{const b=o=>Buffer.from(JSON.stringify(o)).toString('base64url'), t=Math.floor(Date.now()/1000);return b({alg:'none',typ:'JWT'})+'.'+b({iss:'https://securetoken.google.com/demo-pn',aud:'demo-pn',iat:t,exp:t+3600,auth_time:t,sub:uid,user_id:uid,email:mail,email_verified:true,firebase:{sign_in_provider:'password',identities:{}}})+'.';};
const OPS={'==':'EQUAL','<':'LESS_THAN','<=':'LESS_THAN_OR_EQUAL','>':'GREATER_THAN','>=':'GREATER_THAN_OR_EQUAL','array-contains':'ARRAY_CONTAINS','in':'IN'};
/* Les personnes des essais et ce que la base contient toujours */
const COMPTES={proprietaire:null,admin:{role:'admin',ref:''},enseignant:{role:'teacher',ref:'e-proy'},enseignant2:{role:'teacher',ref:'e-mleduc'},eleve:{role:'student',ref:'el-119-01'},eleve2:{role:'student',ref:'el-119-02'},exeleve:{role:'student',ref:'el-parti'}};
const BASE={'config/proprietaire':{uid:'u-proprietaire'},'config/ecole':{nom:'École d’essai'},'eleves/el-119-01':{nom:'Élève Un',groupe:'c119'},'eleves/el-119-02':{nom:'Élève Deux',groupe:'c119'},
  'groupes/c119':{nom:'Classe 119'},'enseignants/e-proy':{nom:'Enseignant Un'},'enseignants/e-mleduc':{nom:'Enseignant Deux'}};
async function jouer(regles,L){
  await telecharger();
  const p=await port(), h='127.0.0.1:'+p, api=`http://${h}/v1/projects/demo-pn/databases/(default)/documents`;
  const env=Object.assign({},process.env);for(const k of ['JAVA_TOOL_OPTIONS','_JAVA_OPTIONS']) delete env[k];
  const j=spawn('java',['-Xmx512m','-jar',JAR,'--host','127.0.0.1','--port',String(p)],{env,stdio:['ignore','pipe','pipe']});
  let err='';j.stderr.on('data',d=>{err+=d;});j.stdout.on('data',()=>{});let mort=null;j.on('error',e=>{mort=e.message;});j.on('exit',c=>{if(mort==null)mort='arrêté ('+c+')';});
  const arret=()=>{try{j.kill('SIGKILL');}catch(e){}};process.on('exit',arret);
  try{
    for(let i=0;;i++){try{await fetch(`http://${h}/`);break;}catch(e){if(mort!=null||i>150) throw new Error('l’émulateur ne démarre pas : '+(mort||'')+' '+err.slice(-400)+' (il faut Java 21 ou plus)');await new Promise(r=>setTimeout(r,200));}}
    const r=await fetch(`http://${h}/emulator/v1/projects/demo-pn:securityRules`,{method:'PUT',body:JSON.stringify({rules:{files:[{name:'firestore.rules',content:regles}]}})});
    const t=await r.text();if(!r.ok) throw new Error('règles refusées : '+t);
    const appel=(tok,m,u,b)=>fetch(api+u,{method:m,headers:Object.assign({'Content-Type':'application/json'},tok?{Authorization:'Bearer '+tok}:{}),body:b?JSON.stringify(b):undefined});
    let ko=0,n=0;
    for(const s of L){
      const C=Object.assign({},COMPTES,s.comptes||{}), semis=Object.assign({},BASE,s.semis||{});
      for(const [k,c] of Object.entries(C)) if(c) semis['comptes/u-'+k]=c;
      const poser=async()=>{await fetch(`http://${h}/emulator/v1/projects/demo-pn/databases/(default)/documents`,{method:'DELETE'});
        const W=Object.entries(semis).map(([k,v])=>({update:{name:'projects/demo-pn/databases/(default)/documents/'+k,fields:champs(v)}}));
        for(let i=0;i<W.length;i+=400){const z=await appel('owner','POST',':commit',{writes:W.slice(i,i+400)});if(!z.ok) throw new Error('semis impossible : '+await z.text());}};
      await poser();let sale=false;
      for(const c of s.cas){
        if(sale){await poser();sale=false;}
        const tok=c.qui==='personne'?null:jeton('u-'+c.qui,c.courriel||c.qui+'@exemple.ca');if(c.qui!=='personne'&&!(c.qui in C)&&!c.nouveau) throw new Error('personne inconnue : '+c.qui+' ('+c.nom+')');
        const u='/'+c.chemin.split('/').map(encodeURIComponent).join('/'), nom='projects/demo-pn/databases/(default)/documents/'+c.chemin;let q;
        if(c.op==='get') q=await appel(tok,'GET',u);
        else if(c.op==='list'){const F=(c.ou&&!Array.isArray(c.ou[0])?[c.ou]:c.ou||[]).map(([f,o,v])=>({fieldFilter:{field:{fieldPath:nomCh(f)},op:OPS[o],value:val(v)}}));
          q=await appel(tok,'POST',':runQuery',{structuredQuery:Object.assign({from:[{collectionId:c.chemin}]},F.length?{where:F.length>1?{compositeFilter:{op:'AND',filters:F}}:F[0]}:{})});}
        else if(c.op==='delete') q=await appel(tok,'DELETE',u);
        else if(c.op==='set') q=await appel(tok,'POST',':commit',{writes:[{update:{name:nom,fields:champs(c.data)}}]});
        /* fusionne, comme update du site ; le document doit exister */
        else if(c.op==='update') q=await appel(tok,'POST',':commit',{writes:[{update:{name:nom,fields:champs(c.data)},updateMask:{fieldPaths:feuilles(c.data)},currentDocument:{exists:true}}]});
        else throw new Error('opération inconnue : '+c.op);
        const x=await q.text(), refus=q.status===403||/PERMISSION_DENIED/.test(x), oui=q.ok&&!refus;
        if(oui&&c.op!=='get'&&c.op!=='list') sale=true;n++;
        /* une erreur qui n’est ni oui ni un refus (document absent, requête mal faite) n’est jamais une réussite */
        const bon=c.permis?oui||(c.op==='get'&&q.status===404):refus;
        if(!bon){ko++;console.log(`FAIL ${s.nom} · ${c.nom} : ${refus?'refusé':oui?'permis':'erreur '+q.status+' '+x.slice(0,200)}, attendu ${c.permis?'permis':'refusé'}`);}
      }
    }
    return {ko,n};
  }finally{arret();}
}
module.exports={jouer};
if(require.main===module) (async()=>{
  const D=process.argv.slice(2).map(d=>path.resolve(d)), extra=Object.fromEntries(D.map(d=>[path.basename(d),d]));
  const L=[];const site=path.join(RAC,'tests','regles-site.js');if(fs.existsSync(site)) L.push(Object.assign({nom:'site'},require(site)));
  for(const d of D){const f=[path.join(d,'tests','regles-test.js'),path.join(d,'regles-test.js')].find(fs.existsSync);if(!f) throw new Error('pas de regles-test.js dans '+d);L.push(Object.assign({nom:path.basename(d)},require(f)));}
  const r=await jouer(reglesCompletes(fs.readFileSync(path.join(RAC,'firestore.rules'),'utf8'),null,extra),L);
  console.log(r.ko?`ÉCHEC : ${r.ko} accès sur ${r.n}`:`TOUT PASSE : ${r.n} accès vérifiés avec les vraies règles`);process.exit(r.ko?1:0);
})().catch(e=>{console.error(e.message);process.exit(1);});
