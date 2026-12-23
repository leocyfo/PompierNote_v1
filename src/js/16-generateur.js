/* ---------- Générateur d’horaire : le moteur ----------
   Fonctions pures : ni page, ni base, ni date du jour ; tout arrive dans E (construit par geEntree, 16-generateur-page.js).
   Mêmes entrées, même résultat : aucun hasard, aucune mesure du temps.
   L’unité est la demi-journée (moment 0 : avant-midi, 1 : après-midi). Une place = jour × 2 + moment.
   Une séance prend une demi-journée ou la journée. Méthode : jour après jour, chaque classe reçoit ce qui presse le plus ;
   s’il reste un trou, on reprend la journée autrement (geJournee) ; puis quelques façons de classer les modules sont
   essayées sur toute l’année (GE_VARIANTES) et la meilleure est gardée.
   E = { jours:[AAAA-MM-JJ], des:{date,min}, per:[am,pm,jour] ({k,a,b,min}), reg:{par,ensemble,pratMax},
         classes:[{id,nom,mods:[{code,def,fin,commence,items:[{id,genre:'c'|'e',nom,type,theo,prat,req,ress,r,apres,avant}]}]}],
         ens:[{id,nom,comp:[n],max}], dispo:{tid:{jour:v}}, abs:{jour:[ids]},
         occ:[{grp,date,a,b,min,tch,ress,mod,items,theo,prat}] }
   r : demi-journées à placer ; apres, avant : bornes « AAAA-MM-JJ HH:MM » données par les séances gardées du module. */
const GE_DEBUT=['1','2','15','16'], GE_STAGE='25', GE_COINCE=5;
const GE_POURQUOI={comp:'Pas assez d’enseignants compétents pour ce module',ress:'Le local ou l’équipement demandé n’est jamais libre',prat:'Trop de classes en pratique le même jour',
  ens:'Aucun enseignant compétent n’est libre et disponible',ordre:'Un cours suivant ou un examen du module est déjà à l’horaire avant : l’ordre ne serait pas respecté',
  fin:'Plus de place avant la fin de l’année scolaire',attente:'Attend un cours précédent du module, impossible à placer',vide:'Ce module n’a ni cours ni examen'};
/* L’ordre par défaut des modules : ceux du début, les autres par numéro, le stage à la fin */
function geOrdre(mods){
  const rang=k=>{const i=GE_DEBUT.indexOf(String(k.code));return i>=0?i:geStage(k)?2e6:1e3+(+k.code||0);};
  return mods.slice().sort((a,b)=>rang(a)-rang(b)).map(k=>String(k.code));
}
const geStage=k=>String(k.code)===GE_STAGE||((k.cours||[]).length>0&&k.cours.every(c=>c.type==='stage'));
/* Combien de demi-journées pour chaque cours et chaque examen d’un module.
   Relevé dans l’horaire d’exemple : une séance dure 3 h ou 6 h ; un module qui a peu de cours (M7 : 6 cours, 45 h) donne
   une journée à chacun, un module qui en a beaucoup (M11 : 16 cours, 60 h) une demi-journée ; un examen prend la journée.
   La règle : heures du module ÷ heures d’une demi-journée = demi-journées à partager. Les heures de théorie vont aux cours
   de théorie, aux visites et aux activités ; celles de pratique aux autres cours et aux examens non théoriques. Chacun a au
   moins une demi-journée ; un examen en a deux si les heures suffisent (et s’il y en a deux au plus dans le module) ; le
   reste se partage également, les premiers cours d’abord. Un cours qui indique ses heures (heures) les garde. */
