/* PompierNote : branche le site sur Firebase (connexion + base de données Firestore).
   Les réglages du projet sont dans config.js (window.FIREBASE_CONFIG). La base est exposée à la page
   avec la même forme que celle de claude.ai : doc(), collection(), where(), onSnapshot()… */
const V='10.12.2';
const cfg=window.FIREBASE_CONFIG;
if(!cfg||!cfg.apiKey||!cfg.projectId){
  window.__setBackend(null);
}else{
  let mods;
  try{mods=await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`)
  ]);}catch(e){mods=null;}
  if(!mods){window.__backendFailed&&window.__backendFailed();}else{
  const [{initializeApp},A,F]=mods;
  const app=initializeApp(cfg);
  const auth=A.getAuth(app);
  auth.languageCode='fr';
  /* les données restent aussi sur l’appareil : sans réseau, la page les lit et garde les modifications jusqu’au retour du réseau */
  let fs;
  try{fs=F.initializeFirestore(app,{ignoreUndefinedProperties:true,localCache:F.persistentLocalCache({tabManager:F.persistentMultipleTabManager()})});}
  catch(e){fs=F.initializeFirestore(app,{ignoreUndefinedProperties:true});}

  // Les codes d’erreur de Firestore, traduits en ceux que la page connaît déjà
  const CODES={'permission-denied':'invalid_argument','unauthenticated':'revoked','unavailable':'unavailable','resource-exhausted':'quota_exceeded','not-found':'invalid_argument'};
  const wrap=e=>({code:CODES[e&&e.code]||String(e&&e.code||'unknown'),message:String(e&&e.message||e)});
  const meta=s=>({fromCache:!!(s.metadata&&s.metadata.fromCache),hasPendingWrites:!!(s.metadata&&s.metadata.hasPendingWrites)});
  const dsnap=s=>({id:s.id,exists:s.exists(),data:()=>s.data(),metadata:meta(s)});
  const qsnap=q=>({docs:q.docs.map(dsnap),size:q.size,empty:q.empty,metadata:meta(q),docChanges:()=>[]});
  const fail=e=>{throw wrap(e);};
  /* update() fusionne exactement comme la démo (demo/connexion-demo.js, merge) : les objets simples se fusionnent en
     profondeur ; un tableau, null ou toute autre valeur remplace. Chaque valeur finale devient un chemin de champ
     (FieldPath : n’importe quel caractère dans les clés). Un objet vide n’apporte rien, comme dans la démo.
     Un document absent échoue (invalid_argument), comme dans la démo : update() ne crée jamais de document. */
  const simple=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
  function chemins(o,pre,out){
    for(const [k,v] of Object.entries(o)){
      if(v===undefined) continue; // comme ignoreUndefinedProperties (et la copie JSON de la démo)
      if(simple(v)) chemins(v,[...pre,k],out); else out.push(new F.FieldPath(...pre,k),v);
    }
    return out;
  }
  async function update(r,d){
    try{
      const args=chemins(d||{},[],[]);
      if(!args.length){const s=await F.getDoc(r);if(!s.exists())throw {code:'not-found'};return;}
      await F.updateDoc(r,...args);
    }catch(e){throw wrap(e);}
  }
  function docRef(path){
    const r=F.doc(fs,path);
    return {id:r.id,path,
      get:()=>F.getDoc(r).then(dsnap,fail),
      set:d=>F.setDoc(r,d).catch(fail),
      /* fusion en profondeur, comme la base de claude.ai : une séance modifiée ne réécrit pas les autres */
      update:d=>update(r,d),
      delete:()=>F.deleteDoc(r).catch(fail),
      onSnapshot:(cb,err)=>F.onSnapshot(r,s=>cb(dsnap(s)),e=>{if(err)err(wrap(e));})};
  }
  function colRef(path,cons){
    const base=F.collection(fs,path), q=cons.length?F.query(base,...cons):base;
    return {path,
      where:(f,o,v)=>colRef(path,[...cons,F.where(f,o,v)]),
      orderBy:(f,d)=>colRef(path,[...cons,F.orderBy(f,d)]),
      limit:n=>colRef(path,[...cons,F.limit(n)]),
      get:()=>F.getDocs(q).then(qsnap,fail),
      onSnapshot:(cb,err)=>F.onSnapshot(q,s=>cb(qsnap(s)),e=>{if(err)err(wrap(e));}),
      doc:id=>docRef(path+'/'+(id||F.doc(base).id))};
  }
  const user=u=>u?{uid:u.uid,email:u.email||'',displayName:u.displayName||''}:null;
  window.__setBackend({
    /* inc(n) : un incrément atomique (quantités du stock) ; deux appareils qui ajoutent en même temps ne s’écrasent pas */
    db:{doc:docRef,collection:p=>colRef(p,[]),inc:n=>F.increment(n),
      /* batchSet([[chemin, données], …]) : plusieurs documents écrits ensemble, tout ou rien (sondages anonymes, 22-sondages.js) */
      batchSet:L=>{const b=F.writeBatch(fs);for(const [p,d] of L)b.set(F.doc(fs,p),d);return b.commit().catch(fail);}},
    onAuth:cb=>A.onAuthStateChanged(auth,u=>cb(user(u))),
    /* un compte avec la double authentification : la connexion demande ensuite le code de l’application (mfa.resolve) */
    signIn:(e,p)=>A.signInWithEmailAndPassword(auth,e,p).then(c=>user(c.user),x=>{
      if(x&&x.code==='auth/multi-factor-auth-required'){
        const r=A.getMultiFactorResolver(auth,x), h=r.hints.find(y=>y.factorId===A.TotpMultiFactorGenerator.FACTOR_ID)||r.hints[0];
        throw {code:'mfa',resolve:code=>r.resolveSignIn(A.TotpMultiFactorGenerator.assertionForSignIn(h.uid,String(code).replace(/\s/g,''))).then(c=>user(c.user))};
      }
      throw x;
    }),
    /* Double authentification par application (Google Authenticator, Microsoft Authenticator…) : il faut activer
       Identity Platform et l’authentification multifacteur TOTP dans la console Firebase ; sinon start() échoue
       (auth/operation-not-allowed) et la page le dit. */
    mfa:{
      list:()=>{const u=auth.currentUser;return u?A.multiFactor(u).enrolledFactors.map(f=>({uid:f.uid,nom:f.displayName||'Application',le:f.enrollmentTime||''})):[];},
      start:async()=>{const u=auth.currentUser;if(!u)throw {code:'auth/no-current-user'};
        const s=await A.TotpMultiFactorGenerator.generateSecret(await A.multiFactor(u).getSession());
        return {cle:s.secretKey,url:s.generateQrCodeUrl(u.email||'compte','PompierNote'),fin:(code,nom)=>A.multiFactor(auth.currentUser).enroll(A.TotpMultiFactorGenerator.assertionForEnrollment(s,String(code).replace(/\s/g,'')),nom||'Application')};},
      remove:uid=>A.multiFactor(auth.currentUser).unenroll(uid)
    },
    signUp:async(e,p,n)=>{const c=await A.createUserWithEmailAndPassword(auth,e,p);if(n){try{await A.updateProfile(c.user,{displayName:n});}catch(x){}}return {uid:c.user.uid,email:c.user.email||e,displayName:n||''};},
    signOut:()=>A.signOut(auth),
    /* appareil partagé : à la déconnexion, les données gardées pour le hors-ligne sont effacées
       (les écritures en attente ont quelques secondes pour partir ; un autre onglet ouvert peut empêcher l’effacement) */
    clearLocal:async()=>{
      try{await Promise.race([F.waitForPendingWrites(fs),new Promise(r=>setTimeout(r,4000))]);}catch(e){}
      await F.terminate(fs);
      await F.clearIndexedDbPersistence(fs);
    },
    /* changer son mot de passe : Firebase exige une connexion récente, on la refait avec le mot de passe actuel */
    changePassword:async(actuel,nouveau)=>{
      const u=auth.currentUser;if(!u||!u.email)throw {code:'auth/no-current-user'};
      await A.reauthenticateWithCredential(u,A.EmailAuthProvider.credential(u.email,actuel));
      await A.updatePassword(u,nouveau);
    },
    reset:e=>A.sendPasswordResetEmail(auth,e),
    get:p=>F.getDoc(F.doc(fs,p)).then(s=>({exists:s.exists(),data:s.data()})),
    set:(p,d)=>F.setDoc(F.doc(fs,p),d),
    watch:(p,cb)=>F.onSnapshot(F.doc(fs,p),s=>cb({exists:s.exists(),data:s.data()}),()=>{}),
    list:p=>F.getDocs(F.collection(fs,p)).then(q=>q.docs.map(d=>({id:d.id,data:d.data()})))
  });
}
}
