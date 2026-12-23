# Écrire un module

Un module est un dossier à côté de `site-horaire`. Le site ne le connaît que par `addOption`. On ne modifie jamais `site-horaire` pour un module.

```
<nom>/PLAN.md                 ce qu’il fait
<nom>/src/NN-nom.js, .css     le code et les styles, dans l’ordre des numéros
<nom>/en.json                 { "Texte français": "English text" }, avec @N (nombre) et @T (texte)
<nom>/regles.rules            les règles de ses collections (des blocs « match /x/{id} { … } », sans service ni databases)
<nom>/tests/pages.js          la liste des pages de test ; tests/steps-*.js : les vérifications
<nom>/tests/regles-test.js    les accès permis et refusés, joués contre les vraies règles
```

- Tester : `node outils/tester-module.js ../<nom>` (rien ne change dans le site). Un exemple complet : `tests/temoin/`.
- Mettre dans le site : `node outils/options.js <nom> on`, puis publier `regles-completes.rules` dans la console Firebase. Enlever : `off`.
- Tout le code partage une seule portée. Un nom de premier niveau porte le préfixe du module (`fl…` pour flotte). Un nom déjà pris est refusé.
- Un module n’appelle un autre module que par `opt('autre')`, et prévoit son absence : `const c=opt('compta');if(c&&c.addInvoice) …`.

## Ce que `addOption(nom, { … })` accepte

Tout est facultatif. Une prise qui plante est signalée une fois et le site continue.

### Page et menu
| Prise | Rôle |
| --- | --- |
| `page()` | rend le HTML de la page `nom` ; le premier `.toolbar` monte dans la barre du titre |
| `titre:['Titre','Phrase']` | titre et description |
| `nav:{ admin:{…}, teacher:{…} }` | entrée du menu, par rôle : `lbl`, `ic`, puis `apres:'modules'`, ou `sec:'Gestion'` (section, créée au besoin), ou `avec:'eleves'` (un onglet de cette entrée) ; `todo()` : la pastille |
| `hidden(role)` | vrai : l’entrée est masquée pour ce rôle |
| `sub:{ lbl, key, id, tabs:()=>[{k,l,i,sec,n,bad,nt}] }` | sections dans le menu de gauche ; la section ouverte est `S.pg[key]` ; un bouton y mène avec `data-act="pg-set" data-k="<key>" data-v="<k>"` |
| `vues:true`, `filtres:true` | le choix Liste, Cartes, Compact ; les vues enregistrées |
| `icones:{ nom:'<path…>' }` | icônes (24 × 24, trait), aussi dans l’espace élève |

### Données
| Prise | Rôle |
| --- | --- |
| `donnees:{ cle:[] }` | valeurs de départ dans `S.data` |
| `cols:[{ col, cle, lbl, cat, prive, lent, eleve, sauve }]` | **chaque** collection. `cle` : sa place dans `S.data` (la cloche et les exemples la suivent). `lbl` : son nom dans la sauvegarde. `cat` : catégorie de l’Historique (`JR_CAT`, ou une nouvelle par `histo:{ cat:['ok','Libellé'] }`). `prive:true` : l’Historique ne garde jamais son contenu. `lent:true` : écritures fréquentes. `eleve` : le champ qui porte l’élève, ou `'id'` ; sert à « Exporter mon dossier » (Loi 25). `sauve:false` : hors de la sauvegarde |
| `listen()` | appelé une fois, quand la base est là |
| `render()` | appelé à chaque affichage ; c’est là qu’on met `ecouteMoi` |
| `mine()` | comme `render`, pour l’enseignant et l’élève seulement |

`ecoute(col, cle, q=>q.where(…))` lit une collection dans `S.data[cle]`. `ecouteMoi(col, cle, { enseignant:true|false|'champ', eleve:'champ'|false })` lit ce que le compte a le droit de lire et suit les changements de compte. Une requête doit demander seulement ce que la règle permet, sinon toute la lecture est refusée.

Écrire : `write(()=>col('x').doc(id).update({…}),'Message')` ou `runAll([…],'Message')`. `update()` fusionne ; `null` retire une clé. `upsert(ref, partie, tout)` crée au besoin.

### Gestes et fenêtres
| Prise | Rôle |
| --- | --- |
| `click(act,b,e)` | un bouton `data-act="…"`. **Rend `true` si l’action est à lui**, comme les trois suivantes |
| `submit(form,f)` | un `<form data-form="…">` |
| `input(t)`, `change(t)` | un champ ; `input` n’est pas asynchrone |
| `drawers:{ sorte:d=>html }`, `shapes:{ sorte:['center',600] }` | fenêtres ouvertes par `openDrawer({kind:'sorte',…})` ; formes : `side`, `center`, `sheet`, `bottom`, `pop` |
| `sale(d)`, `enregistre(d)` | saisie non enregistrée : `d.confirmClose` devient vrai, le pied de la fenêtre montre `closeAsk('…')` ; `enregistre` rend `true` |
| `closeDrawer(d)` | la fenêtre se ferme |

