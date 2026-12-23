/* Cas d’accès, joués contre les vraies règles par outils/tester-regles.js */
module.exports={
  semis:{'temoin/t-1':{eleve:'el-119-01',nom:'Un'},'temoin/t-2':{eleve:'el-119-02',nom:'Deux'},'temoin-prive/p-1':{nom:'Secret'}},
  cas:[
    {nom:'un élève lit son témoin',qui:'eleve',op:'get',chemin:'temoin/t-1',permis:true},
    {nom:'un élève ne lit pas le témoin d’un autre',qui:'eleve',op:'get',chemin:'temoin/t-2',permis:false},
    {nom:'un élève cherche les siens',qui:'eleve',op:'list',chemin:'temoin',ou:['eleve','==','el-119-01'],permis:true},
    {nom:'un élève ne liste pas tout',qui:'eleve',op:'list',chemin:'temoin',permis:false},
    {nom:'un enseignant n’écrit pas',qui:'enseignant',op:'set',chemin:'temoin/t-3',data:{nom:'Trois'},permis:false},
    {nom:'l’administration écrit',qui:'admin',op:'set',chemin:'temoin/t-3',data:{nom:'Trois'},permis:true},
    {nom:'sans connexion, rien',qui:'personne',op:'get',chemin:'temoin/t-1',permis:false},
    {nom:'un enseignant ne lit pas la collection privée',qui:'enseignant',op:'get',chemin:'temoin-prive/p-1',permis:false}
  ]};
