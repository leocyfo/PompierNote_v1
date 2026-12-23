// Construit les pages de test du site avec connexion (test-auth-<scénario>.html)
const fs=require('fs');
const rd=f=>fs.readFileSync(f,'utf8');
const RT=fs.existsSync('../site/connexion.js')?'../site/connexion.js':'site-connexion.js';
const page=require('../outils/assembler.js').avecOptions(), runtime=rd(RT), mock=rd('mock-auth.js'), steps=rd('steps-auth.js');
const seed=JSON.parse(rd('seed-academy.json')).filter(d=>!d.path.startsWith('comptes/'));
const owner={uid:'u-own',email:'own@academie.test',pw:'secret1',displayName:'Thierry Mayrand'};
const ownDocs=[{path:'config/proprietaire',data:{uid:'u-own',cree:'2026-10-08T12:00:00Z'}},{path:'comptes/u-own',data:{role:'admin',ref:'',fiche:{nom:'Thierry Mayrand'},maj:'2026-10-08T12:00:00Z'}},{path:'profils/u-own',data:{nom:'Thierry Mayrand',courriel:'own@academie.test'}}];
const dem=(uid,nom,courriel,role,classe,statut)=>[{path:'demandes/'+uid,data:{nom,courriel,role,classe,message:'',statut,cree:'2026-10-08T13:00:00Z'}},{path:'profils/'+uid,data:{nom,courriel}}];
// admission en ligne : un candidat dont la demande est soumise (approve), et config/public avec un responsable (signin)
const seedPub=(JSON.parse(rd('seed-academy.json')).find(d=>d.path==='config/public')||{data:{}}).data;
const pubResp={path:'config/public',data:Object.assign({},seedPub,{confidentialite:{nom:'Julie Gagnon',fonction:'Directrice générale',courriel:'prp@academie.test',telephone:'450 258-4460',maj:'2026-12-01'}})};
const candDocs=Object.fromEntries(['naiss','dip','cv','permis','sante','opto','embarc'].map(k=>[k,{fourni:true,note:''}]));
const cand=[{path:'admissions/u-cand',data:{prenom:'Zoé',nom:'Lapointe',courriel:'zoe@academie.test',telephone:'450 555-0199',naissance:'2006-04-12',adresse:'Mirabel (Québec)',scolarite:'DES 2024',permis:'oui',etranger:false,documents:candDocs,message:'',statut:'soumise',cree:'2026-10-01T12:00:00Z',maj:'2026-10-02T12:00:00Z',soumise:'2026-10-02T12:00:00Z'}},{path:'profils/u-cand',data:{nom:'Zoé Lapointe',courriel:'zoe@academie.test'}}];
const SC={
  setup:{users:[],store:[],signedIn:null,seedGlobal:true,installEmail:'admin@academie.test'},
  request:{users:[owner],store:seed.concat(ownDocs),signedIn:null},
  approve:{users:[owner,{uid:'u-lea',email:'lea@academie.test',pw:'abc123'},{uid:'u-bob',email:'bob@academie.test',pw:'abc123'},{uid:'u-cand',email:'zoe@academie.test',pw:'zoe123'}],store:seed.concat(ownDocs,dem('u-lea','Léa Tremblay','lea@academie.test','student','119','en attente'),dem('u-bob','Bob Martin','bob@academie.test','teacher','','en attente'),cand),signedIn:'u-own'},
  refused:{users:[owner,{uid:'u-bob',email:'bob@academie.test',pw:'abc123'}],store:seed.concat(ownDocs,dem('u-bob','Bob Martin','bob@academie.test','student','','refusée')),signedIn:'u-bob'},
  signin:{users:[owner,{uid:'u-phil',email:'philippe@academie.test',pw:'prof123'}],store:seed.concat(ownDocs,[{path:'comptes/u-phil',data:{role:'teacher',ref:'e-proy',fiche:{nom:'Philippe Roy'},maj:'2026-10-08T12:00:00Z'}},{path:'profils/u-phil',data:{nom:'Philippe Roy',courriel:'philippe@academie.test'}},pubResp]),signedIn:null}
};
for(const [name,sc] of Object.entries(SC)){
  const pre=`<script>try{localStorage.clear()}catch(e){}window.__SCENARIO=${JSON.stringify(name)};window.__AUTH_SEED=${JSON.stringify({users:sc.users,store:sc.store,signedIn:sc.signedIn,installEmail:sc.installEmail||''})};${sc.seedGlobal?'window.__SEED='+JSON.stringify(JSON.parse(rd('seed-academy.json')))+';':''}</script>`;
  fs.writeFileSync(`test-auth-${name}.html`,'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Caserne-École</title></head><body>'+pre+'<script>'+runtime+'</script><script>'+mock+'</script>'+page+'<script>'+steps+'</script></body></html>');
}
// La démo : vrai écran de connexion + base gardée dans le navigateur
const DEMO=fs.existsSync('../demo/connexion-demo.js')?'../demo/connexion-demo.js':'demo-auth.js';
// demo-stale : une vieille copie de la démo (sans empreinte) reste dans le navigateur
const STALE='try{localStorage.setItem("caserne-ecole-demo-v15",JSON.stringify({users:[{uid:"demo-admin",email:"admin@demo.ca",pw:"demo123",displayName:"Direction"}],store:[["stock/vieux",{nom:"Vieux casque"}]],cur:"demo-admin"}))}catch(e){}';
for(const name of ['demo-login','demo-request','demo-stale']){
  const pre='<script>try{localStorage.clear()}catch(e){}'+(name==='demo-stale'?STALE:'')+'window.__errs=[];addEventListener("error",e=>__errs.push(String(e.message)));addEventListener("unhandledrejection",e=>__errs.push("rej:"+String(e.reason&&(e.reason.message||e.reason.code)||e.reason)));window.__NO_RELOAD=true;window.__SCENARIO='+JSON.stringify(name)+';window.__SEED='+rd('seed-academy.json').trim()+';</script>';
  fs.writeFileSync('test-auth-'+name+'.html','<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Caserne-École</title></head><body>'+pre+'<script>'+runtime+'</script><script>'+rd(DEMO)+'</script>'+page+'<script>'+steps+'</script></body></html>');
}
console.log(Object.keys(SC).concat(['demo-login','demo-request','demo-stale']).map(n=>'test-auth-'+n+'.html').join(' '));
