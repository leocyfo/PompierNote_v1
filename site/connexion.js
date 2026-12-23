/* PompierNote : écran de connexion et demandes de compte du site.
   La page de l’horaire a été écrite pour claude.ai : elle demande sa base de données et
   l’identité de la personne avec window.claude.use("db" | "user"). Ici, ces deux réponses
   arrivent seulement quand la personne est connectée ET que son compte est approuvé.
   Le service de connexion (Firebase, ou une simulation dans les tests) s’annonce avec
   window.__setBackend(service). */
(function(){
  let resolveReady;
  const ready=new Promise(r=>{resolveReady=r;});
  window.claude={use:async n=>{const c=await ready;return n==='db'?c.db:n==='user'?c.user:null;}};

  let B=null, unwatch=null;
  /* priv : la page Confidentialité est affichée par-dessus l’écran (lien discret, ou adresse #confidentialite) */
  /* pub : config/public (lu avant la connexion : coordonnées, responsable, admission) ; pubLu : undefined tant qu’on le lit.
     adm : le dossier d’admission de la personne connectée (admissions/<uid>) */
  const st={view:'loading',err:'',info:'',busy:false,user:null,demande:null,vals:{},priv:location.hash==='#confidentialite',pub:null,pubLu:undefined,adm:null};
  window.__AUTH={
    signOut:async()=>{
      /* appareil partagé : les données gardées sur l’appareil (hors ligne) partent avec la personne, avant le rechargement */
      try{if(B&&B.clearLocal)await B.clearLocal();}catch(e){}
      try{if(B)await B.signOut();}catch(e){}
      if(!window.__NO_RELOAD)location.reload();
    },
    email:()=>st.user?st.user.email:'',
    /* Mon profil : changer son mot de passe (le service le vérifie : mot de passe actuel, 6 caractères ou plus) */
    canChangePassword:()=>!!(B&&B.changePassword&&st.user),
    changePassword:(actuel,nouveau)=>B&&B.changePassword?B.changePassword(actuel,nouveau):Promise.reject({code:'unsupported'}),
    /* double authentification (site avec Firebase seulement ; la démo ne l’a pas) */
    mfa:()=>B&&B.mfa&&st.user?B.mfa:null
  };

  /* ---------- Apparence (mêmes couleurs que l’horaire) ---------- */
  const css=`
#gate{position:fixed;inset:0;z-index:200;overflow-y:auto;background:#F3F5F8;font-family:Barlow,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#0E1A2B;display:flex;align-items:center;justify-content:center;padding:24px 16px}
#gate[hidden]{display:none!important}
#gate *{box-sizing:border-box}
.g-card{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);width:min(100%,920px);background:#FFFFFF;border:1px solid #E3E8EF;border-radius:16px;overflow:hidden;box-shadow:0 16px 48px rgba(14,26,43,.12)}
.g-side{background:#0E1A2B;color:#E9EEF5;padding:34px 30px;display:flex;flex-direction:column;gap:22px}
.g-brand{display:flex;align-items:center;gap:12px;font-weight:800;font-size:1.25rem;letter-spacing:-.015em;line-height:1.2}
.g-brand i{font-style:normal;color:#F3A19D}
.g-brand small{display:block;margin-top:2px;font-size:.78125rem;letter-spacing:0;color:#9AA7B9;font-weight:500}
.g-logo{width:48px;height:48px;flex:none}
.g-logo img{width:100%;height:100%;display:block}
.g-side .g-ecole b{color:#E9EEF5;font-weight:600}
.g-side p{margin:0;color:#C7CED8;font-size:.90625rem;line-height:1.55}
.g-side ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px;font-size:.875rem;color:#C7CED8}
.g-side li{display:flex;gap:10px;align-items:flex-start}
.g-side li::before{content:"";width:7px;height:7px;border-radius:50%;background:#E5484D;margin-top:6px;flex:none}
.g-main{padding:32px 34px;display:flex;flex-direction:column;gap:16px;min-width:0}
.g-main h1{margin:0;font-size:1.5rem;line-height:1.2}
.g-main .g-sub{margin:-8px 0 0;color:#5B6878;font-size:.90625rem;line-height:1.5}
.g-tabs{display:flex;gap:3px;padding:3px;background:#E9EEF4;border-radius:9px}
.g-tabs button{flex:1;border:0;background:none;padding:9px 10px;border-radius:7px;font-family:inherit;font-size:.84375rem;font-weight:600;color:#5B6878;cursor:pointer}
.g-tabs button[aria-pressed="true"]{background:#FFFFFF;color:#142132;box-shadow:0 1px 3px rgba(20,33,50,.14)}
.g-form{display:flex;flex-direction:column;gap:12px}
.g-field{display:flex;flex-direction:column;gap:5px;font-size:.8125rem;font-weight:700;color:#2C3B4F}
.g-field input,.g-field select,.g-field textarea{width:100%;min-height:42px;border:1px solid #CBD5E1;border-radius:8px;background:#FFFFFF;padding:9px 11px;font-family:inherit;font-size:.9375rem;color:#0E1A2B}
.g-field textarea{min-height:64px;resize:vertical}
.g-field input:focus,.g-field select:focus,.g-field textarea:focus{outline:2px solid #2C6BC9;outline-offset:1px;border-color:#2C6BC9}
.g-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.g-btn{min-height:44px;border:1px solid #C62F2A;border-radius:8px;background:#C62F2A;color:#FFFFFF;font-family:inherit;font-size:.9375rem;font-weight:600;cursor:pointer;padding:0 16px}
.g-btn:hover{background:#AD2722}
.g-btn:disabled{opacity:.55;cursor:wait}
.g-btn.alt{background:#FFFFFF;color:#142132;border-color:#CBD5E1}
.g-btn.alt:hover{background:#F4F6F9}
html #gate .g-btn.alt{color:#142132}
.g-link{border:0;background:none;padding:0;color:#245C9A;font-family:inherit;font-size:.84375rem;font-weight:600;cursor:pointer;text-align:left}
.g-link:hover{text-decoration:underline}
.g-err{margin:0;padding:10px 12px;border-radius:8px;background:#FDECEE;color:#B42318;font-size:.875rem;font-weight:700}
.g-info{margin:0;padding:10px 12px;border-radius:8px;background:#EAF3FF;color:#1F4E8C;font-size:.875rem}
.g-note{margin:0;color:#5B6878;font-size:.8125rem;line-height:1.5}
.g-state{display:flex;flex-direction:column;align-items:flex-start;gap:12px}
.g-badge{display:inline-flex;align-items:center;gap:8px;padding:5px 11px;border-radius:999px;background:#FFF4DE;color:#8A5300;font-size:.8125rem;font-weight:700}
.g-badge.bad{background:#FDECEE;color:#B42318}
.g-badge::before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor}
.g-actions{display:flex;flex-wrap:wrap;gap:10px}
.g-spin{color:#5B6878;font-size:.9375rem}
.g-demo{display:flex;flex-direction:column;gap:9px;padding:12px 14px;border:1px dashed #B9C6D6;border-radius:10px;background:#F8FAFC;font-size:.84375rem;color:#2C3B4F}
.g-demo p{margin:0;color:#5B6878;font-size:.78125rem;line-height:1.5}
.g-demo-btns{display:flex;flex-wrap:wrap;gap:6px}
.g-demo-btns button{border:1px solid #CBD5E1;background:#FFFFFF;border-radius:999px;padding:7px 12px;font-family:inherit;font-size:.8125rem;font-weight:600;color:#0E1A2B;cursor:pointer}
.g-demo-btns button:hover{border-color:#2C4F78;background:#EEF4FB}
.g-demo code{font:700 .78125rem Consolas,monospace;background:#E9EEF4;padding:1px 5px;border-radius:4px}
.vh-g{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.g-side .g-plink{color:#E9EEF5;text-decoration:underline;text-underline-offset:2px}
.g-side .g-plink:hover{color:#FFFFFF}
.g-card.g-doc{display:block;width:min(100%,820px);align-self:flex-start}
.g-doc-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:16px 28px;background:#0E1A2B;color:#E9EEF5}
.g-doc-main{padding:26px 34px 34px}
.g-doc-main h1{margin:0 0 4px;font-size:1.5rem;line-height:1.2}
.g-doc-main .g-sub{margin:0 0 18px;color:#5B6878;font-size:.90625rem;line-height:1.5}
.g-doc-foot{margin-top:24px}
.g-side .g-ecole{margin-top:auto;display:flex;flex-direction:column;gap:8px}
.g-side .g-ecole p{margin:0;font-size:.78125rem;line-height:1.5;color:#9AA7B9}
.g-side ul.g-lieux{display:flex;flex-direction:column;gap:6px;font-size:.78125rem;line-height:1.45;color:#C7CED8}
.g-side ul.g-lieux li{display:block}
.g-side ul.g-lieux li::before{display:none}
.g-side ul.g-lieux b{display:block;color:#E9EEF5;font-weight:600}
.g-adm{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:12px 14px;border:1px solid #E3E8EF;border-radius:10px;background:#F8FAFC;font-size:.875rem;color:#2C3B4F}
.g-adm p{margin:0;color:#5B6878;font-size:.84375rem;line-height:1.5;white-space:pre-line}
.g-adm b{color:#0E1A2B}
.g-frais{margin:0;padding:10px 14px;border-radius:8px;background:#F8FAFC;border:1px solid #E3E8EF;font-size:.84375rem;color:#2C3B4F}
.g-frais summary{cursor:pointer;font-weight:700}
.g-frais p{margin:8px 0 0;white-space:pre-line;line-height:1.5}
.g-check{display:flex;gap:9px;align-items:flex-start;font-size:.875rem;color:#2C3B4F;font-weight:600}
.g-check input{width:20px;height:20px;margin:1px 0 0;flex:none;accent-color:#C62F2A}
.g-docs{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px}
.g-docs li{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:1px solid #E3E8EF;border-radius:8px}
.g-docs .g-field{font-weight:600;font-size:.78125rem}
.g-recu{display:inline-flex;align-self:flex-start;padding:2px 9px;border-radius:999px;background:#E6F4EA;color:#1B6B36;font-size:.75rem;font-weight:700}
.g-manque{margin:0;padding:10px 12px;border-radius:8px;background:#FFF4DE;color:#7A4A00;font-size:.84375rem}
.g-manque ul{margin:6px 0 0;padding-left:1.1rem}
.g-ok{margin:0;padding:10px 12px;border-radius:8px;background:#E6F4EA;color:#1B6B36;font-size:.84375rem;font-weight:700}
.g-badge.ok{background:#E6F4EA;color:#1B6B36}
.g-badge.info{background:#EAF3FF;color:#1F4E8C}
.g-main h2{margin:6px 0 0;font-size:1.0625rem}
.g-dl{display:grid;grid-template-columns:minmax(8rem,auto) 1fr;gap:4px 14px;margin:0;font-size:.875rem}
.g-dl dt{color:#5B6878;font-weight:600}.g-dl dd{margin:0;overflow-wrap:anywhere}
@media (max-width:760px){.g-dl{grid-template-columns:1fr}.g-dl dd{margin-bottom:6px}}
@media (max-width:760px){.g-card{grid-template-columns:1fr}.g-side{padding:24px 22px;gap:14px}.g-side ul{display:none}.g-main{padding:24px 22px}.g-row{grid-template-columns:1fr}.g-doc-top{padding:14px 20px}.g-doc-main{padding:20px 20px 26px}}`;
  const style=document.createElement('style');style.textContent=css;document.head.appendChild(style);
  const T0=document.title; // titre de l’onglet de départ ; l’écran affiché le précède (« Connexion · … »)
  window.__AUTH.titre=T0;
  const root=document.createElement('div');root.id='gate';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','g-title');
  document.body.appendChild(root);

  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const logo='<span class="g-logo" aria-hidden="true"><img src="site/embleme-blanc.svg" alt="" width="48" height="48"></span>';
  /* L’école avant la connexion : config/public (copié de config/ecole par l’administration, 22-admissions.js), lisible par
     tous ; ECOLE0 en attendant, ou si le document n’existe pas encore */
  const ECOLE0={nom:'Académie des pompiers',
    lieux:[{role:'Bureaux administratifs (siège social)',adresse:'9401, Côte des Saints, Mirabel (Québec) J7N 2X4'},{role:'Caserne-école (formation pratique)',adresse:'9577, rue Saint-Vincent, Mirabel (Québec) J7N 2V6'}],
    telephone:'450 258-4460',courriel:'info@academiedespompiers.ca',site:'https://academiedespompiers.ca',confidentialite:{},admission:{ouverte:false}};
  const P=()=>{const p=Object.assign({},ECOLE0,st.pub||{});if(!Array.isArray(p.lieux))p.lieux=[];p.admission=p.admission||{};return p;};
  const telHref=t=>{const d=String(t||'').replace(/\D/g,'');return 'tel:'+(d.length===10?'+1'+d:d);};
  const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  const dl=x=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(x||''));return m?((+m[3]===1?'1er':+m[3])+' '+MOIS[+m[2]-1]+' '+m[1]):'';};
  const brand=()=>`<div class="g-brand">${logo}<span>Pompier<i data-lang-non>Note</i><small>${esc(P().nom)}</small></span></div>`;
  /* le taux de placement des diplômés, si l’administration le publie (22-emploi.js) */
  /* FR | EN (le choix se garde ; 02-langue.js traduit la page) */
  const langSw=()=>{let en=false;try{en=localStorage.getItem('pn-langue')==='en';}catch(e){}return `<div class="lang-sw g-lang" role="group" aria-label="Langue / Language" data-lang-non><button type="button" id="g-lang-fr" data-lang="fr" aria-pressed="${!en}" lang="fr">FR</button><button type="button" id="g-lang-en" data-lang="en" aria-pressed="${en}" lang="en">EN</button></div>`;};
  const side=()=>{const p=P(), plc=p.placement;return `<aside class="g-side">${langSw()}${brand()}
    <p>L’horaire des classes, les présences, les examens et les corvées, au même endroit.</p>
    <ul><li>Chaque élève voit son horaire, ses examens et ses résultats.</li><li>Chaque enseignant voit ses cours, indique ses disponibilités et prend les présences.</li><li>L’administration gère les classes, les modules, le personnel et les comptes.</li></ul>
    <div class="g-ecole" id="g-ecole"><p><b>${esc(p.nom)}</b> · on forme les meilleurs pompiers depuis 1979</p>
      ${p.lieux.length?`<ul class="g-lieux">${p.lieux.map(l=>`<li>${l.role?`<b>${esc(l.role)}</b>`:''}${esc(l.adresse)}</li>`).join('')}</ul>`:''}
      <p>${p.telephone?`<a class="g-plink u-nowrap" href="${esc(telHref(p.telephone))}">${esc(p.telephone)}</a>`:''}${p.telephone&&p.courriel?' · ':''}${p.courriel?`<a class="g-plink" href="mailto:${esc(p.courriel)}">${esc(p.courriel)}</a>`:''}<br><a class="g-plink" href="#confidentialite" id="g-priv-link">Confidentialité</a></p>${plc&&plc.taux!=null?`<p id="g-place"><b>${esc(plc.taux)} %</b> de nos diplômés avaient un emploi ${esc(plc.mois)} mois après leur formation (${esc(plc.n)} diplômés${plc.cohortes?', '+esc(plc.cohortes):''}).</p>`:''}</div></aside>`;};
  const v=k=>esc(st.vals[k]||'');
  const field=(id,label,type,extra)=>`<label class="g-field" for="g-${id}"><span>${label}</span><input id="g-${id}" name="${id}" type="${type}" value="${type==='password'?'':v(id)}" ${extra||''}></label>`;
  const cbox=(id,label,extra)=>`<label class="g-check" for="g-${id}"><input type="checkbox" id="g-${id}" name="${id}"${st.vals[id]===true?' checked':''} ${extra||''}><span>${label}</span></label>`;
  const area=(id,label,extra)=>`<label class="g-field" for="g-${id}"><span>${label}</span><textarea id="g-${id}" name="${id}" ${extra||''}>${v(id)}</textarea></label>`;
  const msg=()=>(st.err?`<p class="g-err" role="alert">${esc(st.err)}</p>`:'')+(st.info?`<p class="g-info" role="status">${esc(st.info)}</p>`:'');
  const dis=()=>st.busy?' disabled':'';
  const requestFields=withLogin=>`
    ${field('nom','Nom complet','text','autocomplete="name" maxlength="80" required')}
    ${withLogin?field('courriel','Courriel','email','autocomplete="email" maxlength="120" required')+field('mdp','Mot de passe (6 caractères ou plus)','password','autocomplete="new-password" minlength="6" required'):''}
    <label class="g-field" for="g-message"><span>Message à l’administration (facultatif)</span><textarea id="g-message" name="message" maxlength="400" placeholder="Ex. : je commence à l’Académie cette semaine.">${v('message')}</textarea></label>
    <p class="g-note">L’administration choisit votre rôle et votre classe en approuvant la demande.</p>`;

  const demo=()=>!!(B&&B.demo);
  const demoBox=()=>demo()?`<div class="g-demo" id="g-demo"><div><b>Démo</b> : connectez-vous en un clic avec un de ces comptes (mot de passe <code>demo123</code>).</div>
    <div class="g-demo-btns">${B.demo.accounts.map((a,i)=>`<button type="button" id="g-demo-${i}" data-g="demo" data-i="${i}">${esc(a.label)}</button>`).join('')}</div>
    <p>Les comptes et les données de la démo restent dans ce navigateur. N’entrez pas un vrai mot de passe. <button class="g-link u-fs78125" type="button" data-g="reset">Réinitialiser la démo</button></p></div>`:'';
  function view(){
    const s=st.view;
    if(s==='loading') return `<div class="g-main"><p class="g-spin" role="status">Chargement…</p></div>`;
    if(s==='offline') return `<div class="g-main g-state"><span class="g-badge bad">Service injoignable</span><h1 id="g-title">Connexion impossible pour le moment</h1><p class="g-sub u-m0">Le service de connexion ne répond pas. Vérifiez votre connexion internet, puis rechargez la page.</p><div class="g-actions"><button class="g-btn" type="button" id="g-reload" data-g="reload">Recharger la page</button></div></div>`;
    if(s==='noconfig') return `<div class="g-main"><h1 id="g-title">Site en préparation</h1><p class="g-sub">Le site n’est pas encore relié à sa base de données. La connexion sera disponible très bientôt.</p><p class="g-note"><a href="demo.html">Essayer la démo</a> en attendant.</p></div>`;
    if(s==='mfa') return `<div class="g-main"><h1 id="g-title">Code de vérification</h1><p class="g-sub">Votre compte est protégé par la double authentification. Entrez le code à 6 chiffres affiché par votre application (Google Authenticator, Microsoft Authenticator…).</p>${msg()}
        <form class="g-form" id="g-form-mfa" novalidate>${field('code','Code à 6 chiffres','text','inputmode="numeric" autocomplete="one-time-code" maxlength="7" pattern="[0-9 ]*" required')}
        <button class="g-btn" type="submit" id="g-mfa"${dis()}>Vérifier</button></form>
        <button class="g-link" type="button" data-g="tab" data-v="login">Revenir à la connexion</button></div>`;
    if(s==='login'||s==='request'){
      const tabs=`<div class="g-tabs" role="group" aria-label="Choix"><button type="button" id="g-tab-login" data-g="tab" data-v="login" aria-pressed="${s==='login'}">Se connecter</button><button type="button" id="g-tab-request" data-g="tab" data-v="request" aria-pressed="${s==='request'}">Demander un compte</button></div>`;
      if(s==='login') return `<div class="g-main"><h1 id="g-title">Connexion</h1><p class="g-sub">Entrez le courriel et le mot de passe de votre compte.</p>${tabs}${msg()}
        <form class="g-form" id="g-form-login" novalidate>${field('courriel','Courriel','email','autocomplete="email" required')}${field('mdp','Mot de passe','password','autocomplete="current-password" required')}
        <button class="g-btn" type="submit" id="g-login"${dis()}>Se connecter</button></form>
        <button class="g-link" type="button" id="g-forgot" data-g="forgot">Mot de passe oublié ?</button>${admBox()}${demoBox()}</div>`;
      return `<div class="g-main"><h1 id="g-title">Demander un compte</h1><p class="g-sub">L’administration de l’Académie approuve chaque demande. Vous pourrez ensuite vous connecter.</p>${tabs}${msg()}
        ${demo()?'<p class="g-info">Démo : la demande reste dans ce navigateur. N’entrez pas un vrai mot de passe.</p>':''}<form class="g-form" id="g-form-request" novalidate>${requestFields(true)}<button class="g-btn" type="submit" id="g-send"${dis()}>Envoyer la demande</button></form></div>`;
    }
    /* déjà connecté (une première tentative refusée, par exemple) : on reprend avec ce compte-là */
    if(s==='setup') return `<div class="g-main"><h1 id="g-title">Première installation</h1><p class="g-sub">Aucun administrateur n’est encore inscrit. Créez le compte de l’administration : vous pourrez ensuite approuver les demandes de compte.</p>${msg()}
      <form class="g-form" id="g-form-setup" novalidate>${field('nom','Nom complet','text','autocomplete="name" maxlength="80" required')}${st.user?`<p class="g-note">Vous êtes connecté avec <b>${esc(st.user.email)}</b>.</p>`:field('courriel','Courriel','email','autocomplete="email" required')+field('mdp','Mot de passe (6 caractères ou plus)','password','autocomplete="new-password" minlength="6" required')}
      <button class="g-btn" type="submit" id="g-setup"${dis()}>Créer le compte administrateur</button></form>${st.user?'<button class="g-link" type="button" id="g-setup-out" data-g="out">Se déconnecter pour utiliser un autre courriel</button>':''}</div>`;
    if(s==='pending') return `<div class="g-main g-state"><span class="g-badge">En attente d’approbation</span><h1 id="g-title">Votre demande est envoyée</h1>
      <p class="g-sub u-m0">L’administration doit approuver votre compte. Vous arriverez directement sur votre horaire dès qu’elle l’aura fait${st.user?`, en vous connectant avec ${esc(st.user.email)}`:''}.</p>
      ${demo()?'<p class="g-info">Démo : pour approuver la demande, déconnectez-vous, connectez-vous avec le compte <b>Administration</b>, puis ouvrez le menu <b>Comptes</b>. Revenez ensuite avec votre nouveau compte.</p>':''}
      <div class="g-actions"><button class="g-btn alt" type="button" id="g-out" data-g="out">Se déconnecter</button></div></div>`;
    if(s==='refused') return `<div class="g-main g-state"><span class="g-badge bad">Demande refusée</span><h1 id="g-title">Votre demande n’a pas été acceptée</h1>
      <p class="g-sub u-m0">Communiquez avec l’administration de l’Académie, ou envoyez une nouvelle demande avec un message qui précise qui vous êtes.</p>
      <div class="g-actions"><button class="g-btn" type="button" id="g-again" data-g="again">Envoyer une nouvelle demande</button><button class="g-btn alt" type="button" data-g="out">Se déconnecter</button></div></div>`;
    if(s==='request-signed') return `<div class="g-main"><h1 id="g-title">Demander un compte</h1><p class="g-sub">Vous êtes connecté avec ${esc(st.user?st.user.email:'')}, mais aucun compte ne vous est encore attribué.</p>${msg()}
      <form class="g-form" id="g-form-request2" novalidate>${requestFields(false)}<button class="g-btn" type="submit" id="g-send2"${dis()}>Envoyer la demande</button></form>
      ${P().admission.ouverte?`<button class="g-link" type="button" id="g-adm-start" data-g="adm-start"${dis()}>Je veux plutôt faire une demande d’admission</button>`:''}
      <button class="g-link" type="button" data-g="out">Se déconnecter</button></div>`;
    if(s==='adm-new') return admNewView();
    if(s==='adm') return admView();
    return '';
  }
  /* ---------- Admission en ligne ----------
     Le candidat crée son compte (comme une demande de compte), puis remplit admissions/<uid> : brouillon, soumission,
     suivi. Il ne modifie que ses propres champs, et seulement tant que le statut est brouillon, soumise ou incomplete ;
     le statut (sauf la soumission), la note, le rang et les documents reçus sont écrits par l’école (menu Admissions). */
  const ADM_ED=['brouillon','soumise','incomplete'];
  const ADM_ST={brouillon:['','Brouillon'],soumise:['info','Demande soumise'],incomplete:['bad','Dossier incomplet'],test:['info','Convoqué aux tests d’admission'],attente:['','Liste d’attente'],offre:['info','Offre de place'],acceptee:['ok','Demande acceptée'],refusee:['bad','Demande refusée'],desiste:['','Désistement']};
  const ADM_DOCS0=[['naiss','Certificat de naissance (grand format)'],['dip','Diplôme d’études secondaires, ou dernier bulletin, relevé de notes ou attestation de fréquentation'],['cv','Curriculum vitæ'],['permis','Permis de conduire valide (apprenti ou probatoire accepté)'],['sante','Déclaration de bonne santé signée'],['opto','Rapport d’optométriste de moins d’un an'],['embarc','Carte de conducteur d’embarcation de plaisance (à la rentrée)',0,1],
    ['caq','Certificat d’acceptation du Québec (CAQ)',1],['etudes','Permis d’études',1],['compar','Évaluation comparative des études effectuées hors du Québec',1],['trad','Documents traduits en français',1]].map(([k,nom,etr,rentree])=>({k,nom,etr:!!etr,rentree:!!rentree}));
  const admDocs=()=>{const L=P().admission.documents;const D=Array.isArray(L)&&L.length?L.filter(d=>d&&d.k&&d.nom):ADM_DOCS0;return D.filter(d=>!d.etr||st.vals['a-etranger']===true);};
  const ADM_CH=[['a-prenom','votre prénom'],['a-nom','votre nom'],['a-naissance','votre date de naissance'],['a-telephone','votre téléphone'],['a-adresse','votre adresse'],['a-scolarite','votre scolarité'],['a-permis','votre permis de conduire']];
  const admManque=()=>ADM_CH.filter(([k])=>!String(st.vals[k]||'').trim()).map(x=>x[1]).concat(admDocs().filter(d=>!d.rentree&&st.vals['doc-'+d.k]!==true).map(d=>d.nom));
  function admFill(){
    const a=st.adm||{}, o=st.vals;
    for(const k of ['prenom','nom','naissance','telephone','adresse','scolarite','permis','message']) o['a-'+k]=a[k]||'';
    o['a-etranger']=!!a.etranger;
    const D=a.documents||{};
    for(const d of ADM_DOCS0.concat(P().admission.documents||[])) if(d&&d.k){o['doc-'+d.k]=!!(D[d.k]&&D[d.k].fourni);o['docn-'+d.k]=(D[d.k]&&D[d.k].note)||'';}
  }
  function admPatch(){
    const o=st.vals, t=k=>String(o[k]||'').trim(), docs={};
    for(const d of admDocs()) docs[d.k]={fourni:o['doc-'+d.k]===true,note:t('docn-'+d.k).slice(0,200)};
    return {prenom:t('a-prenom'),nom:t('a-nom'),naissance:t('a-naissance'),telephone:t('a-telephone'),adresse:t('a-adresse'),scolarite:t('a-scolarite').slice(0,800),
      permis:['oui','apprenti','non'].includes(o['a-permis'])?o['a-permis']:'',etranger:o['a-etranger']===true,documents:docs,message:t('a-message').slice(0,800),maj:new Date().toISOString()};
  }
  const fraisBox=()=>{const f=String(P().admission.frais||'').trim();return f?`<details class="g-frais"><summary>Les frais</summary><p>${esc(f)}</p></details>`:'';};
  function admBox(){
    const a=P().admission;if(!a.ouverte&&!a.texte&&!a.du&&!a.au) return '';
    const per=a.du||a.au?`Période : ${a.du?'du '+esc(dl(a.du)):''}${a.au?' au '+esc(dl(a.au)):''}.`:'';
    return `<div class="g-adm" id="g-adm"><b>Admission${a.ouverte?'':' · demandes fermées'}</b>${a.texte?`<p>${esc(a.texte)}</p>`:''}${per?`<p>${per}</p>`:''}
      ${a.ouverte?'<button class="g-btn alt" type="button" id="g-adm-new" data-g="adm-new">Faire une demande d’admission</button>':'<p>Les demandes d’admission ne sont pas ouvertes pour le moment.</p>'}</div>`;
  }
  function admNewView(){
    const a=P().admission;
    if(!a.ouverte) return `<div class="g-main"><h1 id="g-title">Demande d’admission</h1><p class="g-sub">Les demandes d’admission ne sont pas ouvertes pour le moment.</p>${admBox()}<button class="g-link" type="button" data-g="tab" data-v="login">Retour à la connexion</button></div>`;
    return `<div class="g-main"><h1 id="g-title">Demande d’admission</h1><p class="g-sub">Créez d’abord votre compte. Vous remplirez ensuite votre dossier à votre rythme : il reste en brouillon jusqu’à ce que vous le soumettiez, et vous suivez ici la réponse de l’école.</p>${msg()}
      ${a.texte?`<p class="g-note">${esc(a.texte)}</p>`:''}${fraisBox()}
      ${demo()?'<p class="g-info">Démo : la demande reste dans ce navigateur. N’entrez pas un vrai mot de passe.</p>':''}
      <form class="g-form" id="g-form-adm" novalidate><div class="g-row">${field('a-prenom','Prénom','text','autocomplete="given-name" maxlength="60" required')}${field('a-nom','Nom','text','autocomplete="family-name" maxlength="60" required')}</div>
      ${field('courriel','Courriel','email','autocomplete="email" maxlength="120" required')}${field('mdp','Mot de passe (6 caractères ou plus)','password','autocomplete="new-password" minlength="6" required')}
      <button class="g-btn" type="submit" id="g-adm-create"${dis()}>Créer mon compte et commencer</button></form>
      <button class="g-link" type="button" data-g="tab" data-v="login">J’ai déjà un compte : me connecter</button></div>`;
  }
  function admView(){
    const a=st.adm||{}, s=a.statut||'brouillon', ed=ADM_ED.includes(s), b=ADM_ST[s]||ADM_ST.brouillon, D=admDocs(), rec=a.recus||{};
    const suivi=[a.messageEcole?`<p class="g-info" id="g-adm-msg"><b>Message de l’école</b> : ${esc(a.messageEcole)}</p>`:'',
      a.dateTest?`<p class="g-note"><b>Tests d’admission</b> : le ${esc(dl(a.dateTest))}.</p>`:'',
      s==='attente'&&a.rang?`<p class="g-info" id="g-adm-rang"><b>Vous êtes ${+a.rang===1?'1er':esc(a.rang)+'e'} sur la liste d’attente.</b> Si une place se libère, l’école vous l’offrira ici et vous aurez quelques jours pour répondre.</p>`:'',
      s==='offre'?admOffre(a):'',
      s==='acceptee'?'<p class="g-ok">Votre demande est acceptée. Vous entrerez dans votre espace élève dès que l’école aura créé votre fiche.</p>':'',
      s==='soumise'?'<p class="g-note">L’école étudie votre dossier. La sélection se fait sur une note globale des tests d’admission, pas selon l’ordre d’arrivée.</p>':''].join('');
    const head=`<span class="g-badge ${b[0]}" id="g-adm-statut">${b[1]}</span><h1 id="g-title">Ma demande d’admission</h1><p class="g-sub">Connecté avec ${esc(st.user?st.user.email:a.courriel||'')}.</p>${suivi}`;
    const out=`<div class="g-actions"><button class="g-btn alt" type="button" data-g="out" id="g-adm-out">Se déconnecter</button></div>`;
    const hint=demo()?'<p class="g-info">Démo : pour traiter la demande, déconnectez-vous, connectez-vous avec le compte <b>Administration</b>, puis ouvrez le menu <b>Admissions</b>.</p>':'';
    if(!ed){
      const dd=(k,l)=>a[k]?`<dt>${l}</dt><dd>${esc(a[k])}</dd>`:'';
      return `<div class="g-main">${head}${msg()}<h2>Mon dossier</h2><dl class="g-dl">${dd('prenom','Prénom')}${dd('nom','Nom')}${dd('telephone','Téléphone')}${dd('adresse','Adresse')}</dl>
        <ul class="g-docs">${D.map(d=>`<li><span>${esc(d.nom)}</span>${rec[d.k]?'<span class="g-recu">Reçu par l’école</span>':''}</li>`).join('')}</ul>${hint}${out}</div>`;
    }
    const m=admManque();
    const docs=`<ul class="g-docs" id="g-adm-docs">${D.map(d=>`<li>${cbox('doc-'+d.k,esc(d.nom)+(d.rentree?' <small>(pas exigé pour soumettre)</small>':''),dis())}${rec[d.k]?'<span class="g-recu">Reçu par l’école</span>':''}${field('docn-'+d.k,'Remarque (facultatif)','text','maxlength="200" autocomplete="off"')}</li>`).join('')}</ul>`;
    const permis=`<label class="g-field" for="g-a-permis"><span>Permis de conduire</span><select id="g-a-permis" name="a-permis">${[['','Choisir'],['oui','Oui, permis valide'],['apprenti','Permis d’apprenti ou probatoire'],['non','Non']].map(([k,l])=>`<option value="${k}"${st.vals['a-permis']===k?' selected':''}>${l}</option>`).join('')}</select></label>`;
    return `<div class="g-main">${head}${msg()}${fraisBox()}
      <form class="g-form" id="g-form-dossier" novalidate>
        <h2>Mes renseignements</h2>
        <div class="g-row">${field('a-prenom','Prénom','text','autocomplete="given-name" maxlength="60"')}${field('a-nom','Nom','text','autocomplete="family-name" maxlength="60"')}</div>
        <div class="g-row">${field('a-naissance','Date de naissance','date','')}${field('a-telephone','Téléphone','tel','autocomplete="tel" maxlength="30"')}</div>
        ${field('a-adresse','Adresse','text','autocomplete="street-address" maxlength="160"')}
        ${area('a-scolarite','Scolarité (dernière année terminée, école, diplôme ou équivalence)','maxlength="800" rows="3"')}
        ${permis}${cbox('a-etranger','Je suis un étudiant étranger (documents supplémentaires)',dis())}
        <h2>Mes documents</h2><p class="g-note">Cochez chaque document que vous avez ; vous les remettrez à l’école, qui indiquera ici ceux qu’elle a reçus.</p>${docs}
        ${area('a-message','Message à l’école (facultatif)','maxlength="800" rows="3"')}
        ${m.length?`<div class="g-manque" id="g-manque" role="status"><b>Pour soumettre, il manque ${m.length>1?m.length+' éléments':'un élément'}</b><ul>${m.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:'<p class="g-ok" id="g-complet" role="status">Votre dossier est complet.</p>'}
        <div class="g-actions"><button class="g-btn alt" type="button" id="g-adm-save" data-g="adm-save"${dis()}>${s==='brouillon'?'Enregistrer le brouillon':'Enregistrer les changements'}</button>${s==='soumise'?'':`<button class="g-btn" type="submit" id="g-adm-submit"${dis()}>${s==='incomplete'?'Soumettre de nouveau':'Soumettre ma demande'}</button>`}</div>
      </form>${hint}${out}</div>`;
  }
  async function admSave(soumettre){
    const u=st.user;if(!u) return;
    keepVals();
    if(soumettre&&admManque().length){st.err='Votre dossier n’est pas complet : voyez ce qui manque, plus bas.';st.info='';render();const m=root.querySelector('#g-manque');if(m){m.tabIndex=-1;m.focus();}return;}
    await busy(async()=>{
      const p=admPatch();if(soumettre){p.statut='soumise';p.soumise=p.maj;}
      try{await B.db.doc('admissions/'+u.uid).update(p);}catch(x){throw /permission|invalid_argument/.test(String(x&&x.code||''))?{code:'admission/refusee'}:x;}
      st.adm=Object.assign({},st.adm,p);
      st.info=soumettre?'Votre demande est soumise. L’école vous répondra ici : revenez la consulter.':'Votre dossier est enregistré.';
    });
    const i=root.querySelector('[role=status].g-info');if(i){i.tabIndex=-1;i.focus();}
  }
  /* Offre de place (liste d’attente, 22-attente.js) : le candidat accepte ou refuse, une fois ; il n’écrit que sa réponse */
  function admOffre(a){
    const r=a.reponseOffre, lim=a.offreLimite?dl(a.offreLimite):'';
    if(r) return `<p class="${r==='acceptee'?'g-ok':'g-manque'}" id="g-adm-offre">${r==='acceptee'?'Vous avez accepté la place. L’école confirmera votre admission ici.':'Vous avez refusé la place. Merci de nous avoir répondu.'}</p>`;
    return `<div class="g-adm" id="g-adm-offre"><b>Une place vous est offerte</b><p>Répondez au plus tard le ${esc(lim)} : sans réponse à cette date, la place sera offerte au candidat suivant.</p>
      <div class="g-actions"><button class="g-btn" type="button" id="g-offre-oui" data-g="adm-offre" data-v="acceptee"${dis()}>J’accepte la place</button>${st.refus?`<button class="g-btn alt" type="button" id="g-offre-non" data-g="adm-offre" data-v="refusee"${dis()}>Oui, je refuse la place (définitif)</button>`:`<button class="g-btn alt" type="button" id="g-offre-non" data-g="adm-offre" data-v="demander"${dis()}>Je refuse la place</button>`}</div></div>`;
  }
  async function admOffreRep(v){
    if(v==='demander'){st.refus=true;render();const n=root.querySelector('#g-offre-non');if(n)n.focus();return;}
    const u=st.user;if(!u||!['acceptee','refusee'].includes(v)) return;st.refus=false;
    await busy(async()=>{
      const p={reponseOffre:v,reponseLe:new Date().toISOString()};
      try{await B.db.doc('admissions/'+u.uid).update(p);}catch(x){throw /permission|invalid_argument/.test(String(x&&x.code||''))?{code:'admission/refusee'}:x;}
      st.adm=Object.assign({},st.adm,p);
      st.info=v==='acceptee'?'Votre réponse est envoyée : vous acceptez la place.':'Votre réponse est envoyée : vous refusez la place.';
    });
  }
  async function admCreate(u,o){
    const now=new Date().toISOString();
    await B.set('profils/'+u.uid,{nom:[o['a-prenom'],o['a-nom']].filter(Boolean).join(' '),courriel:u.email||o.courriel||'',maj:now});
    try{await B.set('admissions/'+u.uid,{statut:'brouillon',prenom:o['a-prenom']||'',nom:o['a-nom']||'',courriel:u.email||o.courriel||'',telephone:'',naissance:'',adresse:'',scolarite:'',permis:'',etranger:false,documents:{},message:'',cree:now,maj:now});}
    catch(x){throw /permission|invalid_argument/.test(String(x&&x.code||''))?{code:'admission/refusee'}:x;}
  }
  /* Confidentialité, lisible avant la connexion : le texte vient de la page (window.__CONFIDENTIALITE, 22-confidentialite.js).
     Les réglages de l’école (dont le responsable) ne se lisent souvent qu’une fois connecté : sinon, ses coordonnées de base. */
  function privView(){
    const C=window.__CONFIDENTIALITE, p=P();
    const body=!C||st.pubLu===undefined?'<p class="g-spin" role="status">Chargement…</p>'
      :C.html({nom:p.nom,lieux:p.lieux,tel:p.telephone,courriel:p.courriel,web:p.site,confidentialite:p.confidentialite||{}},{avant:true,demo:demo(),mdp:true,lu:!!st.pubLu});
    return `<div class="g-doc-top">${brand()}<button class="g-btn alt" type="button" id="g-priv-back" data-g="priv-close">Retour</button></div>
      <div class="g-doc-main"><h1 id="g-title">Confidentialité</h1><p class="g-sub">Vos renseignements personnels dans PompierNote : ce que le site garde, pourquoi, qui y a accès et vos droits.</p>${body}
      <div class="g-doc-foot"><button class="g-btn alt" type="button" data-g="priv-close">Retour ${st.view==='setup'?'à l’installation':'à la connexion'}</button></div></div>`;
  }
  /* config/public : lisible par tous (firestore.rules) ; lu une fois, dès que le service de connexion est là */
  let pubAsked=false;
  async function pubLoad(){
    if(pubAsked||!B)return;pubAsked=true;
    let c=null;try{const s=await tget('config/public',6000);c=s.exists?s.data:null;}catch(e){c=null;}
    st.pub=c;st.pubLu=!!c;if(st.view!=='app')render();
  }
  const privLoad=()=>pubLoad();
  function privOpen(on){
    if(st.priv===on)return;
    st.priv=on;if(on)privLoad();
    if(!on&&location.hash==='#confidentialite'){try{history.replaceState(null,'',location.href.split('#')[0]);}catch(e){}}
    if(st.view==='app')return;
    render();window.scrollTo(0,0);root.scrollTop=0;
    const f=on?root.querySelector('#g-title'):root.querySelector('#g-priv-link');
    if(f){if(on)f.setAttribute('tabindex','-1');f.focus();}
  }
  window.addEventListener('hashchange',()=>{if(st.view!=='app')privOpen(location.hash==='#confidentialite');});
  // garde ce qui est tapé (sauf les mots de passe ; les cases à cocher en vrai ou faux)
  const keepVals=()=>root.querySelectorAll('input[name],select[name],textarea[name]').forEach(i=>{if(i.type==='checkbox')st.vals[i.name]=i.checked;else if(i.type!=='password')st.vals[i.name]=i.value;});
  function render(){
    keepVals(); // quand l’écran se redessine
    const focus=document.activeElement&&root.contains(document.activeElement)?document.activeElement.id:'';
    // les mots de passe restent dans les champs (jamais écrits dans la page) quand l’écran se redessine
    const pw={};root.querySelectorAll('input[type=password]').forEach(i=>{pw[i.id]=i.value;});
    /* (pendant le chargement, le titre de l’onglet ne change pas : le site lit le titre de départ en arrivant) */
    if(st.priv){root.innerHTML=`<div class="g-card g-doc">${privView()}</div>`;const t=root.querySelector('#g-title');if(st.view!=='loading')document.title=(t?t.textContent.trim()+' · ':'')+T0;return;}
    root.innerHTML=`<div class="g-card">${side()}${view()}</div>`;
    {const gt=root.querySelector('#g-title'), t=gt&&gt.textContent.trim();document.title=(t?t+' · ':'')+T0;}
    for(const [id,val] of Object.entries(pw)){const i=document.getElementById(id);if(i&&root.contains(i))i.value=val;}
    const f=focus&&document.getElementById(focus);
    if(f&&f.tagName!=='BUTTON') f.focus();
  }
  function go(view,keepMsg){if(view!==st.view)root.querySelectorAll('input[type=password]').forEach(i=>{i.value='';});st.view=view;if(!keepMsg){st.err='';st.info='';}render();const first=root.querySelector('input,select');if(first&&view!=='loading')first.focus();}

  /* ---------- Messages d’erreur du service de connexion ---------- */
  function authErr(e){
    const c=String(e&&e.code||'');
    if(/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return 'Courriel ou mot de passe incorrect.';
    if(/email-already-in-use/.test(c)) return 'Un compte existe déjà avec ce courriel. Connectez-vous, ou utilisez « Mot de passe oublié ».';
    if(/weak-password/.test(c)) return 'Le mot de passe doit contenir au moins 6 caractères.';
    if(/invalid-email|missing-email/.test(c)) return 'Ce courriel n’est pas valide.';
    if(/too-many-requests/.test(c)) return 'Trop d’essais. Réessayez dans quelques minutes.';
    if(c==='mfa/code') return 'Ce code n’est pas le bon ou il a expiré. Entrez le code affiché maintenant par votre application.';
    if(/network/.test(c)) return 'Pas de connexion internet. Vérifiez votre réseau et réessayez.';
    if(c.includes('demo/no-email')) return 'Dans la démo, aucun courriel n’est envoyé : utilisez un des comptes de démo.';
    if(c==='setup/courriel') return 'Ce courriel n’est pas celui prévu pour l’installation. Inscrivez-le dans firestore.rules (fonction courrielInstallation), publiez les règles dans la console Firebase, puis réessayez.';
    if(c==='demande/refusee') return 'Votre demande n’a pas pu être enregistrée : un compte vous est peut-être déjà attribué, ou votre demande a déjà été traitée. Rechargez la page ; si le problème continue, communiquez avec l’administration.';
    if(c==='admission/refusee') return 'Votre dossier n’a pas pu être enregistré : il est peut-être déjà traité par l’école. Rechargez la page ; si le problème continue, communiquez avec l’école.';
    if(c==='demo/mdp-change') return 'Le mot de passe de ce compte de démo a été changé : entrez-le dans le formulaire ci-dessus, ou réinitialisez la démo.';
    if(/permission|invalid_argument/.test(c)) return 'Action refusée par le site. Réessayez ou communiquez avec l’administration.';
    return 'Une erreur est survenue. Réessayez.';
  }
  const vals=()=>{const o={};root.querySelectorAll('input[name],select[name],textarea[name]').forEach(i=>{o[i.name]=i.type==='checkbox'?i.checked:i.value.trim();});return o;};
  async function busy(fn){if(st.busy)return;st.busy=true;st.err='';st.info='';render();try{await fn();}catch(e){st.err=authErr(e);}st.busy=false;if(st.view!=='app')render();}

  /* ---------- Actions ---------- */
  root.addEventListener('click',async e=>{
    const b=e.target.closest('[data-g]');if(!b)return;
    const a=b.dataset.g;
    if(a==='tab') go(b.dataset.v);
    else if(a==='out') window.__AUTH.signOut();
    else if(a==='reload') location.reload();
    else if(a==='reset'){if(window.__DEMO_RESET)window.__DEMO_RESET();}
    else if(a==='priv-close') privOpen(false);
    else if(a==='adm-new') go('adm-new');
    else if(a==='adm-save') await admSave(false);
    else if(a==='adm-offre') await admOffreRep(b.dataset.v);
    else if(a==='adm-start'){const u=st.user;if(!u)return;await busy(async()=>{suppress=true;try{await admCreate(u,{'a-prenom':'','a-nom':st.vals.nom||'',courriel:u.email});}finally{suppress=false;}await check(u);});}
    else if(a==='demo'){
      const acc=B&&B.demo&&B.demo.accounts[+b.dataset.i];if(!acc)return;
      await busy(async()=>{try{await B.signIn(acc.email,acc.pw);}catch(x){throw /invalid-credential/.test(String(x&&x.code||''))?{code:'demo/mdp-change'}:x;}});
    }
    else if(a==='again'){const dm=st.demande||{};st.vals.nom=st.vals.nom||dm.nom||'';st.vals.message=st.vals.message||dm.message||'';go('request-signed');}
    else if(a==='forgot'){
      const em=(root.querySelector('#g-courriel')||{}).value||'';
      if(!em.trim()){st.err='Entrez d’abord votre courriel, puis cliquez sur « Mot de passe oublié ».';st.info='';render();return;}
      await busy(async()=>{await B.reset(em.trim());st.info=`Un courriel pour choisir un nouveau mot de passe a été envoyé à ${em.trim()}.`;});
    }
  });
  root.addEventListener('change',e=>{const n=e.target&&e.target.name||'';if(st.view==='adm'&&(n==='a-etranger'||/^doc-/.test(n)||n==='a-permis'))render();});
  root.addEventListener('submit',async e=>{
    e.preventDefault();const id=e.target.id, o=vals();
    if(id==='g-form-dossier'){await admSave(true);return;}
    if(id==='g-form-adm'){
      if(!o['a-prenom']||!o['a-nom']){st.err='Indiquez votre prénom et votre nom.';render();return;}
      if(!o.courriel||!o.mdp){st.err='Indiquez votre courriel et un mot de passe.';render();return;}
      if(o.mdp.length<6){st.err='Le mot de passe doit contenir au moins 6 caractères.';render();return;}
      await busy(async()=>{
        let u;suppress=true;
        try{u=await B.signUp(o.courriel,o.mdp,o['a-prenom']+' '+o['a-nom']);st.user=u;await admCreate(u,o);}finally{suppress=false;}
        await check(u);
      });
      return;
    }
    if(id==='g-form-mfa'){
      if(!/^\d{6}$/.test(String(o.code||'').replace(/\s/g,''))){st.err='Entrez les 6 chiffres affichés par votre application.';render();return;}
      const m=st.mfa;if(!m){go('login');return;}
      await busy(async()=>{try{await m.resolve(o.code);st.mfa=null;}catch(x){throw /invalid-verification-code|missing-code/.test(String(x&&x.code||''))?{code:'mfa/code'}:x;}});
      return;
    }
    if(id==='g-form-login'){
      if(!o.courriel||!o.mdp){st.err='Entrez votre courriel et votre mot de passe.';render();return;}
      /* une tentative ratée est comptée sur l’appareil ; la prochaine session ouverte l’inscrit dans l’Historique */
      await busy(async()=>{try{await B.signIn(o.courriel,o.mdp);}catch(x){if(x&&x.code==='mfa'){st.mfa=x;go('mfa');return;}try{const k='pn-echecs-connexion',L=JSON.parse(localStorage.getItem(k)||'[]');L.push({c:String(o.courriel).slice(0,120),le:new Date().toISOString(),code:String(x&&x.code||'').slice(0,60)});localStorage.setItem(k,JSON.stringify(L.slice(-30)));}catch(y){}throw x;}});
    }else if(id==='g-form-request'||id==='g-form-request2'||id==='g-form-setup'){
      const setup=id==='g-form-setup', signed=id==='g-form-request2'||(setup&&!!st.user);
      if(!o.nom){st.err='Indiquez votre nom complet.';render();return;}
      if(!signed&&(!o.courriel||!o.mdp)){st.err='Indiquez votre courriel et un mot de passe.';render();return;}
      if(!signed&&o.mdp.length<6){st.err='Le mot de passe doit contenir au moins 6 caractères.';render();return;}
      /* une écriture refusée par les règles (firestore.rules) devient un message qui dit pourquoi */
      const refus=(x,code)=>/permission|invalid_argument/.test(String(x&&x.code||''))?{code}:x;
      await busy(async()=>{
        let u=st.user;
        suppress=true; // la nouvelle connexion est traitée ici, une fois la demande écrite
        try{
        if(!signed){
          try{u=await B.signUp(o.courriel,o.mdp,o.nom);}
          /* première installation reprise après un refus : le compte existe déjà, on s’y connecte */
          catch(x){if(setup&&/email-already-in-use/.test(String(x&&x.code||'')))u=await B.signIn(o.courriel,o.mdp);else throw x;}
          st.user=u;
        }
        const now=new Date().toISOString();
        await B.set('profils/'+u.uid,{nom:o.nom,courriel:u.email||o.courriel||'',maj:now});
        if(setup){
          /* seul le courriel inscrit dans firestore.rules (courrielInstallation) peut créer le compte de l’administration */
          try{await B.set('config/proprietaire',{uid:u.uid,cree:now});}catch(x){throw refus(x,'setup/courriel');}
          await B.set('comptes/'+u.uid,{role:'admin',ref:'',fiche:{nom:o.nom},maj:now});
        }else{
          /* le courriel de la demande est celui de la connexion (les règles le vérifient) */
          const d={nom:o.nom,courriel:u.email||o.courriel||'',message:o.message||'',statut:'en attente',cree:now};
          try{await B.set('demandes/'+u.uid,d);}catch(x){throw refus(x,'demande/refusee');}
        }
        }finally{suppress=false;}
        await check(u);
      });
    }
  });

  /* ---------- Qui est connecté, et a-t-il accès ? ---------- */
  let suppress=false;
  // une lecture qui ne répond pas (réseau coupé) ne doit pas bloquer l’écran
  const tget=(p,ms=9000)=>Promise.race([B.get(p),new Promise((_,rej)=>setTimeout(()=>rej({code:'timeout'}),ms))]);
  const isNet=e=>{const c=String(e&&e.code||'');return c==='timeout'||c==='unavailable'||/offline|network/i.test(String(e&&e.message||''));};
  async function check(u){
    st.user=u;
    if(!u){
      let owner=true;
      try{owner=(await tget('config/proprietaire')).exists;}catch(e){owner=true;}
      go(owner?'login':'setup',true);return;
    }
    let ownerUid='', ownerExists=true, acct=null, prof=null;
    try{const p=await tget('config/proprietaire');ownerExists=p.exists;ownerUid=p.exists?p.data.uid:'';}catch(e){if(isNet(e)){go('offline');return;}}
    try{const a=await tget('comptes/'+u.uid);acct=a.exists?a.data:null;}catch(e){if(isNet(e)){go('offline');return;}}
    try{const p=await tget('profils/'+u.uid);prof=p.exists?p.data:null;}catch(e){}
    const isOwner=!!ownerUid&&ownerUid===u.uid;
    if(acct||isOwner){enter(u,acct,isOwner,prof);return;}
    /* aucun administrateur encore (première installation refusée, puis page rechargée) : on reprend l’installation */
    if(!ownerExists){st.vals.nom=st.vals.nom||(prof&&prof.nom)||u.displayName||'';go('setup',true);return;}
    /* un candidat à l’admission : son dossier, à remplir ou à suivre (et il entre dès que l’école a créé son compte) */
    let adm=null;
    try{const d=await tget('admissions/'+u.uid);adm=d.exists?d.data:null;}catch(e){if(isNet(e)){go('offline');return;}}
    if(adm){
      st.adm=adm;admFill();go('adm');
      if(unwatch)unwatch();
      unwatch=B.watch('comptes/'+u.uid,s=>{if(s.exists&&st.view!=='app'){if(unwatch){unwatch();unwatch=null;}check(u);}});
      return;
    }
    let dem=null;
    try{const d=await tget('demandes/'+u.uid);dem=d.exists?d.data:null;}catch(e){if(isNet(e)){go('offline');return;}}
    st.demande=dem;
    if(dem&&dem.statut==='refusée'){go('refused');return;}
    if(!dem){st.vals.nom=st.vals.nom||(prof&&prof.nom)||u.displayName||'';go('request-signed');return;}
    go('pending');
    // dès que l’administration approuve, la personne entre sans recharger
    if(unwatch)unwatch();
    unwatch=B.watch('comptes/'+u.uid,s=>{if(s.exists&&st.view!=='app'){if(unwatch){unwatch();unwatch=null;}check(u);}});
  }
  function enter(u,acct,isOwner,prof){
    const role=acct?acct.role:'admin', admin=isOwner||role==='admin', staffish=admin||role==='teacher';
    const P=(id,nom)=>({id,name:nom||'',avatarUrl:'',color:'#5B7BA6',email:null,isMe:id===u.uid,guest:false});
    const user={
      isOwner:async()=>isOwner, canEdit:async()=>admin,
      can:async n=>n==='data.write'?staffish:false,
      id:async()=>u.uid,
      me:async()=>({id:u.uid,name:(prof&&prof.nom)||u.displayName||'',avatarUrl:'',color:'#2C4F78',email:u.email||null,isOwner,canEdit:admin}),
      /* seule l’administration lit les profils des autres (firestore.rules) : les autres ne lisent que le leur, sans
         demander ceux qu’on leur refuserait ; à défaut, le nom vient de la fiche du personnel (enseignants/) */
      profiles:async ids=>{const r={};await Promise.all([...new Set([].concat(ids))].filter(Boolean).map(async id=>{
        let nom='';
        if(admin||id===u.uid){try{const d=await B.get('profils/'+id);if(d.exists)nom=d.data.nom||'';}catch(e){}}
        if(!nom&&id===u.uid) nom=(prof&&prof.nom)||(acct&&acct.fiche&&acct.fiche.nom)||u.displayName||'';
        const fiche=id===u.uid?(acct&&acct.role==='teacher'&&acct.ref)||'':id;
        if(!nom&&fiche){try{const d=await B.get('enseignants/'+fiche);if(d.exists)nom=d.data.nom||'';}catch(e){}}
        r[id]=P(id,nom);}));return r;},
      search:async q=>{if(!admin)return [];let all=[];try{all=await B.list('profils');}catch(e){return [];}const t=String(q||'').toLowerCase();
        return all.filter(p=>`${p.data.nom||''} ${p.data.courriel||''}`.toLowerCase().includes(t)).slice(0,8).map(p=>P(p.id,p.data.nom||p.data.courriel||''));}
    };
    /* l’adresse #confidentialite reste : le site ouvre alors sa page Confidentialité (22-confidentialite.js) */
    st.view='app';st.priv=false;root.hidden=true;root.innerHTML='';document.body.classList.remove('gate-open');
    resolveReady({db:B.db,user});
  }

  // si le service de connexion ne se charge pas (réseau coupé, script bloqué), on le dit au lieu de rester sur « Chargement »
  const giveUp=setTimeout(()=>{if(!B&&st.view==='loading'){if(st.pubLu===undefined)st.pubLu=false;go('offline');}},15000);
  window.__backendFailed=()=>{clearTimeout(giveUp);if(st.pubLu===undefined)st.pubLu=false;if(st.view==='loading')go('offline');};
  if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(()=>{});
  window.__setBackend=b=>{
    clearTimeout(giveUp);
    B=b;
    // tant que Firebase n’est pas configuré, le site montre la démo
    if(!b){st.pubLu=false;if(!window.__NO_RELOAD){location.replace('demo.html');return;}go('noconfig');return;}
    pubLoad();
    b.onAuth(u=>{if(suppress||st.view==='app')return;check(u);});
  };
  /* le texte de la page Confidentialité arrive avec le code du site, chargé après ce fichier */
  document.addEventListener('DOMContentLoaded',()=>{if(st.priv&&st.view!=='app')render();});
  document.body.classList.add('gate-open');
  render();
})();
