# PompierNote

PompierNote est la version 2 de Caserne-École, le site de l’horaire de l’Académie des pompiers. Il gère le calendrier des classes, les modules et les cours, l’affectation des enseignants, les présences, le calendrier scolaire, les comptes et les profils. Trois rôles : **Administrateur**, **Enseignant**, **Élève**.

Le détail de chaque fonction et de chaque collection est dans le code, sous `src/js/` (un fichier par sujet). Avant de modifier une fonction, cherchez la partie utile dans ce README.

## Le site

- **`index.html`** : le site, avec connexion par courriel et mot de passe. Pour avoir un compte, on clique **Demander un compte** ; l’administration approuve la demande dans le menu **Comptes**, en choisissant le rôle et la fiche de la personne.
- **`demo.html`** : la démo, avec le même écran de connexion et le mot de passe `demo123`. Comptes : `admin@demo.ca` (Administrateur), `marie.leduc@demo.ca` (Enseignante), `alexandre.beaulieu@demo.ca` (Élève) et `vincent.tremblay@demo.ca` (instructeur). `service.stjerome@demo.ca` (service incendie) est aussi dans la démo, le rôle `service` restant dans le code.
- Les comptes et les données de la démo restent dans le navigateur de chaque visiteur ; **Réinitialiser la démo** remet tout à zéro. Quand une nouvelle version change les données d’exemple (`tests/seed-academy.json`), la démo repart de ces données au chargement suivant.

Tant que Firebase n’est pas configuré (`config.js` vide), `index.html` renvoie vers la démo. La première installation (écran **Première installation**) crée le compte de l’administration.

## Rôles

- **Administrateur** : l’horaire complet (calendrier, classes, modules, affectations), les élèves et le personnel, les comptes, les paramètres et l’historique.
- **Enseignant** : **Mon horaire**, ses disponibilités, **Mes séances** (séances à pourvoir, candidatures, séances attribuées et données, demandes de remplacement) et les présences de ses classes.
- **Élève** : son espace, fait à part du reste du site (`src/js/27-eleve.js`) : trois onglets, **Accueil**, **Horaire** (semaine, à imprimer) et **Moi** (présences, documents, données personnelles). Le compte élève ne lit que ses propres données.

## Vocabulaire

- **Module** : une unité du programme (M7 Autopompe), avec son numéro (unique), son nom, ses heures de théorie et de pratique et son chargé de cours.
- **Cours** : ce qui compose un module (7.1, 7.2…). Un cours a un numéro, un type (théorie, pratique, simulation, visite, stage) et un nombre d’enseignants requis. Il vaut pour toutes les classes.
- **Examen** : un examen du module, théorique ou pratique, avec son nom. Il vaut aussi pour toutes les classes.
- **Séance** : un cours ou un examen donné à une classe, à une date (avant-midi, après-midi ou toute la journée). Une séance peut couvrir plusieurs cours (8.1 et 8.2).
- **Activité** : une journée qui n’appartient à aucun module (Accueil, Graduation). Aucun enseignant n’est requis par défaut.
- **Chargé de cours** : l’enseignant d’un module. Il donne ses séances à toutes les classes.
- **Enseignant principal** : le responsable d’une classe.
- **Instructeur** : une fonction du personnel, pour un enseignant à la journée, qui postule aux séances.

On ajoute une séance avec le même formulaire partout (calendrier, classe, module) : on coche les cours ou l’examen du module qu’elle donne.

Règles : le numéro d’un module est unique, et un cours ou un examen n’a qu’une fois son numéro ou son nom dans son module ; un module qui a des cours ne peut pas être supprimé ; un cours ou un examen déjà à l’horaire d’une classe ne peut pas être retiré du module. Une école sans modules garde l’ancien fonctionnement (un cours et ses périodes de la semaine) et le mot « cours ».

## L’horaire