function geDurees(items,h,hT,hP,demi){
  const n=items.length;if(!n) return [];
  const U=Math.max(n,Math.round((+h||0)/demi)), deux=+hT>0&&+hP>0, exs=items.filter(x=>x.genre==='e').length;
  const enT=x=>!deux||(x.genre==='e'?x.type==='t':['theorie','visite','activite'].includes(x.type));
  const T=items.filter(enT), P=items.filter(x=>!enT(x));
  let uT=!P.length?U:!T.length?0:Math.round(U*hT/(+hT+ +hP)), uP=U-uT;
  if(uT<T.length){uP-=T.length-uT;uT=T.length;} else if(uP<P.length){uT-=P.length-uP;uP=P.length;}
  const out=new Map();
  const partage=(L,u)=>{
    if(!L.length) return;
    let reste=u;
    for(const x of L){const f=+x.heures>0?Math.max(1,Math.round(x.heures/demi)):1;out.set(x,f);reste-=f;}
    const libres=L.filter(x=>!(+x.heures>0)), ex=libres.filter(x=>x.genre==='e'), cs=libres.filter(x=>x.genre!=='e');
    if(ex.length&&exs<=2&&reste>=ex.length) for(const x of ex){out.set(x,2);reste--;}
    const R=cs.length?cs:ex;
    if(R.length) for(let i=0;reste>0;i++,reste--) out.set(R[i%R.length],out.get(R[i%R.length])+1);
  };
  partage(T,uT);partage(P,uP);
  return items.map(x=>out.get(x));
}
/* Refaire : ce qu’on garde et ce qu’on remplace.
   L = [{ key, grp, mod, items:[rang des cours et examens dans le module], de, a (« AAAA-MM-JJ HH:MM »), choisi, fige }]
   Une séance choisie est gardée quand même si un cours suivant du module, gardé lui aussi, tombe avant la date de départ :
   on ne pourrait plus la replacer dans l’ordre, et elle serait perdue. */
function geTri(L,des){
  const R=new Set(L.filter(x=>x.choisi&&!x.fige&&x.items.length)), ordre=new Set();
  for(let bouge=true;bouge;){
    bouge=false;
    for(const x of [...R]){
      const lo=Math.min(...x.items), hi=Math.max(...x.items), K=L.filter(o=>!R.has(o)&&o.grp===x.grp&&o.mod===x.mod&&o.items.length);
      let bas=des, haut='~';
      for(const o of K){if(Math.max(...o.items)<lo&&o.a>bas)bas=o.a;if(Math.min(...o.items)>hi&&o.de<haut)haut=o.de;}
      if(haut<=bas){R.delete(x);ordre.add(x);bouge=true;}
    }
  }
  return {remplace:L.filter(x=>R.has(x)),ordre:L.filter(x=>ordre.has(x))};
}
const geHM=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const geSemaine=ds=>{const [y,m,d]=ds.split('-').map(Number);return Math.floor((Date.UTC(y,m-1,d)/864e5+3)/7);};
const GE_VARIANTES=[{prog:6,rang:.6,ch:1.5,moitie:4,tour:0},{prog:3,rang:1,ch:1,moitie:4,tour:1},{prog:10,rang:.2,ch:1,moitie:2,tour:0},{prog:1,rang:2,ch:.5,moitie:6,tour:1},
  {prog:6,rang:.6,ch:4,moitie:4,tour:1},{prog:0,rang:1,ch:0,moitie:8,tour:0},{prog:10,rang:0,ch:0,moitie:8,tour:1},{prog:4,rang:.4,ch:3,moitie:1,tour:0}];
