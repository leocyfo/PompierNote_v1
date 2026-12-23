/* Un élève connecté, sans droit sur les listes : le module s’affiche avec ce qu’il peut lire */
ok('élève : son espace',document.body.classList.contains('ee-on')&&/Bonjour Alexandre/.test((eq('#vue h1')||{}).textContent));
ok('élève : carte du module',!!eq('#x-tm-a')&&!!eq('[data-vue=formation]'));
let f=null;window.__SAUVE=(n,t)=>{f=[n,t];};
const _s=saveFile;try{saveFile=async(n,b)=>{f=[n,await b.text()];return true;};}catch(e){}
await exportMine();await wait(80);
ok('élève : son dossier contient ses témoins seulement',!!f&&/"temoin\/t-1"/.test(f[1])&&!/temoin\/t-2/.test(f[1]),f&&f[0]);