- **Calendrier** : la semaine, le mois ou la journée, par classe, par enseignant ou par élève. Le tableau de la semaine et les pages de l’horaire sont dans `src/js/05-horaire-rendu.js` et `src/js/06-horaire-pages.js`.
- **Couleurs** : la couleur d’une séance est celle de son module, partout (`sessTone`) ; un examen est toujours rouge, une activité prend la couleur de son type. Le type d’un cours s’écrit dans l’étiquette.
- **Détaillé ou Compact** : la densité de l’horaire se choisit dans sa barre (touches + et −). Sur téléphone, les choix d’affichage et les filtres se replient sous un bouton (`fltBtn`, classe `ctl-x`).
- **Classes** (administration) : chaque classe a ses séances, ses activités et ses réglages. L’onglet **Modules** d’une classe peut copier l’horaire d’une autre classe à partir d’une date, en sautant les fins de semaine et les congés (`src/js/16-import.js`).
- **Générer l’horaire** (Classes, administration) : le site propose l’horaire d’une ou de plusieurs classes à partir d’une date, montre un aperçu (séances, heures placées et visées, cours impossibles à placer avec la raison) et n’écrit qu’après **Enregistrer**. Par défaut il ajoute seulement ce qui manque ; « Refaire » remplace les séances à venir des modules cochés, sauf celles qui sont passées, qui ont des présences ou qui sont verrouillées (`cours/<id>.seances.<id>.verrou`, bouton dans la fenêtre de la séance). Le moteur, sans page ni base, est dans `src/js/16-generateur.js` (règle des durées : `geDurees`) ; la page est dans `src/js/16-generateur-page.js`. Une candidature `retire` avec `auto: true` écarte le chargé du module d’une séance générée qu’un autre donne, sans avis dans sa cloche.
- **Calendrier scolaire** (Paramètres → Année scolaire) : dates de l’année, congés et réglages de l’école.
- **Locaux et équipements** : la liste (salles, camions, tour, bassin) se tient dans Paramètres. Deux séances au même moment qui veulent le même local ou équipement sont en conflit, sauf si c’est le même module (`src/js/15-locaux-equipements.js`).
- **Présences** : une séance est « en retard » seulement une fois finie (`attInfo().due`). La feuille de présences d’une séance (`src/js/10-presences.js`), à imprimer, et la présence par code QR (`src/js/14-presence-qr.js`).

Données : `groupes` (classes), `cours` (une fiche par classe et par module), `enseignants`, `eleves`, `presences`, `config/ecole` (modules et cours dans `competences`, locaux dans `ressources`). L’identifiant d’une séance ne change jamais : les présences et les candidatures s’y rattachent. Leur clé contient aussi la date (`cours_séance_date`) : quand une séance est déplacée ou échangée, elles la suivent (`src/js/25-deplacements.js`), et la séance garde `modif` (`le`, `quoi`, `de`), ce qu’elle était avant. Chaque séance s’écrit à part (`update` qui fusionne), pour que deux personnes ne s’écrasent pas.

## Modules et affectation des enseignants

- **Modules** (administration) : le catalogue du programme. La fiche d’un module a quatre onglets : *Cours* (numéro, type, enseignants requis), *Examens* (type, nom), *Séances* (les dates, classe par classe) et *Réglages* (nom, heures, chargé de cours).
- **Enseignants requis** : le nombre se règle sur chaque cours du module et vaut pour toutes les classes. Pour un examen ou une activité, le nombre se règle dans la fenêtre de la séance.
- **Enseignants** : *Disponibilités* (jour par jour, ou une semaine type appliquée jusqu’à la fin de l’année ; heures maximales par semaine) et *Mes séances* (séances à pourvoir selon leurs disponibilités et leurs compétences, candidatures en attente, séances attribuées, séances données, demande de remplacement).
- **Affectations** (administration) : séances à combler, candidatures à approuver ou refuser, demandes de remplacement, et pour chaque séance le nombre d’enseignants attribués sur le nombre requis. Les compétences de chaque enseignant se cochent dans son dossier (Personnel). **Disponibilités et charge** montre qui n’a pas répondu pour les 30 prochains jours, les heures prévues par semaine et les dépassements du maximum. Les propositions écartent les enseignants non disponibles ou qui dépasseraient leur maximum ; l’attribution à la main avertit seulement (`src/js/12-dispos-type.js`).