### Ailleurs dans le site
| Prise | Rôle |
| --- | --- |
| `notifs(D,jour,qui)` | liste `{ id, t, tone:'bad'\|'warn'\|'info'\|'ok', title, text, go }` ; `go` : `{k:'nav',page,tab}`, `{k:'fiche',page:'eleves',id,tab}` ou `{k:'sess',key,date}` |
| `search(add,role,admin)`, `actions(A,role)` | Ctrl+K : `add(groupe,texte,sous-texte,()=>…)`, `A(texte,sous-texte,()=>…)` |
| `ficheEleve(e)`, `fichePersonnel(p)` | onglets de fiche : `[{ k, l, html:()=>… }]` |
| `profileStudent(e)`, `profileTeacher(id)` | panneaux de Mon profil |
| `reglages:{ k, l, i, html:peut=>… }` | une section de Paramètres, avec son propre formulaire |
| `notifsOpt`, `permsOpt`, `permsElOpt`, `listes` | lignes ajoutées à `NF_OPT`, `PERM_OPT`, `PERM_EL`, `LISTES` ; on les lit avec `nfOn(k)`, `permOn(k)` |
| `roles:{ service:{ lbl, pluriel, chip, acces, espace, champ, choisir, fiches(), nav, page, profil(P) } }` | un rôle de plus dans les comptes |
| `retire(sorte,id)` | un `'eleve'` ou un membre du `'personnel'` vient d’être supprimé |
| `confidentialite()` | lignes de la page Confidentialité : `[['Équipement','matériel prêté et tailles.'], …]` |
| `cloture:{ collection:{ fait:'retirer'\|'copier'\|'avec-eleve'\|'garder' } }` | ce que le module Archives fait à la fin de l’année. En plus, par collection : `filtre(doc)` (faux : le document reste), `avant()` (phrases : ce qu’il faut régler), `apres(contenu, annee)` (une fois l’archive écrite, avant de retirer les élèves ; refaire l’étape ne double rien) |

### Dans l’horaire
| Prise | Rôle |
| --- | --- |
| `seance(s)` | un panneau dans la fenêtre d’une séance (administration, enseignant, présences) |
| `resources()` | locaux ou équipements réservables : `{ id, nom, type:'local'\|'equip' }` |
| `occupe(date)` | `{ ress:[ids], ens:[ids], debut:'09:00', fin:'12:00', libelle, etat }` ; seul `etat:'confirmee'` (ou sans état) bloque. Marche aussi la fin de semaine |
| `indispo(ressource,date)` | une raison (« hors service »), ou `''` |
| `peutEnseigner(enseignant,seance)` | un avertissement, ou `''` ; n’empêche rien |
| `suit:[{ col, cle:'seance' }]` | documents qui suivent une séance déplacée : ils portent `seance` (la clé), `cours` et `date` |
| `fige(cle)` | vrai : le générateur ne remplace pas cette séance |

`ressPris(ressource,date,debut,fin,sauf)` rend tout ce qui prend un local ou un équipement à ce moment ; une liste vide : il est libre. Ces prises sont appelées souvent : elles lisent `S.data`, sans calcul long.

### Espace élève (`eleve:{ … }`)
L’espace élève est à part (Shadow DOM) : `data-act` n’y marche pas. Chaque fonction reçoit `X`, ses outils : `X.D()` (les données, dont `ext.<nom>`), `X.AUJ()`, `X.esc`, `X.ic`, `X.$`, `X.haut(titre,sous)`, `X.ouvrirFeuille(html,cible,large)`, `X.fermerFeuille()`, `X.peutAgir()` (faux en aperçu), `X.pasIci()`, `X.rendre()`, `X.allerA(onglet)`.

`css` ; `donnees(eleve)` (seulement ce que l’élève peut lire ; la page se redessine quand elles changent) ; `bandeau(X)`, `accueil(X)` (des `<section class="carte s6">`), `seance(X,s)`, `module(X,code)` ; `moi(X)` rend `{ id, lbl, html }` ; `vues:[{ k, l, ic, html(X), pastille(X) }]` ajoute un onglet (le même `k` se partage ; `formation` pour ce qui touche les apprentissages) ; `clic(X,d,bouton)`, `submit(X,form)`, `input(X,champ)`, `change(X,champ)` rendent `true` s’ils ont traité le geste ; `maj(X)` après chaque affichage ; `reset(X)` quand l’élève change. Styles de formulaire déjà là : `x-form`, `x-seg`, `x-zone`, `x-compte`.

## Fonctions communes utiles
`esc`, `pl(n,'un','des')`, `iso`, `parse`, `todayISO`, `addDays`, `longDate`, `shortDate`, `dayLabel`, `byId`, `groups`, `studentsOf`, `teachers`, `staff`, `gName`, `tName`, `cfg`, `configDoc`, `saveConfig`, `genId`, `dTop`, `emptyBox`, `icon`, `dis`, `xRow`, `xList`, `openFiche`, `goPage`, `printDoc`, `saveFile`, `csvText`, `logEv`, `toast`, `svcList`, `svcOf`, `foMe`, `foId`, `foClock`, `foSlug`, `sstOpts`, `sstOptsS`. Lire leur définition avant de s’en servir.
