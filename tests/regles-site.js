/* Les accès du site lui-même, joués contre firestore.rules par outils/tester-regles.js */
module.exports={
  semis:{'presences-eleves/el-119-01':{j:{}},'presences-eleves/el-119-02':{j:{}},'presences/p-1':{statuts:{}},'dossiers-personnel/e-proy':{telephone:'1'},'comptes/u-autre':{role:'student',ref:'el-119-02'},'candidatures/x':{enseignant:'e-mleduc',statut:'attente'}},
  cas:[
    {nom:'un élève lit l’horaire',qui:'eleve',op:'list',chemin:'cours',permis:true},
    {nom:'un élève ne lit pas la liste des élèves',qui:'eleve',op:'list',chemin:'eleves',permis:false},
    {nom:'un élève lit ses présences',qui:'eleve',op:'get',chemin:'presences-eleves/el-119-01',permis:true},
    {nom:'un élève ne lit pas celles d’un autre',qui:'eleve',op:'get',chemin:'presences-eleves/el-119-02',permis:false},
    {nom:'un élève retiré perd l’accès',qui:'exeleve',op:'list',chemin:'cours',permis:false},
    {nom:'un élève ne devient pas administrateur',qui:'eleve',op:'set',chemin:'comptes/u-eleve',data:{role:'admin',ref:''},permis:false},
    {nom:'un enseignant lit les présences',qui:'enseignant',op:'get',chemin:'presences/p-1',permis:true},
    {nom:'un enseignant ne lit pas les dossiers du personnel',qui:'enseignant',op:'get',chemin:'dossiers-personnel/e-proy',permis:false},
    {nom:'un enseignant ne retire pas la candidature d’un collègue',qui:'enseignant',op:'delete',chemin:'candidatures/x',permis:false},
    {nom:'l’administration modifie l’horaire',qui:'admin',op:'set',chemin:'cours/c1',data:{titre:'X'},permis:true},
    {nom:'sans connexion, pas d’horaire',qui:'personne',op:'list',chemin:'cours',permis:false}
  ]};
