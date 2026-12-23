/* Sans module : le site est celui d’avant */
ok('sans module : aucune option',OPTIONS.length===0&&optAll().length===0);
ok('sans module : menu inchangé',NAV.admin.map(n=>n[0]).join()==='accueil,calendar,affectations,classes,eleves,modules,comptes,historique,params,nouveautes'&&NAV.teacher.map(n=>n[0]).join()==='accueil,calendar,mescours,examens,profil'&&NAV.student.map(n=>n[0]).join()==='accueil,calendar,examens,profil',NAV.admin.map(n=>n[0]).join());
ok('sans module : collections de la sauvegarde',SG_COLS.length===19&&!SG_COLS.some(x=>x[2]),SG_COLS.length);
ok('sans module : trois rôles',ROLES.join()==='admin,teacher,student'&&visibleRoles().join()==='admin,teacher,student');
ok('sans module : locaux du réglage seulement',ressCat().length===(S.data.config.ressources||[]).length);
ok('sans module : la recherche n’offre pas de page absente',!cmdkItems().some(x=>/Formation|examen blanc|S’entraîner/.test(x.label+x.sub)),cmdkItems().filter(x=>/Formation/.test(x.sub)).map(x=>x.label).join());
S.role='student';render();await wait(150);
ok('sans module : trois onglets dans l’espace élève',eqq('#onglets button').length===3);
