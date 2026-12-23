/* ---------- Espace élève : ses styles (dans son ombre, voir 27-eleve.js) ----------
   Repris de la démo « PompierNote Élève » (Examens : la mise en page A, comme l’accueil). Clair seulement. */
const EE_CSS=`[hidden]{display:none!important}
/* Espace élève de PompierNote, toute la largeur : bandeau marine (comme le menu du site), onglets avec la pastille rouge du site,
   grille de 12 colonnes qui passe en une colonne sur téléphone (les onglets descendent alors en bas). Couleurs du site de base. Clair seulement. */
:host{display:block;
  --marine:#0E1A2B; --marine-2:#162539; --marine-3:#1F2E44; --sur-marine:#E9EEF5; --sur-marine-2:#B9C4D3; --sur-marine-3:#8D9AAE;
  --bg:#F3F5F8; --surface:#FFFFFF; --surface-2:#F8FAFC; --line:#E3E8EF; --line-2:#EDF1F6; --line-strong:#CBD4E0;
  --ink:#0E1A2B; --ink-2:#334256; --muted:#596880;
  --rouge:#C62F2A; --rouge-fonce:#AD2722; --rose:#F3A19D;
  --ok:#17784E; --ok-bg:#DDF5E8; --warn:#93580C; --warn-bg:#FFEDCC; --bad:#B42F3A; --bad-bg:#FDE3E4; --info:#245C9A; --info-bg:#DFEBFC; --off:#5A6676; --off-bg:#E7EAEE;
  --serie:#2F5A8F; --piste:#DCE4F0;
  --ambre-fond:#FFF7EA; --ambre-ligne:#F1DDB9; --bleu-fond:#F1F6FD; --bleu-ligne:#D8E4F5;
  --c-present:#3E9C6B; --c-retard:#B8740F; --c-motive:#4B7BC4; --c-absent:#C24A52; --c-nonpris:#E3E8EF;
  --f-titre:"Barlow Condensed","Arial Narrow",system-ui,sans-serif;
  --f-texte:"Barlow",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;
  --r:14px; --gout:clamp(0px,1.6vw,24px); --onglets:70px;
  color-scheme:light;
}
.k0{--card:#EDF4FE;--chip:#DCEAFD;--chip-ink:#275F9D;--bar:#7AA9E3}
.k1{--card:#FFF6E6;--chip:#FFEBC7;--chip-ink:#995D12;--bar:#E5A84B}
.k2{--card:#F5EFFE;--chip:#EADCFC;--chip-ink:#7043A5;--bar:#A982DB}
.k3{--card:#FDF0F6;--chip:#FBDCEC;--chip-ink:#A3326B;--bar:#DA7BA8}
.k4{--card:#F8F6E8;--chip:#F0EAC2;--chip-ink:#6F6311;--bar:#C2B04A}
.k5{--card:#EBF8F6;--chip:#D2F1EC;--chip-ink:#146C62;--bar:#4DB3A5}
.k6{--card:#EDF9F2;--chip:#D7F6E6;--chip-ink:#1C7951;--bar:#56B486}
.k7{--card:#F0F3F8;--chip:#E1E7F2;--chip-ink:#4B6185;--bar:#9AA8BD}
*{box-sizing:border-box}
.ee{margin:0;min-height:100vh;background:var(--bg);color:var(--ink);font:1rem/1.45 var(--f-texte);-webkit-text-size-adjust:100%;
  padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));
  padding-bottom:calc(var(--onglets) + 28px + env(safe-area-inset-bottom,0px))}
button{font:inherit;color:inherit;cursor:pointer}
h1,h2,h3{margin:0;text-wrap:balance}
p{margin:0}
:focus-visible{outline:3px solid #2563EB;outline-offset:2px;border-radius:6px}
.ic{width:20px;height:20px;flex:none}
.tnum{font-variant-numeric:tabular-nums}

/* ---------- bandeau marine ---------- */
.bandeau{margin:0 calc(-1 * max(16px,env(safe-area-inset-right,0px))) 0 calc(-1 * max(16px,env(safe-area-inset-left,0px)));
  padding:0 calc(max(16px,env(safe-area-inset-right,0px)) + var(--gout)) 0 calc(max(16px,env(safe-area-inset-left,0px)) + var(--gout));background:var(--marine);color:var(--sur-marine)}
.bandeau-in{display:flex;align-items:center;gap:14px;min-height:64px}
.marque{display:flex;align-items:center;gap:10px;color:#FFFFFF}
.marque img{width:34px;height:34px}
.marque b{font:700 1.25rem/1 var(--f-titre);letter-spacing:.01em}
.marque b i{font-style:normal;color:var(--rose)}
.marque small{display:block;margin-top:2px;color:var(--sur-marine-3);font-size:.75rem;letter-spacing:.06em;text-transform:uppercase}
.qui{margin-left:auto;display:flex;align-items:center;gap:10px}
.qui .date{color:var(--sur-marine-2);font-size:.9375rem}
.qui .av{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--rouge);color:#FFFFFF;font:700 .9375rem var(--f-texte)}
.qui .nom{color:#FFFFFF;font-weight:600}
.demo{padding:2px 8px;border-radius:999px;background:var(--marine-3);color:var(--sur-marine-2);font-size:.75rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase}

/* ---------- onglets : dans le bandeau (ordinateur), en bas (téléphone) ---------- */
.onglets{display:flex;gap:4px;padding:0 0 10px}
.onglets button{position:relative;display:flex;align-items:center;gap:8px;height:40px;padding:0 14px;border:0;border-radius:10px;background:none;color:var(--sur-marine-2);font-weight:600}
.pastille{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:var(--rouge);color:#FFFFFF;font:700 .75rem/1 var(--f-texte)}
.onglets button[aria-current="page"] .pastille{background:#FFFFFF;color:var(--rouge-fonce)}
.onglets button:hover{background:var(--marine-2);color:#FFFFFF}
.onglets button[aria-current="page"]{background:var(--rouge);color:#FFFFFF;box-shadow:inset 0 -2px 0 rgba(0,0,0,.18)}

/* ---------- page ---------- */
.page{padding:22px var(--gout) 8px;display:flex;flex-direction:column;gap:20px}
.titre{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:10px 24px}
.titre h1{font:700 2.25rem/1.05 var(--f-titre);letter-spacing:.005em}
.titre .sous{color:var(--ink-2);margin-top:4px}
.grille{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:18px;align-items:start}
.s3{grid-column:span 3}.s4{grid-column:span 4}.s5{grid-column:span 5}.s6{grid-column:span 6}.s7{grid-column:span 7}.s8{grid-column:span 8}.s12{grid-column:span 12}
.carte{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);min-width:0}
.carte>h2,.carte .ent h2{font:700 1.25rem/1.15 var(--f-titre);letter-spacing:.01em}
.carte>h2{padding:16px 18px 0}
.ent{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:16px 18px 0}
.ent small{color:var(--muted);font-size:.875rem}
.corps{padding:12px 18px 18px}
.liste{list-style:none;margin:0;padding:0}
.liste>li+li{border-top:1px solid var(--line-2)}
.ligne{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;width:100%;padding:11px 18px;border:0;background:none;text-align:left}
button.ligne:hover{background:var(--surface-2)}
.ligne .t{display:block;font-weight:600;line-height:1.25}
.ligne .s{display:block;color:var(--muted);font-size:.875rem;margin-top:1px}
.vide{padding:14px 18px;color:var(--muted)}
.code{display:inline-grid;place-items:center;min-width:44px;height:40px;padding:0 6px;border-radius:10px;background:var(--chip,var(--off-bg));color:var(--chip-ink,var(--ink));font:700 1rem/1 var(--f-titre)}
.code.exam{background:var(--bad-bg);color:var(--bad)}
.code.neutre{background:var(--off-bg);color:var(--ink-2)}
.puce{display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border-radius:999px;font-size:.8125rem;font-weight:600;white-space:nowrap;background:var(--off-bg);color:var(--off)}
.puce.ok{background:var(--ok-bg);color:var(--ok)} .puce.warn{background:var(--warn-bg);color:var(--warn)} .puce.bad{background:var(--bad-bg);color:var(--bad)} .puce.info{background:var(--info-bg);color:var(--info)}
.puce.rouge{background:var(--rouge);color:#FFFFFF}

/* tuiles de chiffres */
.tuiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}
.tuile{padding:16px 18px;display:flex;flex-direction:column;gap:4px}
.tuile .lbl{color:var(--muted);font-size:.875rem;font-weight:500}
.tuile .val{font:600 2rem/1.05 var(--f-texte);letter-spacing:-.01em}
.tuile .val small{font-size:1rem;font-weight:500;color:var(--muted);margin-left:4px}
.tuile .det{color:var(--ink-2);font-size:.875rem}
button.tuile{border:1px solid var(--line);text-align:left;background:var(--surface)}
button.tuile:hover{border-color:var(--line-strong)}

/* jauges (une teinte, piste plus pâle de la même) */
.jauge{height:8px;border-radius:999px;background:var(--piste);overflow:hidden}
.jauge>span{display:block;height:100%;border-radius:999px;background:var(--serie)}
.jauge.ok>span{background:var(--ok)}

/* ---------- carte du jour (marine, la seule sombre de la page) ---------- */
.jour{background:var(--marine);color:var(--sur-marine);border-color:var(--marine)}
.jour .ent h2{color:#FFFFFF}
.jour .ent small{color:var(--sur-marine-2)}
.seance-j{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 16px;width:100%;padding:14px 18px 18px;border:0;background:none;color:inherit;text-align:left}
.seance-j+.seance-j{border-top:1px solid var(--marine-3)}
.seance-j:hover{background:var(--marine-2)}
.seance-j .heure{grid-row:span 3;display:flex;flex-direction:column;gap:2px;min-width:64px;font:700 1.75rem/1 var(--f-titre);color:#FFFFFF}
.seance-j .heure small{font:500 .875rem var(--f-texte);color:var(--sur-marine-2)}
.seance-j h3{font:700 1.75rem/1.1 var(--f-titre);color:#FFFFFF}
.seance-j h3 span{color:var(--rose)}
.seance-j .detail{color:var(--sur-marine-2)}
.seance-j .etis{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.seance-j .etis .puce{background:var(--marine-3);color:var(--sur-marine)}
.seance-j .etis .puce.rouge{background:var(--rouge);color:#FFFFFF}
.jour .rien{padding:14px 18px 20px;font:600 1.5rem/1.2 var(--f-titre);color:#FFFFFF}
.jour .rien small{display:block;margin-top:4px;font:400 1rem var(--f-texte);color:var(--sur-marine-2)}

/* ---------- semaine ---------- */
.sem{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
.sj{display:flex;flex-direction:column;gap:6px;min-width:0}
.sj>h3{display:flex;align-items:baseline;justify-content:space-between;gap:6px;padding:8px 10px;border-radius:10px;background:var(--surface-2);border-top:3px solid transparent;font:700 1rem/1.1 var(--f-titre);color:var(--ink-2)}
.sj.auj>h3{border-top-color:var(--rouge);color:var(--ink);background:var(--surface)}
.sj.passe>h3{color:var(--muted)}
.cc{display:flex;flex-direction:column;gap:2px;width:100%;padding:8px 10px;border:1px solid transparent;border-left:4px solid var(--bar,#9AA8BD);border-radius:10px;background:var(--card,#F0F3F8);text-align:left;min-width:0}
.cc:hover{border-color:var(--line-strong);border-left-color:var(--bar,#9AA8BD)}
.cc .h{font-size:.8125rem;font-weight:600;color:var(--chip-ink,var(--ink-2))}
.cc .n{font-weight:700;line-height:1.2;color:var(--ink)}
.cc .n b{color:var(--chip-ink)}
.cc .m{font-size:.8125rem;color:var(--ink-2)}
.cc.exam{--card:#FFF0F1;--bar:#E26A70;--chip-ink:#B1353F}
.cc .p{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}
.cc.annule .n{text-decoration:line-through;color:var(--muted)}
.sj .conge{padding:10px;border-radius:10px;border:1px dashed var(--line-strong);color:var(--muted);font-size:.875rem}
.sj .rien{padding:10px;color:var(--muted);font-size:.875rem}

/* ---------- contrôles de l’horaire ---------- */
.ctl{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.nav{width:40px;height:40px;display:grid;place-items:center;border:1px solid var(--line);border-radius:10px;background:var(--surface)}
.nav:hover{border-color:var(--line-strong)}
.periode{min-width:12ch;text-align:center;font:700 1.25rem/1 var(--f-titre)}
.seg{display:inline-flex;padding:3px;gap:3px;border-radius:10px;background:var(--line-2)}
.seg button{height:34px;padding:0 14px;border:0;border-radius:8px;background:none;color:var(--ink-2);font-weight:600}
.seg button[aria-pressed="true"]{background:var(--surface);color:var(--ink);box-shadow:0 1px 2px rgba(14,26,43,.12)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 16px;border:1px solid var(--line);border-radius:10px;background:var(--surface);font-weight:600}
.btn:hover{border-color:var(--line-strong)}
.btn.primaire{background:var(--rouge);border-color:var(--rouge);color:#FFFFFF}
.btn.primaire:hover{background:var(--rouge-fonce)}

/* mois */
.mois{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.mois .ent-j{padding:4px 8px;color:var(--muted);font-size:.8125rem;font-weight:600;text-transform:uppercase;letter-spacing:.04em}
.mj{min-height:92px;display:flex;flex-direction:column;gap:4px;padding:6px 8px;border:1px solid var(--line);border-radius:10px;background:var(--surface);text-align:left;min-width:0}
.mj:hover{border-color:var(--line-strong)}
.mj .d{font-weight:700;font-size:.9375rem}
.mj.hors{background:transparent;border-style:dashed;color:var(--muted)}
.mj.auj{border-color:var(--rouge);box-shadow:inset 0 3px 0 var(--rouge)}
.mj .mc{display:flex;flex-wrap:wrap;gap:4px}
.mj .mc span{padding:1px 6px;border-radius:6px;background:var(--chip);color:var(--chip-ink);font:700 .8125rem/1.3 var(--f-titre)}
.mj .mc span.exam{background:var(--bad-bg);color:var(--bad)}
.mj .cg{font-size:.75rem;color:var(--muted);line-height:1.2}

/* bulle d’information (calendrier des présences) */
.bulle{position:absolute;pointer-events:none;z-index:5;min-width:150px;padding:8px 12px;border-radius:10px;background:var(--marine);color:var(--sur-marine);box-shadow:0 10px 24px rgba(14,26,43,.25);font-size:.875rem}
.bulle strong{display:block;font-size:1.125rem;color:#FFFFFF}

/* calendrier des présences */
.cal{display:grid;grid-auto-flow:column;grid-template-rows:auto repeat(5,16px);grid-auto-columns:16px;gap:4px;padding:6px 0 4px}
.cal .mo{grid-row:1;font-size:.75rem;color:var(--muted);white-space:nowrap}
.cal .jl{font-size:.75rem;color:var(--muted);line-height:16px;width:16px}
.cal i{display:block;width:16px;height:16px;border-radius:4px;background:var(--c-nonpris);outline:none}
.cal i.P{background:var(--c-present)} .cal i.R{background:var(--c-retard)} .cal i.M{background:var(--c-motive)} .cal i.A{background:var(--c-absent)}
.cal i.cg{background:transparent;border:1px dashed var(--line-strong)}
.cal i.x{visibility:hidden}
.cal i[tabindex]:hover,.cal i[tabindex]:focus{box-shadow:0 0 0 2px var(--surface),0 0 0 4px var(--ink-2)}
.cal-wrap{overflow-x:auto;padding-bottom:4px}
.legende{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;color:var(--ink-2);font-size:.8125rem}
.legende span{display:inline-flex;align-items:center;gap:6px}
.legende i{width:12px;height:12px;border-radius:3px;display:inline-block;background:var(--c-nonpris)}
.legende i.P{background:var(--c-present)} .legende i.R{background:var(--c-retard)} .legende i.M{background:var(--c-motive)} .legende i.A{background:var(--c-absent)} .legende i.cg{background:transparent;border:1px dashed var(--line-strong)}

/* modules */
.mod-l{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(90px,140px) auto;align-items:center;gap:12px;width:100%;padding:10px 18px;border:0;background:none;text-align:left}
.mod-l:hover{background:var(--surface-2)}
.mod-l .h{font-size:.8125rem;color:var(--muted);margin-top:3px;text-align:right}

/* fiche d’identité */
.ident{display:flex;flex-direction:column;gap:14px;padding:18px}
.ident .haut{display:flex;align-items:center;gap:14px}
.ident .avatar{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:var(--marine);color:#FFFFFF;font:700 1.5rem var(--f-titre)}
.ident h2{font:700 1.625rem/1.1 var(--f-titre)}
.ident .haut p{color:var(--ink-2)}
.kv{display:grid;grid-template-columns:minmax(7rem,auto) minmax(0,1fr);gap:8px 14px;margin:0}
.kv dt{color:var(--muted);font-size:.875rem;padding-top:1px}
.kv dd{margin:0;font-weight:600;min-width:0;overflow-wrap:anywhere}
.coord span{user-select:all}

/* ---------- feuille de détail ---------- */
.voile{position:fixed;inset:0;z-index:30;background:rgba(14,26,43,.45)}
.feuille{position:fixed;z-index:31;left:50%;top:8vh;transform:translateX(-50%);width:min(620px,calc(100% - 32px));max-height:84vh;overflow-y:auto;background:var(--surface);border-radius:18px;
  padding:18px 20px 20px;box-shadow:0 24px 64px rgba(14,26,43,.3);animation:apparait .18s ease-out}
@keyframes apparait{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translateX(-50%)}}
.feuille .haut{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px}
.feuille h2{font:700 1.75rem/1.1 var(--f-titre)}
.feuille .haut p{color:var(--muted);margin-top:2px}
.fermer{width:40px;height:40px;flex:none;display:grid;place-items:center;border:0;border-radius:10px;background:var(--line-2)}
.feuille .remarque{margin-top:14px;padding:12px;border-radius:10px;background:var(--surface-2);border:1px solid var(--line);color:var(--ink-2)}
.feuille .liste{margin:12px -20px 0;border-top:1px solid var(--line-2)}
.feuille .actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.pied{color:var(--muted);font-size:.8125rem;text-align:center;padding-block:4px}
.feuille.large{width:min(880px,calc(100% - 32px))}

/* ---------- ajouts : actions de l’élève ---------- */
.sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.ic.petit{width:16px;height:16px}
a{color:var(--info);text-underline-offset:2px}
.ok-t{color:var(--ok)} .bad-t{color:var(--bad)}
.ent-act{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.voir-passes{display:none;align-items:center;justify-content:center;gap:6px;width:100%;min-height:40px;border:1px dashed var(--line-strong);border-radius:10px;background:none;color:var(--ink-2);font-weight:600}
.carte.avis{border-left:4px solid var(--warn)}
.corps-p{padding:6px 18px 0;color:var(--ink-2)}
.sous-t{margin-top:18px;margin-bottom:6px;font:700 1.125rem/1.2 var(--f-titre);letter-spacing:.01em}
.lbl-champ{display:block;font-weight:600;margin-bottom:6px}
.sel{height:40px;max-width:100%;padding:0 10px;border:1px solid var(--line-strong);border-radius:10px;background:var(--surface);color:var(--ink);font:inherit}
/* signature d’une évaluation */
.resume{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
.etapes{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.etapes li{display:flex;align-items:flex-start;gap:10px}
.etapes li .ic{margin-top:3px}
.etapes .fait .ic{color:var(--ok)} .etapes .manque .ic{color:var(--bad)} .etapes .manque{font-weight:600}
.confirm{display:flex;align-items:center;gap:8px;margin-top:14px;padding:12px;border-radius:10px;background:var(--ok-bg);color:var(--ok);font-weight:600}
/* présence par code */
.code-in{width:min(100%,12ch);height:52px;padding:0 12px;border:1px solid var(--line-strong);border-radius:10px;background:var(--surface);color:var(--ink);font:700 1.5rem/1 var(--f-titre);letter-spacing:.18em;text-transform:uppercase}
.code-in[aria-invalid="true"]{border-color:var(--bad)}
.aide{margin-top:8px;color:var(--ink-2);font-size:.9375rem}
.erreur{margin-top:8px;color:var(--bad);font-weight:600}
.note-demo{margin-top:10px;color:var(--muted);font-size:.8125rem}
/* examen blanc */
.q-tete{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 12px;color:var(--ink-2)}
.chrono{font:700 1.375rem/1 var(--f-titre);color:var(--ink)}
.chrono.urgent{color:var(--bad)}
.qf{margin:12px 0 0;padding:0;border:0;min-width:0}
.qf legend,.q-txt{padding:0;margin:12px 0;font-weight:600;font-size:1.125rem;line-height:1.35}
.qf legend{margin-top:0}
.opt{display:grid;grid-template-columns:auto auto minmax(0,1fr);align-items:center;gap:10px;padding:11px 12px;border:1px solid var(--line);border-radius:12px;cursor:pointer}
.opt+.opt{margin-top:8px}
.opt:hover{border-color:var(--line-strong)}
.opt:has(input:checked){border-color:var(--serie);background:#EEF3FA;box-shadow:inset 0 0 0 1px var(--serie)}
.opt input{width:18px;height:18px;margin:0;accent-color:var(--serie)}
.opt b,.rep b{font:700 1.0625rem/1 var(--f-titre);color:var(--ink-2)}
.q-nav{display:flex;justify-content:space-between;gap:8px;margin-top:14px}
.points{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}
.points button{width:36px;height:36px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink-2);font-weight:600;font-size:.875rem}
.points button.fait{background:var(--piste);border-color:var(--piste);color:var(--ink)}
.points button[aria-current="step"]{border:2px solid var(--ink);color:var(--ink)}
.q-fin{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:16px;padding-top:14px;border-top:1px solid var(--line-2)}
.q-fin p{flex:1 1 100%}
.q-fin .actions{margin-top:0}
.score{font-size:1.125rem}
.score b{font:700 2rem/1 var(--f-titre)}
.cor{list-style:none;margin:12px 0 0;padding:0}
.cor li{display:flex;gap:10px;padding:10px 0;border-top:1px solid var(--line-2)}
.cor li .ic{margin-top:3px}
.cor li.bon .ic{color:var(--ok)} .cor li.mauvais .ic{color:var(--bad)}
.cor .s{color:var(--ink-2);font-size:.9375rem;margin-top:2px}
/* s’entraîner */
.reps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.rep{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;width:100%;padding:11px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);text-align:left}
.rep:hover:not(:disabled){border-color:var(--line-strong)}
.rep:disabled{cursor:default;color:var(--ink);opacity:1}
.rep.bonne{border-color:var(--ok);background:var(--ok-bg)} .rep.bonne .ic{color:var(--ok)}
.rep.mauvaise{border-color:var(--bad);background:var(--bad-bg)} .rep.mauvaise .ic{color:var(--bad)}
.retour-q{margin-top:12px;padding:12px;border-radius:10px;background:var(--surface-2);border:1px solid var(--line)}
.retour-q.bon b{color:var(--ok)} .retour-q.mauvais b{color:var(--bad)}
.retour-q p+p{margin-top:4px;color:var(--ink-2)}
/* annonces */
.ann{padding:12px 18px}
.ann .tt{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}
.ann p{margin-top:4px;color:var(--ink-2)}
.ann small{display:block;margin-top:4px;color:var(--muted);font-size:.8125rem}
/* raccourcis de Moi (téléphone) */
.raccourcis{display:none;flex-wrap:wrap;gap:6px}
.raccourcis button{height:36px;padding:0 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface);color:var(--ink-2);font-weight:600;font-size:.875rem}
[id^="moi-"]{scroll-margin-top:12px}
/* tableaux : relevé, horaire à imprimer */
.tab-wrap{overflow-x:auto;margin-top:6px}
.tab{width:100%;border-collapse:collapse;font-size:.875rem}
.tab th,.tab td{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
.tab thead th{color:var(--muted);font-weight:600;font-size:.8125rem;white-space:nowrap}
.tab tbody th{font-weight:600}
.tab .num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.tab tfoot th,.tab tfoot td{border-bottom:0;border-top:2px solid var(--line-strong)}
.remis{margin-top:16px;color:var(--ink-2);font-size:.875rem}
.note-impr{margin-top:10px;color:var(--muted);font-size:.8125rem}

/* ---------- Examens : comme l’accueil (cartes de couleur à faire, prochains examens en colonnes, résultats, s’entraîner) ---------- */
.grille.examens{align-items:stretch}
.examens .liste{margin-top:8px}
.rien-a{color:var(--muted)}
.txt{color:var(--ink-2)}
.ent-act small{margin-right:6px}
/* à faire : une carte par chose, ambre pour un examen blanc, rouge pâle pour une reprise */
.ta-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}
.ta{display:flex;flex-direction:column;gap:3px;min-width:0;padding:12px 14px 14px;border-left:4px solid var(--bar);border-radius:10px;background:var(--card)}
.ta.blanc{--card:#FFF6E6;--bar:#E5A84B;--chip-ink:#995D12}
.ta.grille,.ta.reprise{--card:#FFF0F1;--bar:#E26A70;--chip-ink:#B1353F}
.ta .h{font-size:.8125rem;font-weight:600;color:var(--chip-ink)}
.ta .n{font-weight:700;line-height:1.25}
.ta .m{font-size:.875rem;color:var(--ink-2)}
.ta .m.proche{color:var(--bad);font-weight:600}
.ta .b{margin-top:auto;padding-top:10px}
/* prochains examens : les colonnes de la semaine, le premier marqué en rouge */
.sem.ex4{grid-template-columns:repeat(4,minmax(0,1fr))}
.sem.ex4 .sj>.cc{flex:1}
.sj>h3 .dans-c{font:500 .8125rem/1.2 var(--f-texte);color:var(--muted)}
.sj.premier>h3{border-top-color:var(--rouge);color:var(--ink);background:var(--surface)}
.sj.premier>h3 .dans-c{color:var(--bad);font-weight:600}
/* derniers résultats */
.ra-l{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;padding:10px 18px}
.ra-t{min-width:0}
.ra-t .t{display:block;font-weight:600;line-height:1.25}
.ra-t .s{display:block;margin-top:1px;color:var(--muted);font-size:.875rem}
.ra-v{display:flex;align-items:center;gap:12px}
.ra-v b{min-width:3.25rem;font-size:1.0625rem;text-align:right}
/* s’entraîner : le menu en pleine largeur, Commencer dessous, en bas de la carte */
.entr{display:flex;flex-direction:column}
.entr .corps{display:flex;flex-direction:column;gap:14px;flex:1}
.entr-champ{margin-top:auto}
.entr-row{display:flex;flex-wrap:wrap;gap:8px}
.entr-row .sel{flex:1 1 100%;min-width:0}
.faits{border-top:1px solid var(--line-2)}
.faits .sous-t{margin:0;padding:14px 18px 0}
.fait-l{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;padding:12px 18px}
.fait-t{flex:1 1 220px;min-width:0}
.fait-t .t{display:block;font-weight:600;line-height:1.3}
.fait-t .s{display:block;margin-top:2px;color:var(--ink-2);font-size:.9375rem}
/* fenêtre « Mes résultats » */
.re-l{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:16px;padding:12px 20px}
.re-t{min-width:0}
.re-t .t{display:block;font-weight:600;line-height:1.3}
.re-t .s{display:block;margin-top:2px;color:var(--muted);font-size:.875rem}
.re-v{display:flex;align-items:center;gap:14px}
.re-v b{min-width:3.5rem;font-size:1.125rem;text-align:right}
.re-v .puce{min-width:4.75rem;justify-content:center}

@media (max-width:1100px){.sem.ex4{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:760px){
  .sem.ex4{grid-template-columns:minmax(0,1fr)}
  .sem.ex4>.sj:nth-child(n+4){display:none}
  .ra-v,.re-v{flex-direction:column;align-items:flex-end;gap:4px}
  .ra-v b,.re-v b{min-width:0}
}

/* ---------- sur le site : aperçu de l’administration, déconnexion, photo ---------- */
.apercu{margin:0 calc(-1 * max(16px,env(safe-area-inset-right,0px))) 0 calc(-1 * max(16px,env(safe-area-inset-left,0px)));
  padding:8px calc(max(16px,env(safe-area-inset-right,0px)) + var(--gout)) 8px calc(max(16px,env(safe-area-inset-left,0px)) + var(--gout));background:var(--ambre-fond);border-bottom:1px solid var(--ambre-ligne)}
.apercu-in{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.apercu-t{font-weight:700;color:var(--warn)}
.apercu-l .sel{min-width:min(100%,260px)}
.apercu-r{display:flex;flex-wrap:wrap;gap:8px;margin-left:auto}
.apercu .btn{min-height:36px}
.sortir{width:40px;height:40px;display:grid;place-items:center;border:1px solid var(--marine-3);border-radius:10px;background:none;color:var(--sur-marine)}
.sortir:hover{background:var(--marine-2);color:#FFFFFF}
.bandeau :focus-visible{outline-color:#FFFFFF}
.qui img.av{object-fit:cover;background:var(--marine-3)}
.ident img.avatar{object-fit:cover}
.grille+.grille{margin-top:18px}
.mt8{margin-top:8px} .mb8{margin-bottom:8px} .mt0{margin-top:0}
.pile{display:flex;flex-direction:column;gap:18px;min-width:0}
.pied.gauche{text-align:left;margin-top:10px}
.bord-h{border-top:1px solid var(--line-2)}
.pre{white-space:pre-line}
.nw{white-space:nowrap}
.mod-t{min-width:0}
.mod-t .t{display:block;font-weight:600;line-height:1.25}
.mod-t .s{display:block;color:var(--muted);font-size:.875rem}
.mod-l .h{display:block}
.tuiles.t3{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:14px}
.tuiles.t3 .tuile{padding:0}
@media (max-width:760px){.marque-e{display:none}.apercu-r{margin-left:0}}

/* ---------- moyen et téléphone ---------- */
@media (max-width:1100px){.tuiles{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:900px){
  .grille>*{grid-column:span 12}
  .sem{grid-template-columns:minmax(0,1fr)}
  .sem:not(.montre) .sj.passe{display:none}
  .voir-passes{display:flex}
  .raccourcis{display:flex}
  .mois{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
  .mj{min-height:64px;padding:4px 5px}
  .mj .cg{display:none}
}
@media (max-width:760px){
  .qui .date,.qui .nom{display:none}
  .onglets{position:fixed;left:0;right:0;bottom:0;z-index:20;display:grid;grid-template-columns:repeat(5,1fr);gap:2px;
    padding:6px max(6px,env(safe-area-inset-right,0px)) calc(6px + env(safe-area-inset-bottom,0px)) max(6px,env(safe-area-inset-left,0px));background:var(--marine);border-top:1px solid var(--marine-3)}
  .onglets button{flex-direction:column;justify-content:center;gap:3px;height:56px;padding:0 2px;font-size:.75rem}
  .onglets button .ic{width:22px;height:22px}
  .onglets .pastille{position:absolute;top:3px;left:calc(50% + 5px);min-width:19px;height:19px;padding:0 5px;font-size:.75rem;box-shadow:0 0 0 2px var(--marine)}
  .onglets button[aria-current="page"] .pastille{box-shadow:0 0 0 2px var(--rouge)}
  .feuille.large{width:auto}
  .ligne.action{grid-template-columns:auto minmax(0,1fr)}
  .ligne.action>.btn{grid-column:2;justify-self:start}
  .ident .kv{grid-template-columns:minmax(0,1fr);gap:2px}
  .ident .kv dd+dt{margin-top:8px}
  .titre h1{font-size:1.875rem}
  .tuile .val{font-size:1.625rem}
  .mod-l{grid-template-columns:auto minmax(0,1fr) auto}
  .mod-l .mj2{grid-column:2/-1;grid-row:2}
  .mod-l .puce{grid-column:3;grid-row:1}
  .feuille{top:auto;bottom:0;left:0;right:0;transform:none;width:auto;max-height:88vh;border-radius:20px 20px 0 0;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px));animation:monte .2s ease-out}
  @keyframes monte{from{opacity:.6;transform:translateY(24px)}to{opacity:1;transform:none}}
}
/* condition physique (courbe et valeurs) et photos des évaluations */
.ligne.ph-l{grid-template-columns:minmax(0,1fr) auto}
.ligne.ph-l .ph-c{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:flex-start;gap:6px 16px}
.ph-spark{color:var(--marine);flex:none;max-width:100%;height:auto}
.ph-det summary{cursor:pointer;color:var(--muted);font-size:.875rem}
.ph-det table{border-collapse:collapse;margin-top:4px;font-size:.875rem}
.ph-det th,.ph-det td{padding:2px 10px 2px 0;text-align:left}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ph-vign{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.vign{padding:0;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:var(--card);width:88px;height:88px}
.vign img{display:block;width:100%;height:100%;object-fit:cover}
.photo-grande{display:block;max-width:100%;max-height:70vh;margin:0 auto;border-radius:8px}
@media (min-width:761px){.ee{padding-bottom:40px}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
/* impression : seulement le contenu de la fenêtre (relevé, horaire de la semaine) */
@media print{
  .ee{background:#FFFFFF;padding:0;min-height:0}
  .ee>*:not(#feuille){display:none!important}
  .feuille{position:static;transform:none;width:auto!important;max-height:none;overflow:visible;box-shadow:none;border-radius:0;padding:0;animation:none}
  .feuille .fermer,.feuille .actions,.feuille .note-impr{display:none!important}
  .tab-wrap{overflow:visible}
  .tab{font-size:10pt}
  .tab tr{break-inside:avoid}
}
`;