Données : `candidatures/<séance__enseignant>` (statut `attente`, `approuve`, `refuse` ou `retire`), `remplacements/<séance__enseignant>`, `disponibilites/<enseignant>` (`jours` : `J`, `AM`, `PM` ou `N` pour non disponible, absent si l’enseignant n’a pas répondu ; `maxH` : heures maximales par semaine, facultatif), `enseignants/<id>.competences` (numéros de modules). Les règles de `firestore.rules` laissent un enseignant écrire seulement ses propres candidatures, demandes de remplacement et disponibilités.

- **Absences** (`src/js/12-absences-avis.js`) : un enseignant noté absent (`profs-absents/<date>`) ne compte plus comme attribué et n’est jamais proposé. Dans *Mes séances*, **Déclarer une absence** crée d’un coup une demande de remplacement par séance touchée (`remplacements`, champ `abs` : la déclaration ; `regle` : remplacé, la raison est alors effacée). L’administration attribue le remplaçant et libère l’absent d’un seul clic, ou choisit une autre date si personne n’est libre. La raison d’une absence n’entre jamais dans l’Historique.
- **Changements** : sur une séance, `profs` (identifiants des enseignants attribués, quand ce n’est pas seulement le titulaire) sert à l’élève, qui ne lit pas `candidatures` ; la page d’un administrateur le tient à jour (`abSync`). `modif` (`{ le, quoi, de }`) note le dernier changement de date, d’heure, de local ou d’enseignant : pendant 14 jours, la séance à venir porte « Modifié » et un avis paraît dans la cloche de l’enseignant et à l’accueil de l’élève.

## Heures, impression, notifications, historique

- **Heures enseignées** (Personnel → Heures) : les heures données par chaque enseignant, mois par mois, et un export CSV (`src/js/09-personnel-heures.js`).
- **Impression** (`src/js/19-impression.js`) : l’horaire de toutes les classes sur une page, l’horaire d’une classe ou d’un enseignant, et les feuilles de présences avec une case de signature par séance. Chaque feuille est ajustée au format Letter (`prFit`) et se lit sans couleur. La fenêtre d’impression du navigateur enregistre aussi en PDF.
- **Fiches** (`src/js/08-eleves-fiches.js`) : élève, personnel, classe et module ont le même en-tête (`ficheHead`), les mêmes onglets et le même passage d’une fiche à l’autre (`fichePager`). `factsHTML` montre ce qui est rempli, puis nomme ce qui manque.
- **Paramètres** (`src/js/21-annee-parametres.js`) : douze sections en trois groupes (`PS_TABS`). La saisie non enregistrée de chaque section reste en mémoire (`PS_BR`), jamais dans la base ni dans le navigateur ; elle est remise après chaque dessin (`psApres`) et oubliée après un enregistrement réussi ou « Annuler ».
- **Comptes** : le haut de la page compte les demandes en attente et les personnes sans compte ; choisir un nom ouvre le formulaire avec son rôle et sa fiche.
- **Notifications** (la cloche) : rien de plus n’est enregistré. La liste se déduit de ce que la personne lit déjà (candidatures, remplacements, séances annulées), et ce qui a été vu est noté dans le navigateur (`src/js/18-notifications.js`).
- **Historique** (administration) : qui a fait quoi, et quand, avec filtres et export CSV (`src/js/17-historique.js`).
- **Agenda** : le bouton **Ajouter à mon agenda (.ics)** remet les séances à venir en fichier iCalendar (`src/js/19-agenda.js`).
- **Sauvegarde** (Paramètres → Données) : « Toutes les données » enregistre la base dans un fichier JSON. « Restaurer une sauvegarde » (administration) montre d’abord le contenu du fichier, puis écrit une fois qu’on a tapé RESTAURER (`src/js/21-sauvegarde.js`). La liste `SG_COLS` de ce fichier doit suivre les collections du site ; une nouvelle collection s’y ajoute.
- **Anglais** : bouton FR | EN ; la page se traduit à l’affichage (`src/js/02-langue.js`, dictionnaire `src/i18n/en/*.json`). Les données (noms, notes, messages) ne sont jamais traduites.

## Confidentialité et Loi 25

