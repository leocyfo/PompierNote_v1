/* PompierNote · démo : connexion et base de données simulées, gardées dans ce navigateur (localStorage).
   Sert à essayer la connexion, la demande de compte et l’approbation sans Firebase.
   Rien n’est envoyé ailleurs ; « Réinitialiser la démo » efface tout. */
(function(){
  const KEY='caserne-ecole-demo-v15';
  const copy=v=>JSON.parse(JSON.stringify(v));
  const DEMO=[
    {uid:'demo-admin',email:'admin@demo.ca',pw:'demo123',displayName:'Direction de l’Académie',label:'Administration'},
    {uid:'demo-mleduc',email:'marie.leduc@demo.ca',pw:'demo123',displayName:'Marie Leduc',label:'Enseignante · Marie Leduc'},
    {uid:'demo-alexandre',email:'alexandre.beaulieu@demo.ca',pw:'demo123',displayName:'Alexandre Beaulieu',label:'Élève · Alexandre Beaulieu'},
    {uid:'demo-vtremblay',email:'vincent.tremblay@demo.ca',pw:'demo123',displayName:'Vincent Tremblay',label:'Instructeur · Vincent Tremblay'}
  ];
  function seed(){
    const now='2026-10-08T12:00:00.000Z';
    const docs=(window.__SEED||[]).filter(d=>!/^comptes\//.test(d.path)).map(d=>[d.path,copy(d.data)]);
    const get=p=>(docs.find(d=>d[0]===p)||[])[1]||{};
    const e=get('eleves/el-119-01'), t=get('enseignants/e-mleduc');
    docs.push(['config/proprietaire',{uid:'demo-admin',cree:now}]);
    docs.push(['comptes/demo-admin',{role:'admin',ref:'',fiche:{nom:'Direction de l’Académie'},maj:now}]);
    docs.push(['comptes/demo-mleduc',{role:'teacher',ref:'e-mleduc',fiche:{nom:t.nom||'Marie Leduc',fonction:t.fonction||'',statut:t.statut||'',courriel:t.courriel||'',telephone:''},maj:now}]);
    docs.push(['comptes/demo-alexandre',{role:'student',ref:'el-119-01',fiche:{nom:e.nom||'Alexandre Beaulieu',groupe:e.groupe||'c119',numero:e.numero==null?null:e.numero,fonction:e.fonction||'',naissance:e.naissance||'',parent:e.parent||'',courriel:e.courriel||'',telephone:e.telephone||''},maj:now}]);
    const j=get('enseignants/e-vtremblay');
    docs.push(['comptes/demo-vtremblay',{role:'teacher',ref:'e-vtremblay',fiche:{nom:j.nom||'Vincent Tremblay',fonction:j.fonction||'',statut:j.statut||'',courriel:j.courriel||'',telephone:''},maj:now}]);
    for(const u of DEMO) docs.push(['profils/'+u.uid,{nom:u.displayName,courriel:u.email,maj:now}]);
    return {users:DEMO.map(({uid,email,pw,displayName})=>({uid,email,ph:sha256(sel(uid,pw)),displayName})),store:docs,cur:null};
  }
  /* Les mots de passe ne sont jamais gardés en clair : seulement leur empreinte SHA-256, salée par l’identifiant du compte.
     crypto.subtle la calcule quand le navigateur l’offre ; sinon (page ouverte en http:// sur le réseau local), sha256()
     ci-dessous donne la même. Elle sert aussi au départ, sans attendre : comptes de démo et anciens comptes en clair. */
  const sel=(uid,pw)=>'pompiernote-demo|'+uid+'|'+pw;
  const K=[], H0=[];
  {const f=x=>(x-Math.floor(x))*4294967296|0;for(let n=2;K.length<64;n++){let p=true;for(let d=2;d*d<=n;d++)if(n%d===0){p=false;break;}if(p){if(H0.length<8)H0.push(f(Math.sqrt(n)));K.push(f(Math.cbrt(n)));}}}
  function sha256(s){
    const b=new TextEncoder().encode(s), l=b.length, m=new Uint8Array((l+72)>>6<<6);
    m.set(b);m[l]=128;const v=new DataView(m.buffer);v.setUint32(m.length-4,l*8);
    const H=H0.slice(), w=new Int32Array(64), r=(x,n)=>x>>>n|x<<32-n;
    for(let i=0;i<m.length;i+=64){
      for(let j=0;j<64;j++)w[j]=j<16?v.getInt32(i+j*4):(r(w[j-2],17)^r(w[j-2],19)^w[j-2]>>>10)+w[j-7]+(r(w[j-15],7)^r(w[j-15],18)^w[j-15]>>>3)+w[j-16];
      let [a,b2,c,d,e,f,g,h]=H;
      for(let j=0;j<64;j++){const t1=h+(r(e,6)^r(e,11)^r(e,25))+(e&f^~e&g)+K[j]+w[j]|0, t2=(r(a,2)^r(a,13)^r(a,22))+(a&b2^a&c^b2&c)|0;h=g;g=f;f=e;e=d+t1|0;d=c;c=b2;b2=a;a=t1+t2|0;}
      [a,b2,c,d,e,f,g,h].forEach((x,k)=>{H[k]=H[k]+x|0;});
    }
    return H.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('');
  }
  const hash=async(uid,pw)=>{
    const s=sel(uid,String(pw));
    try{const C=window.crypto;if(C&&C.subtle){const d=await C.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('');}}catch(e){}
    return sha256(s);
  };
  /* l’empreinte des données d’exemple : quand une nouvelle version du site les change, la démo repart de ces données (on reste connecté) */
  const SIG=(()=>{const t=JSON.stringify(window.__SEED||[]);let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return t.length+'.'+(h>>>0).toString(36);})();
  let state=null;
  try{state=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){state=null;}
  if(!state||!Array.isArray(state.store)||state.sig!==SIG) state=Object.assign(seed(),{cur:state&&state.cur||null});
  /* un compte gardé par une version précédente, avec son mot de passe en clair : il passe à l’empreinte, sans perte */
  for(const u of state.users) if(u.pw!=null){if(!u.ph)u.ph=sha256(sel(u.uid,String(u.pw)));delete u.pw;}
  const users=new Map(state.users.map(u=>[u.email.toLowerCase(),u]));
  const store=new Map(state.store);
  let cur=state.cur?[...users.values()].find(u=>u.uid===state.cur)||null:null;
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({sig:SIG,users:[...users.values()],store:[...store],cur:cur?cur.uid:null}));}catch(e){}};
  save();

  const L=new Set(), authL=new Set();
  /* plusieurs changements d’affilée (une clôture d’année en retire des centaines) : un seul enregistrement et un seul avis */
  let fireT=0;
  const fire=()=>{if(fireT)return;fireT=setTimeout(()=>{fireT=0;save();for(const l of L)l();},0);};
  const tick=()=>new Promise(r=>setTimeout(r,60));
  const meta={fromCache:false,hasPendingWrites:false};
  const snapDoc=p=>{const v=store.get(p);return {id:p.split('/').pop(),exists:!!v,data:()=>v?copy(v):undefined,metadata:meta};};
  const ops={'==':(a,b)=>a===b,'!=':(a,b)=>a!==b,'>=':(a,b)=>a>=b,'<=':(a,b)=>a<=b,'>':(a,b)=>a>b,'<':(a,b)=>a<b};
  function q(col,f){
    const depth=col.split('/').length+1;
    const run=()=>{const docs=[];for(const [p,v] of store){if(p.split('/').length!==depth||!p.startsWith(col+'/'))continue;if(f.every(([k,o,x])=>ops[o]&&ops[o](v[k],x)))docs.push(snapDoc(p));}docs.sort((a,b)=>a.id<b.id?-1:1);return {docs,size:docs.length,empty:!docs.length,docChanges:()=>[],metadata:meta};};
    return {path:col,where:(k,o,x)=>q(col,[...f,[k,o,x]]),orderBy(){return this;},limit(){return this;},get:async()=>run(),
      onSnapshot(cb){const l=()=>setTimeout(()=>cb(run()),0);L.add(l);l();return ()=>L.delete(l);},
      doc:id=>ref(col+'/'+(id||Math.random().toString(36).slice(2)))};
  }
  /* inc(n) : un incrément, comme celui de la vraie base. Un marqueur { __pn_inc__: n } (il passe la copie JSON) que
     merge() ajoute au nombre déjà là ; ailleurs (set, nouvel objet), il devient n, comme un champ absent qui part de 0. */
  const INC='__pn_inc__';
  const isInc=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===1&&typeof v[INC]==='number';
  const sansInc=v=>isInc(v)?v[INC]:Array.isArray(v)?v.map(sansInc):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,sansInc(x)])):v;
  /* update() fusionne comme la vraie base : les objets imbriqués se fusionnent, le reste (tableaux, null) remplace */
  const merge=(t,s)=>{for(const [k,v] of Object.entries(s)){if(isInc(v))t[k]=(typeof t[k]==='number'?t[k]:0)+v[INC];else if(v&&typeof v==='object'&&!Array.isArray(v)&&t[k]&&typeof t[k]==='object'&&!Array.isArray(t[k]))merge(t[k],v);else t[k]=sansInc(v);}return t;};
  function ref(p){return {id:p.split('/').pop(),path:p,get:async()=>snapDoc(p),
    set:async d=>{store.set(p,sansInc(copy(d)));fire();},
    update:async d=>{if(!store.has(p))throw {code:'invalid_argument',message:'Document introuvable'};store.set(p,merge(store.get(p),copy(d)));fire();},
    delete:async()=>{store.delete(p);fire();},
    onSnapshot(cb){const l=()=>setTimeout(()=>cb(snapDoc(p)),0);L.add(l);l();return ()=>L.delete(l);}};}
  const err=c=>Object.assign(new Error(c),{code:c});
  const pub=u=>u?{uid:u.uid,email:u.email,displayName:u.displayName||''}:null;
  const setCur=u=>{cur=u;save();setTimeout(()=>authL.forEach(f=>f(pub(u))),0);};

  window.__DEMO_LOCAL=true;
  window.__DEMO_RESET=()=>{try{localStorage.removeItem(KEY);}catch(e){}location.reload();};
  window.__setBackend({
    demo:{accounts:DEMO.map(({email,pw,label})=>({email,pw,label}))},
    db:{doc:ref,collection:p=>q(p,[]),inc:n=>({[INC]:+n||0}),
      batchSet:async L=>{for(const [p,d] of L)store.set(p,sansInc(copy(d)));fire();}},
    onAuth:cb=>{authL.add(cb);setTimeout(()=>cb(pub(cur)),0);return ()=>authL.delete(cb);},
    signIn:async(e,p)=>{await tick();const u=users.get(String(e).toLowerCase());if(!u||u.ph!==await hash(u.uid,p))throw err('auth/invalid-credential');setCur(u);return pub(u);},
    signUp:async(e,p,n)=>{await tick();const k=String(e).toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(k))throw err('auth/invalid-email');if(users.has(k))throw err('auth/email-already-in-use');if(String(p).length<6)throw err('auth/weak-password');
      const uid='demo-'+Math.random().toString(36).slice(2,10), u={uid,email:k,ph:await hash(uid,p),displayName:n||''};users.set(k,u);setCur(u);return pub(u);},
    signOut:async()=>{setCur(null);},
    /* comme Firebase : le mot de passe actuel d’abord (sinon auth/wrong-password), puis le nouveau (6 caractères ou plus) */
    changePassword:async(actuel,nouveau)=>{await tick();if(!cur)throw err('auth/no-current-user');if(cur.ph!==await hash(cur.uid,actuel))throw err('auth/wrong-password');
      if(String(nouveau).length<6)throw err('auth/weak-password');cur.ph=await hash(cur.uid,nouveau);save();},
    reset:async()=>{throw err('demo/no-email');},
    get:async p=>{await tick();const v=store.get(p);return {exists:!!v,data:v?copy(v):undefined};},
    set:async(p,d)=>{store.set(p,sansInc(copy(d)));fire();},
    watch:(p,cb)=>{const l=()=>setTimeout(()=>{const v=store.get(p);cb({exists:!!v,data:v?copy(v):undefined});},0);L.add(l);l();return ()=>L.delete(l);},
    list:async p=>[...store].filter(([k])=>k.startsWith(p+'/')&&k.split('/').length===p.split('/').length+1).map(([k,v])=>({id:k.split('/').pop(),data:copy(v)}))
  });
})();
