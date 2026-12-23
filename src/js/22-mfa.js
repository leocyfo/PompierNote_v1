/* ---------- Double authentification (Mon profil) ----------
   Un code à 6 chiffres d’une application (Google Authenticator, Microsoft Authenticator, 1Password…) en plus du mot de
   passe. Offerte à l’administration et aux enseignants ; recommandée pour l’administration (un avis le rappelle).
   Il faut d’abord activer Identity Platform et l’authentification multifacteur « TOTP » dans la console Firebase
   (README) ; avant, l’ajout échoue et la page le dit. La démo ne l’a pas (pas de vrai service de connexion).
   État de la page : S.pg.mfa = { etape:'', cle, url, err, ok, busy } ; l’objet d’inscription en cours reste dans MFA_EN. */
let MFA_EN=null;
const mfaApi=()=>window.__AUTH&&typeof window.__AUTH.mfa==='function'?window.__AUTH.mfa():null;
function mfaQR(url){
  try{if(typeof qrcode!=='function')return '';const q=qrcode(0,'M');q.addData(url);q.make();return q.createSvgTag({cellSize:4,margin:2,scalable:true});}catch(e){return '';}
}
function mfaPanel(){
  if(S.role!=='admin'&&S.role!=='teacher') return '';
  const api=mfaApi(), e=S.pg.mfa||(S.pg.mfa={});
  const head=`<h2>Double authentification</h2><p class="help">Un code à 6 chiffres de votre téléphone, en plus du mot de passe, à chaque connexion. Quelqu’un qui connaîtrait votre mot de passe ne pourrait pas entrer.${S.role==='admin'?' <b>Fortement recommandée pour l’administration</b> : ce compte voit et modifie toutes les données.':''}</p>`;
  if(!api) return `<section class="panel mfa-panel" id="mfa-panel">${head}<p class="help">Offerte sur le site avec connexion (pas dans la démo).</p></section>`;
  let L=[];try{L=api.list();}catch(x){}
  const msg=(e.err?`<p class="form-err" role="alert" id="mfa-err">${esc(e.err)}</p>`:'')+(e.ok?`<p class="mdp-ok" role="status" id="mfa-ok">${esc(e.ok)}</p>`:'');
  if(e.etape==='scan'&&MFA_EN){
    if(typeof qrcode!=='function'&&!e.qrw){e.qrw=1;loadScript(QR_GEN).then(()=>render()).catch(()=>{});}
    const svg=mfaQR(e.url);
    return `<section class="panel mfa-panel" id="mfa-panel">${head}
      <ol class="mfa-steps"><li>Ouvrez votre application d’authentification et ajoutez un compte.</li><li>Scannez ce code, ou entrez la clé à la main.</li><li>Entrez le code à 6 chiffres qu’elle affiche.</li></ol>
      <div class="mfa-qr">${svg?`<div class="mfa-svg" role="img" aria-label="Code QR à scanner avec l’application">${svg}</div>`:''}<p>Clé : <code id="mfa-cle">${esc(String(e.cle||'').replace(/(.{4})/g,'$1 ').trim())}</code></p></div>
      <form class="mdp-form" data-mfa="fin" novalidate><label class="field" for="mfa-code"><span>Code à 6 chiffres</span><input id="mfa-code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required></label>
      <label class="field" for="mfa-nom"><span>Nom de cet appareil (facultatif)</span><input id="mfa-nom" maxlength="40" placeholder="Mon téléphone"></label>${msg}
      <div class="row"><button class="btn primary" type="submit"${e.busy?' disabled':''}>Activer</button><button class="btn ghost" type="button" data-mfa="annuler">Annuler</button></div></form></section>`;
  }
  const rows=L.map(f=>`<li><span>${icon('check')} ${esc(f.nom)}${f.le?` <small class="muted">· depuis le ${esc(shortDate(new Date(f.le)))}</small>`:''}</span><button class="btn sm ghost" type="button" data-mfa="retirer" data-uid="${esc(f.uid)}"${e.busy?' disabled':''}>Retirer</button></li>`).join('');
  return `<section class="panel mfa-panel" id="mfa-panel">${head}
    ${L.length?`<p class="mfa-on"><span class="chip ok">Activée</span></p><ul class="mfa-list">${rows}</ul>`:`<p class="mfa-on"><span class="chip ${S.role==='admin'?'bad':'off'}">Pas activée</span></p>`}${msg}
    <div class="row"><button class="btn${L.length?'':' primary'}" type="button" data-mfa="debut"${e.busy?' disabled':''}>${L.length?'Ajouter un autre appareil':'Activer la double authentification'}</button></div></section>`;
}
function mfaErr(x){
  const c=String(x&&x.code||'');
  if(/operation-not-allowed|admin-restricted|unsupported-first-factor|not-enabled/.test(c)) return 'La double authentification n’est pas encore activée pour l’école : l’administration doit activer Identity Platform et le multifacteur TOTP dans la console Firebase.';
  if(/requires-recent-login/.test(c)) return 'Pour votre sécurité, déconnectez-vous puis reconnectez-vous, et recommencez tout de suite.';
  if(/invalid-verification-code|missing-code/.test(c)) return 'Ce code n’est pas le bon ou il a expiré. Entrez le code affiché maintenant par l’application.';
  if(/unverified-email/.test(c)) return 'Votre courriel doit d’abord être vérifié.';
  return 'Impossible pour le moment. Réessayez.';
}
async function mfaAct(k,el){
  const api=mfaApi(), e=S.pg.mfa||(S.pg.mfa={});if(!api||e.busy) return;
  e.err='';e.ok='';
  if(k==='annuler'){MFA_EN=null;S.pg.mfa={};render();return;}
  e.busy=true;render();
  try{
    if(k==='debut'){MFA_EN=await api.start();Object.assign(e,{etape:'scan',cle:MFA_EN.cle,url:MFA_EN.url});}
    else if(k==='fin'){
      const code=(document.getElementById('mfa-code')||{}).value||'', nom=((document.getElementById('mfa-nom')||{}).value||'').trim();
      if(!/^\d{6}$/.test(code.replace(/\s/g,''))){e.err='Entrez les 6 chiffres affichés par l’application.';}
      else{await MFA_EN.fin(code,nom||'Application');MFA_EN=null;S.pg.mfa={ok:'Double authentification activée. Votre prochaine connexion demandera le code.'};logEv('comptes','a activé la double authentification',nom||'Application');}
    }else if(k==='retirer'){
      if(confirm('Retirer cet appareil ? Sans autre appareil, la connexion ne demandera plus de code.')){await api.remove(el.dataset.uid);S.pg.mfa={ok:'Appareil retiré.'};logEv('comptes','a retiré un appareil de double authentification','');}
    }
  }catch(x){(S.pg.mfa||e).err=mfaErr(x);}
  (S.pg.mfa||e).busy=false;render();
}
if(typeof document!=='undefined'){
  document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('button[data-mfa]');if(b){ev.preventDefault();mfaAct(b.dataset.mfa,b);}});
  document.addEventListener('submit',ev=>{const f=ev.target.closest&&ev.target.closest('form[data-mfa]');if(f){ev.preventDefault();ev.stopPropagation();mfaAct(f.dataset.mfa,f);}},true);
}