La page **Confidentialité** (`src/js/22-confidentialite.js`) explique, selon la Loi 25, ce que le site garde, à quoi ça sert, qui y a accès selon le rôle, où (Firestore, région de Montréal) et combien de temps, et les droits des personnes. Elle est liée dans le pied de page, dans l’espace élève et sur l’écran de connexion. L’administration règle, avec **Modifier**, le responsable de la protection des renseignements personnels (`config/ecole.confidentialite`). Ce texte n’est pas un avis juridique.

**Changer mon mot de passe** se fait dans Mon profil, avec le mot de passe actuel. À la déconnexion, les données gardées sur l’appareil pour le hors-ligne sont effacées ; une écriture faite hors ligne et pas encore envoyée est alors perdue. Dans la démo, les mots de passe sont gardés sous forme d’empreinte SHA-256.

Le site gardera de vrais dossiers d’élèves (Loi 25). La sécurité vient de `firestore.rules`, jamais du seul fait de cacher un bouton. Un élève ne lit que ses propres données, d’où des copies séparées à garder synchronisées, comme `presences` et `presences-eleves`. L’Historique ne contient jamais le contenu d’un message ni de détails médicaux.

## Mettre en route sur cet ordinateur

Il faut Node.js. Double-cliquez **`Lancer le site local.cmd`** (ou lancez `node outils/serveur-local.js 8080`) : le site s’ouvre à http://localhost:8080/demo.html. Fermez la fenêtre noire pour l’arrêter.

Pour construire et tester :

```
npm install --no-save --no-package-lock terser@5.8.0   # une fois ; cette version exacte
node outils/construire.js                              # régénère le site à partir de src/
node tests/lancer.js                                   # toute la suite (Google Chrome requis)
```

## Mettre la connexion en service (Firebase, gratuit)

