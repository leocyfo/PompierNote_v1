/* Les pages de test du module : node outils/tester-module.js tests/temoin */
module.exports=[
  {nom:'admin',etapes:'steps-admin.js',plus:[{path:'temoin/t-1',data:{nom:'Alpha',eleve:'el-119-01'}}]},
  {nom:'eleve',etapes:'steps-eleve.js',plus:[{path:'temoin/t-1',data:{nom:'Alpha',eleve:'el-119-01'}}],compte:{id:'u9',role:'student',ref:'el-119-01'},refuse:['eleves','presences','comptes']}
];