/* Une façon de faire, sur toute l’année. Rend { places, manque, trous, coupes, hors } ; fait une pause (yield) après chaque jour. */
function* geVariante(E,V){
  const J=E.jours, nJ=J.length, P=E.per, par=Math.max(1,+E.reg.par||1), ens=E.ens, sem=J.map(geSemaine), s0=nJ?sem[0]:0, nS=nJ?sem[nJ-1]-s0+1:0;
  const occupe=E.classes.map(()=>new Uint8Array(nJ*2)), prat=J.map(()=>new Map()), pris=new Map(ens.map(t=>[t.id,new Array(nJ*2).fill(null)])), hS=new Map(ens.map(t=>[t.id,new Array(nS).fill(0)])), hT=new Map(ens.map(t=>[t.id,0])), rPris=new Map();
  const rDe=id=>{let a=rPris.get(id);if(!a)rPris.set(id,a=new Array(nJ*2).fill(null));return a;};
  const jx=new Map(J.map((d,i)=>[d,i])), cx=new Map(E.classes.map((c,i)=>[c.id,i])), X={sig:''};
  /* sig : ce qu’un enseignant (ou un local) donne à ce moment ; pareil et en théorie, deux classes peuvent être ensemble */
  const sigDe=(mod,ids,theo,per)=>theo&&E.reg.ensemble&&mod!=null?mod+'|'+ids.slice().sort().join(',')+'|'+per:'';
  for(const o of E.occ){
    const d=jx.get(o.date);if(d==null) continue;
    const per=P.findIndex(p=>p.a===o.a&&p.b===o.b), sig=per<0?'':sigDe(o.mod,o.items||[],o.theo,per);
    if(o.prat&&o.grp) prat[d].set(o.grp,(prat[d].get(o.grp)||0)+1);
    for(const h of [0,1]) if(o.a<P[h].b&&P[h].a<o.b){
      const s=d*2+h;if(cx.has(o.grp)) occupe[cx.get(o.grp)][s]=1;
      for(const a of (o.tch||[]).map(t=>pris.get(t)).concat((o.ress||[]).map(rDe))) if(a) a[s]=a[s]&&a[s].sig!==sig?X:{sig};
    }
    for(const t of o.tch||[]) if(hT.has(t)){hS.get(t)[sem[d]-s0]+=o.min;hT.set(t,hT.get(t)+o.min);}
  }
  if(E.des) for(let d=0;d<nJ;d++) for(const h of [0,1]) if(J[d]<E.des.date||(J[d]===E.des.date&&P[h].a<=E.des.min)) for(const o of occupe) o[d*2+h]=1;
  /* l’état de chaque module de chaque classe : i = le cours en cours, r = ses demi-journées restantes */
  const etat=E.classes.map(c=>c.mods.map(m=>{
    const comp=ens.filter(t=>t.comp.includes(+m.code)), tot=m.items.reduce((n,x)=>n+x.r,0);
    return {m,comp,tot,fait:0,i:0,r:m.items.length?m.items[0].r:0,commence:!!m.commence,arret:'',sans:0,rate:{},mort:[],reste:[]};}));
  const places=[], trace=[];
  const mets=(a,k,v)=>{trace.push([a,k,a[k]]);a[k]=v;}, metsM=(m,k,v)=>{const v0=m.get(k);trace.push([{set v(x){if(x===undefined)m.delete(k);else m.set(k,x);}},'v',v0]);m.set(k,v);};
  const defais=n=>{while(trace.length>n){const [a,k,v]=trace.pop();a[k]=v;}};
  const fini=e=>e.i>=e.m.items.length||!!e.arret;
  const borne=(ds,min)=>ds+' '+geHM(min);
  /* passe les cours qui ne peuvent plus respecter l’ordre ; arrête un module dont un cours manque d’enseignants compétents */
  const avance=(e,d)=>{
    while(e.i<e.m.items.length&&!e.arret){
      const x=e.m.items[e.i];
      if(x.req>e.comp.length){e.arret='comp';return;}
      if(x.avant&&(x.avant<=borne(J[d],P[0].a)||(x.apres&&x.apres>=x.avant))){e.mort.push({x,r:e.r});e.i++;e.r=e.i<e.m.items.length?e.m.items[e.i].r:0;e.sans=0;e.rate={};continue;}
      return;
    }
  };
  const ouverts=c=>{
    const L=etat[c].filter(e=>!fini(e)), N=L.filter(e=>!e.m.fin), A=N.length?N:L, out=[];let n=0;
    for(const e of A.filter(e=>e.commence).concat(A.filter(e=>!e.commence))){
      const presse=!!e.m.items[e.i].avant;
      if(n>=par&&!presse) continue;
      out.push(e);if(!presse&&e.sans<GE_COINCE) n++;
    }
    return out;
  };
  /* les séances possibles pour un module à ce moment : { items, u, per, coupe } */
  const blocs=(e,d,h,jour)=>{
    const x=e.m.items[e.i], y=e.m.items[e.i+1], out=[], bon=(b,per)=>!b.some(z=>(z.apres&&z.apres>borne(J[d],P[per].a))||(z.avant&&z.avant<borne(J[d],P[per].b)));
    if(jour&&bon([x],2)&&e.r>=2) out.push({items:[x],u:2,per:2});
    if(jour&&e.r===1&&y&&y.r===1&&x.genre==='c'&&y.genre==='c'&&x.type===y.type&&y.req<=e.comp.length&&bon([x,y],2)) out.push({items:[x,y],u:2,per:2});
    if(bon([x],h)) out.push({items:[x],u:1,per:h,coupe:e.r%2===0});
    return out;
  };
  const equipe=(c,e,b,d)=>{
    const cl=E.classes[c], S=b.per===2?[d*2,d*2+1]:[d*2+b.per], prt=b.items.some(x=>x.prat), theo=b.items.every(x=>x.theo), sig=sigDe(e.m.code,b.items.map(x=>x.id),theo,b.per), min=P[b.per].min, req=Math.max(...b.items.map(x=>x.req)), w=sem[d]-s0, ds=J[d];
    if(prt&&!prat[d].has(cl.id)&&prat[d].size>=E.reg.pratMax) return {non:'prat'};
    const ok=a=>S.every(s=>!a[s]||(sig&&a[s].sig===sig)), ress=[...new Set(b.items.flatMap(x=>x.ress))];
    if(ress.some(r=>!ok(rDe(r)))) return {non:'ress'};
    const libre=t=>{const v=(E.dispo[t.id]||{})[ds]||'';
      return !(v==='N'||(v==='AM'&&b.per!==0)||(v==='PM'&&b.per!==1))&&!(E.abs[ds]||[]).includes(t.id)&&ok(pris.get(t.id))&&!(t.max>0&&hS.get(t.id)[w]+min>t.max*60);};
    const L=e.comp.filter(libre), ch=L.find(t=>t.id===e.m.def), ici=t=>sig&&S.every(s=>pris.get(t.id)[s])?0:1, dit=t=>(E.dispo[t.id]||{})[ds]?0:1;
    const tch=ch?[ch]:[];
    if(tch.length<req){if(L.length<req) return {non:'ens'};
      for(const t of L.filter(t=>t!==ch).sort((a,b2)=>ici(a)-ici(b2)||dit(a)-dit(b2)||hT.get(a.id)-hT.get(b2.id)||ens.indexOf(a)-ens.indexOf(b2))){if(tch.length>=req)break;tch.push(t);}}
    return {tch:tch.map(t=>t.id),ch:!!ch||!e.m.def,S,sig,min,ress,prt,w};
  };
  const pose=(c,e,b,d,q)=>{
    const o={sig:q.sig};
    for(const s of q.S){mets(occupe[c],s,1);for(const t of q.tch) if(!pris.get(t)[s]) mets(pris.get(t),s,o);for(const r of q.ress) if(!rDe(r)[s]) mets(rDe(r),s,o);}
    for(const t of q.tch){mets(hS.get(t),q.w,hS.get(t)[q.w]+q.min);metsM(hT,t,hT.get(t)+q.min);}
    if(q.prt) metsM(prat[d],E.classes[c].id,(prat[d].get(E.classes[c].id)||0)+1);
    let i=e.i, r=e.r, u=b.u;while(u>0&&i<e.m.items.length){const k=Math.min(u,r);r-=k;u-=k;if(!r){i++;r=i<e.m.items.length?e.m.items[i].r:0;}}
    if(i!==e.i){mets(e,'rate',{});}
    mets(e,'i',i);mets(e,'r',r);mets(e,'fait',e.fait+b.u);mets(e,'commence',true);mets(e,'sans',0);
    return {c,mod:e.m.code,items:b.items.map(x=>x.id),genre:b.items[0].genre,d,per:b.per,tch:q.tch,ch:q.ch,coupe:!!b.coupe};
  };
  /* les choix d’une classe à un moment, du meilleur au moins bon */
  const choix=(c,d,h,jour)=>{
    const A=ouverts(c), impairs=A.filter(e=>e.r%2===1).length, out=[];
    A.forEach((e,k)=>{
      const presse=e.m.items[e.i].avant?-20:0;
      for(const b of blocs(e,d,h,jour)){
        const q=equipe(c,e,b,d);if(q.non){e.rate[q.non]=(e.rate[q.non]||0)+1;continue;}
        /* une demi-journée seule laisse un trou à combler : on l’attend s’il n’y en a pas une autre à mettre avec */
        const seule=b.u===1&&(jour?(b.coupe?2:impairs>1?.5:1):b.coupe?1:0);
        out.push({e,b,q,s:presse+V.prog*(e.tot?e.fait/e.tot:0)+V.rang*k+(q.ch?0:V.ch)+V.moitie*seule});
      }});
    return out.sort((a,b)=>a.s-b.s);
  };
  const remplit=(c,d)=>{
    const o=occupe[c], a=d*2, n0=trace.length;
    if(etat[c].every(fini)) return {P:[],trou:0};
    if(!o[a]&&!o[a+1]){
      let mieux=null;
      for(const x of choix(c,d,0,true).slice(0,6)){
        const P1=[pose(c,x.e,x.b,d,x.q)];let trou=0;
        if(x.b.u===1){const y=choix(c,d,1,false)[0];if(y) P1.push(pose(c,y.e,y.b,d,y.q));else trou=etat[c].every(fini)?0:1;}
        if(!trou) return {P:P1,trou};
        if(!mieux) mieux={P:P1,trou,x};
        defais(n0);
      }
      if(mieux) return {P:[pose(c,mieux.x.e,mieux.x.b,d,mieux.x.q)],trou:1};
      const y=choix(c,d,1,false)[0];
      return y?{P:[pose(c,y.e,y.b,d,y.q)],trou:1}:{P:[],trou:2};
    }
    for(const h of [0,1]) if(!o[a+h]){const y=choix(c,d,h,false)[0];return y?{P:[pose(c,y.e,y.b,d,y.q)],trou:0}:{P:[],trou:1};}
    return {P:[],trou:0};
  };
  /* Une journée : si une classe reste avec un trou, on reprend la journée en la servant en premier ; on garde le meilleur essai */
  const geJournee=d=>{
    let ordre=E.classes.map((_,i)=>(i+V.tour*d)%E.classes.length), mieux=null;const vus=new Set(), n0=trace.length;
    for(let k=0;k<5&&!vus.has(ordre.join());k++){
      vus.add(ordre.join());
      const R=ordre.map(c=>Object.assign({c},remplit(c,d))), t=R.reduce((n,x)=>n+x.trou,0);
      if(!mieux||t<mieux.t) mieux={t,ordre};
      if(!t) return {R,t};
      defais(n0);
      const rates=R.filter(x=>x.trou).map(x=>x.c);ordre=rates.concat(ordre.filter(c=>!rates.includes(c)));
    }
    return {R:mieux.ordre.map(c=>Object.assign({c},remplit(c,d))),t:mieux.t};
  };
  let trous=0;
  for(let d=0;d<nJ;d++){
    etat.forEach(L=>L.forEach(e=>avance(e,d)));
    if(etat.every(L=>L.every(fini))) break;
    const avant=etat.map((_,c)=>ouverts(c)), x=geJournee(d);trous+=x.t;
    for(const r of x.R) places.push(...r.P);
    trace.length=0;
    avant.forEach((A,c)=>{for(const e of A) if(!fini(e)&&!places.some((p,i)=>i>=places.length-12&&p.d===d&&p.c===c&&p.mod===e.m.code)) e.sans++;});
    yield d;
  }
  /* ce qui n’a pas pu être placé, et pourquoi */
  const manque=[];
  etat.forEach((L,c)=>L.forEach(e=>{
    const dit=(x,r,pq,det)=>manque.push({c,mod:e.m.code,id:x.id,genre:x.genre,nom:x.nom,r,pourquoi:pq,det:det||''});
    for(const m of e.mort) dit(m.x,m.r,'ordre');
    if(e.i>=e.m.items.length) return;
    const x=e.m.items[e.i], pire=Object.entries(e.rate).sort((a,b)=>b[1]-a[1])[0], cause=e.arret||(e.sans>=GE_COINCE&&pire?pire[0]:'fin');
    dit(x,e.r,cause,cause==='comp'?`${e.comp.length}/${x.req}`:'');
    for(const y of e.m.items.slice(e.i+1)) dit(y,y.r,cause==='fin'?'fin':'attente',x.nom);
  }));
  return {places,manque,perdu:manque.reduce((n,x)=>n+x.r,0),trous,coupes:places.filter(p=>p.coupe).length,hors:places.filter(p=>!p.ch).length};
}
/* Toutes les façons de faire, l’une après l’autre ; on s’arrête à la première qui place tout. yield : avancement de 0 à 1 */
function* geEtapes(E){
  let mieux=null, essais=0;const nV=GE_VARIANTES.length;
  for(const V of GE_VARIANTES){
    const it=geVariante(E,V);let r;
    while(!(r=it.next()).done) yield (essais+r.value/Math.max(1,E.jours.length))/nV;
    essais++;const v=r.value, note=x=>[x.perdu,x.trous,x.coupes,x.hors], a=note(v), b=mieux&&note(mieux);
    const i=b?a.findIndex((n,k)=>n!==b[k]):0;
    if(!mieux||(i>=0&&a[i]<b[i])) mieux=v;
    /* rien de perdu, ou ce qui manque ne dépend pas de la façon de faire */
    if(!v.manque.some(m=>!['ordre','comp','attente'].includes(m.pourquoi))) break;
  }
  return Object.assign({essais},mieux);
}
function geResoudre(E){const it=geEtapes(E);let r;while(!(r=it.next()).done);return r.value;}
/* Recontrôle du résultat, séance par séance : la liste des conflits (vide si tout va bien) */
function geControle(E,R){
  const out=[], P=E.per, N=R.places.map(p=>{const cl=E.classes[p.c], m=cl.mods.find(x=>x.code===p.mod), its=p.items.map(id=>m.items.find(x=>x.id===id&&x.genre===p.genre));
    return {neuf:true,grp:cl.id,date:E.jours[p.d],a:P[p.per].a,b:P[p.per].b,min:P[p.per].min,tch:p.tch,ress:[...new Set(its.flatMap(x=>x.ress))],mod:p.mod,theo:its.every(x=>x.theo),prat:its.some(x=>x.prat),req:Math.max(...its.map(x=>x.req)),its,m};});
  const parJour=new Map();for(const s of E.occ.concat(N)){if(!parJour.has(s.date))parJour.set(s.date,[]);parJour.get(s.date).push(s);}
  const dit=(s,q)=>out.push({grp:s.grp,date:s.date,mod:s.mod,quoi:q});
  for(const [ds,L] of parJour){
    const pr=new Set(L.filter(s=>s.prat).map(s=>s.grp)), neufs=L.filter(s=>s.neuf);
    if(pr.size>E.reg.pratMax&&neufs.some(s=>s.prat)) dit(neufs.find(s=>s.prat),'pratique');
    for(const s of neufs){
      if(s.tch.length<s.req||new Set(s.tch).size<s.tch.length) dit(s,'enseignants requis');
      for(const id of s.tch){const t=E.ens.find(x=>x.id===id), v=(E.dispo[id]||{})[ds]||'';
        if(!t||!t.comp.includes(+s.mod)) dit(s,'compétence');
        if((E.abs[ds]||[]).includes(id)||v==='N'||(v==='AM'&&s.b>P[0].b)||(v==='PM'&&s.a<P[1].a)) dit(s,'disponibilité');}
      for(const o of L){if(o===s||!(o.a<s.b&&s.a<o.b)) continue;
        if(o.grp===s.grp) dit(s,'classe');
        const ens=E.reg.ensemble&&o.theo&&s.theo&&o.mod===s.mod;
        if(!ens&&s.tch.some(t=>(o.tch||[]).includes(t))) dit(s,'enseignant');
        if(!ens&&s.ress.some(r=>(o.ress||[]).includes(r))) dit(s,'local ou équipement');}
    }
  }
  for(const t of E.ens) if(t.max>0){const h=new Map();for(const s of E.occ.concat(N)) if((s.tch||[]).includes(t.id)){const w=geSemaine(s.date), v=h.get(w)||{min:0};v.min+=s.min;if(s.neuf)v.s=s;h.set(w,v);}
    for(const v of h.values()) if(v.s&&v.min>t.max*60) dit(v.s,'heures maximales');}
  for(const c of E.classes) for(const m of c.mods){
    let rang=-1;
    for(const s of N.filter(s=>s.grp===c.id&&s.mod===m.code).sort((a,b)=>a.date.localeCompare(b.date)||a.a-b.a)) for(const x of s.its){
      const i=m.items.indexOf(x), de=s.date+' '+geHM(s.a), a=s.date+' '+geHM(s.b);
      if(i<rang||(x.apres&&de<x.apres)||(x.avant&&a>x.avant)) dit(s,'ordre des cours');
      rang=Math.max(rang,i);
    }
  }
  return out;
}
