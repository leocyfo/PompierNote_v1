// Lance une page de test dans Chrome sans fenêtre et lit ses résultats. Sert à lancer.js et à outils/tester-module.js.
// Chrome : variable CHROME_PATH, sinon les emplacements habituels (Windows, macOS, Linux).
const fs=require('fs'), path=require('path'), os=require('os'), {spawn}=require('child_process'), {pathToFileURL}=require('url');
function trouverChrome(){
  const e=process.env, c=[e.CHROME_PATH,e.CHROME_BIN];
  if(process.platform==='win32') for(const b of [e.ProgramFiles,e['ProgramFiles(x86)'],e.LocalAppData]) if(b) c.push(path.join(b,'Google','Chrome','Application','chrome.exe'));
  if(process.platform==='darwin') c.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
  c.push('/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser');
  return c.find(p=>p&&fs.existsSync(p));
}
const texte=h=>h.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
/* Le temps simulé accordé à chaque page : les attentes des tests, plus le calcul de la page, qui compte aussi et
   prend plus de temps sur les machines de GitHub. Une page qui finit plus tôt ne coûte rien de plus. */
function essai(chrome,page,sortie){
  return new Promise(fin=>{
    const profil=fs.mkdtempSync(path.join(os.tmpdir(),'caserne-ecole-tests-'));
    const args=['--headless=new','--disable-gpu','--no-first-run','--user-data-dir='+profil,'--window-size=1440,1000','--virtual-time-budget='+(process.env.VT||900000),'--dump-dom',pathToFileURL(page).href];
    if(process.platform==='linux') args.unshift('--no-sandbox');
    const p=spawn(chrome,args,{stdio:['ignore','pipe','pipe']}), O=[], E=[];let pb='';
    p.stdout.on('data',d=>O.push(d));p.stderr.on('data',d=>E.push(d));p.on('error',e=>{pb=e.message;});
    const t=setTimeout(()=>{pb='délai dépassé';p.kill('SIGKILL');},600000);
    p.on('close',()=>{
      clearTimeout(t);try{fs.rmSync(profil,{recursive:true,force:true,maxRetries:5,retryDelay:200});}catch(e){}
      const html=Buffer.concat(O).toString('utf8');if(sortie) fs.writeFileSync(sortie,html);
      const m=/<pre id="results">([\s\S]*?)<\/pre>/.exec(html);
      if(!m){
        const err=Buffer.concat(E).toString('utf8').trim().split('\n').filter(l=>!/dbus|DevTools listening|gpu|GPU/.test(l)).slice(-3).join('\n  ');
        fin({fini:false,ok:0,pb:['aucun résultat : la page n’a pas terminé'+(pb?' · '+pb:'')+(err?' — '+err:'')]});return;
      }
      const lignes=texte(m[1]).split('\n'), ok=lignes.filter(l=>l.startsWith('PASS ')).length;
      const ko=lignes.filter(l=>/^(FAIL|ERROR) /.test(l)), errs=lignes.filter(l=>l.startsWith('ERRS ')&&l!=='ERRS []');
      if(!lignes.some(l=>l.startsWith('ERRS '))) ko.push('ERROR résultats incomplets');
      fin({fini:true,ok,ko:ko.length,errs:errs.length,pb:ko.concat(errs)});
    });
  });
}
/* Une page qui échoue est relancée une fois : sur les machines de GitHub, plus lentes, le temps simulé de Chrome avance
   parfois plus vite qu’un travail réel (lecture d’un fichier, chiffrement) ; une vraie erreur échoue aux deux essais. */
async function lancerPage(chrome,page,sortie){
  const a=await essai(chrome,page,sortie);if(!a.pb.length) return a;
  const b=await essai(chrome,page,sortie);if(!b.pb.length) b.avant=a;
  return b;
}
/* Plusieurs pages à la fois, dans des Chrome séparés ; les résultats restent dans l’ordre. PN_PAGES : combien à la fois. */
async function lancerPages(L,dit){
  const chrome=trouverChrome();if(!chrome) throw new Error('Google Chrome est introuvable (indiquez son chemin dans la variable CHROME_PATH).');
  const n=Math.max(1,+process.env.PN_PAGES||Math.min(4,Math.floor(os.cpus().length*.75)||1)), R=new Array(L.length);let i=0, vu=0;
  await Promise.all(Array.from({length:Math.min(n,L.length)},async()=>{while(i<L.length){const k=i++;R[k]=await lancerPage(chrome,L[k].page,L[k].sortie);while(vu<L.length&&R[vu]){dit(L[vu],R[vu]);vu++;}}}));
  return R;
}
module.exports={lancerPages,trouverChrome};