1. Sur [console.firebase.google.com](https://console.firebase.google.com), **Ajouter un projet** (par exemple `caserne-ecole`). Google Analytics n’est pas nécessaire.
2. **Authentication** → **Commencer** → **Adresse e-mail/Mot de passe** → activer → **Enregistrer**.
3. **Authentication** → **Paramètres** → **Domaines autorisés** → **Ajouter un domaine** : `leocyfo.github.io`.
4. **Firestore Database** → **Créer une base de données** → mode **production** → région `northamerica-northeast1 (Montréal)`.
5. Dans [`firestore.rules`](firestore.rules), remplacer `courriel-de-l-administration@exemple.ca` (fonction `courrielInstallation`) par le courriel du compte qui fera la première installation. Seul ce courriel peut devenir propriétaire : quelqu’un qui trouverait le site avant vous ne peut pas s’en emparer. Puis **Firestore Database** → **Règles** : remplacer le contenu par celui du fichier → **Publier**.
6. **Paramètres du projet** (roue dentée) → **Vos applications** → icône **</>** (Web) → donner un nom → copier le bloc `firebaseConfig` dans [`config.js`](config.js).
7. Ouvrir le site : l’écran **Première installation** crée le compte de l’administration. Ensuite, **Charger l’exemple de l’Académie** remplit l’horaire 2026–2027, ou partez de zéro.

Le premier compte créé (avec le courriel de l’étape 5) devient l’administrateur ; l’écran de première installation disparaît ensuite.

## Contenu du dépôt

```
index.html, demo.html      le site avec connexion, et la démo (générés)
site/app.js, site/app.css  le code et les styles communs (générés, avec une empreinte ?v=)
site/connexion.js          écran de connexion et demandes de compte
site/firebase.js           branchement sur Firebase (connexion + base de données)
demo/                      connexion simulée et données d’exemple de la démo (donnees.js généré)
src/page.html              la coquille de la page
src/js/NN-nom.js           le code, un fichier par sujet, mis bout à bout dans l’ordre des numéros
src/styles/NN-nom.css      les styles, un fichier par sujet
src/i18n/en/*.json         la traduction anglaise
config.js                  réglages Firebase du site
firestore.rules            qui peut lire et modifier quoi (à publier dans Firebase)
sw.js                      garde le site sur l’appareil pour l’ouvrir sans réseau
outils/                    construire.js, assembler.js, serveur-local.js, options.js, tester-module.js, tester-regles.js, MODULES.md
src/options/, options/     les modules mis dans le site (générés ; absents sans module)
regles-completes.rules     firestore.rules et les règles des modules présents (généré ; c’est lui qu’on publie alors)
tests/                     tests automatiques (Chrome sans fenêtre)
```

La version d’un seul fichier pour claude.ai se fait avec `node outils/assembler.js page.html`.

## Règles du dépôt

- Les fichiers générés (`index.html`, `demo.html`, `site/app.js`, `site/app.css`, `demo/donnees.js`, `site/en.js`) ne se modifient pas à la main : on modifie `src/` ou `tests/seed-academy.json`, puis on relance `node outils/construire.js`. Ils sont versionnés et GitHub Actions refuse un envoi où ils ne correspondent pas à `src/`.
- **Le dépôt est public** : jamais de vraies données d’élèves dans le dépôt, les tests ou la démo.
- `firestore.rules` ne se déploie pas avec le site : il faut publier les règles dans la console Firebase.
- **Ajouter une collection** : (1) ses règles dans `firestore.rules`, rôle par rôle ; (2) son entrée dans `SG_COLS` (`src/js/21-sauvegarde.js`), sinon elle manque aux sauvegardes ; (3) son abonnement dans `src/js/28-donnees.js` ; (4) un test avec un compte qui n’y a pas accès ; (5) sa description dans ce README.
- Un fichier ajouté au site et utile hors ligne va dans `FICHIERS` de `sw.js`, et on change alors le nom de `COPIE`.
- Tout texte affiché a sa traduction dans `src/i18n/en/*.json`. `langManque()` dans la console liste les oublis.
- Tout est en français (interface, commentaires, messages). Les dates sont en chaîne `AAAA-MM-JJ` et en heure locale (`iso()`, `parse()`, `todayISO()`).
- Passer par `esc()` toute donnée insérée dans le HTML.

## Demander avant

- Pousser ou fusionner sur `main`.
- Changer `config.js`, `courrielInstallation()` ou assouplir une règle d’accès.
- Ajouter une dépendance, un service payant (forfait Blaze) ou un framework.
- Renommer ou supprimer une collection ou un champ déjà utilisé.

## Modules

Stock, compta, flotte et les autres sont des dossiers à côté de `site-horaire`. Le site marche sans eux.

- `node outils/options.js` montre les modules et leur état ; `node outils/options.js stock on` en met un dans le site, `off` l’enlève. Ses données restent dans la base.
- Après chaque changement de module, publier `regles-completes.rules` dans la console Firebase. Sans module, c’est `firestore.rules`.
- `node outils/tester-module.js ../stock` teste un module sans toucher au site. `node outils/tester-regles.js` joue les accès contre les vraies règles, avec l’émulateur Firestore (Java 21, téléchargé une fois ; outil de test seulement).
- Pour écrire un module : [`outils/MODULES.md`](outils/MODULES.md).

## Ce qui a été retiré

Ces parties ont été retirées : l’horaire est seul. Leurs données ne sont pas effacées de la base.

- **Stock** : inventaire, sorties, vérifications et dossiers d’équipement.
- **Compta** : frais des élèves, factures, paie des instructeurs et rapports.
- **Formation** : grilles pratiques, évaluations, carnets, certificats et dossier ENPQ.
- **Stages** : suivi des stages en milieu de travail et grille d’évaluation.
- **SST** : santé et sécurité en formation, et registre d’exposition.
- **Messagerie** : conversations entre élèves, enseignants et administration.
- **Absences** : absences et retards signalés par les élèves.
- **Admissions** : admission en ligne, liste d’attente et dossiers des candidats.
- **Sondages** : sondages anonymes de fin de module ou de programme.
- **Diplômés et emploi** : suivi des finissants et offres d’emploi.
- **Services incendie** : rapports des services et accès du rôle service.
- **Condition physique** : épreuves et seuils du parcours.
- **Examens blancs** : banque de questions et examens blancs.
- **Reprises** : journées de reprise et résultats de reprise.
- **Nouveautés** : la liste des nouvelles fonctions par push.
- **Annonces**, **Tableau de bord**, **Signatures**, **Archives** : retirés avec le reste (non prévus dans la liste initiale).
