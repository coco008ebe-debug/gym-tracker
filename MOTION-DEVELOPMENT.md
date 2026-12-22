# MOTION — suivi de développement

Mission du 21 décembre 2026. Branche : `development/motion-foundation`.
Commit local des développements et des preuves : `ae29883`.
Mise à jour : publication **11.0.0.2** autorisée le 21 décembre 2026 et publication **11.0.0.6** autorisée le 22 décembre 2026. La préparation 11.0.0.2 est décrite dans [RELEASE-11.0.0.2.md](RELEASE-11.0.0.2.md). Les restrictions de publication ci-dessous décrivent la mission initiale ; les restrictions sur les bases et règles cloud restent applicables.
Budget : 0 €. Publication du code de la version 11.0.0.6 autorisée ; aucune modification de base distante, dépense ou nouvelle automatisation externe.

## Point de départ vérifié

- Commit local : `7917588` (`version 11.0.0.1`), branche initiale `main`.
- Version applicative : `11.0.0.1` (`releaseNotes()` dans `app.js`, métadonnée `gym-build` et pied de page).
- Dépôt GitHub lu via le connecteur : `main/sw.js` utilise `gym-v298-11.0.0.1`, cohérent avec le commit local.
- Vérification publique : `https://gymtracker.pages.dev/sw.js` renvoie HTTP 401 depuis cet environnement. Version déployée **non vérifiée** ; aucune tentative de contourner cette restriction.
- Modifications antérieures conservées : `app.js`, `boot.js`, `index.html`, `monetisation.js`, `sw.js`, `tests/monetisation_unit.js`, `tests/account_access.js` (déconnexion, essai Coach, accès Premium).
- Aucun `AGENTS.md` trouvé dans le projet ou les répertoires parents consultés.
- Pas de migration distante, de changement de version commerciale ou de refonte de framework.

## Architecture existante

Application JavaScript sans compilation front-end. `index.html` charge `privacy.js`, `boot.js`, les adaptations bureau, la monétisation et la lisibilité. `boot.js` valide les données avant de charger `app.js`, puis les adaptateurs existants.

| Responsabilité | Source propriétaire |
| --- | --- |
| État, stockage validé, reprise, navigation et thèmes | `app.js` (`save`, `qsWriteState`, `go`, `nav*`, `applyTheme`) |
| Données locales principales | `gym-v1` dans localStorage ; sauvegarde de récupération avant remplacement |
| Préférences locales distinctes | `gym-visual-v3`, `gym-motion-speed-v2`, dispositions `m12*`, consentements par utilisateur |
| Identité / synchronisation | Supabase Auth et RPC existants ; session `gym-auth-v1`, listes explicites `CLOUD_PROFILE` / `CLOUD_FIELDS` |
| Moteur de séance | `app.js`, adaptateurs `gym-914.js` et `gym-915.js` ; brouillon `state.draft`, horodatages persistants |
| Catalogue, fiches, alimentation | `app.js`, `gym-913-data.js`, `gym-913.js`, `motion-nutrition.js` et ressources `images/` |
| Coach et récupération | `c2*`, `c3*`, `motion11*`, `mx*` dans `app.js`, adaptateur `motion-intelligence.js` ; consentement dans `monetisation.js` |
| Progression et missions | `progress*`, `mission*`, `motion102*`, historique validé |
| Avatar | Implémentation existante dans `app.js` et `avatar-lab.js` |
| Premium et publicité | `monetisation.js`, `monetisation.css`, offre dans `privacy.js` ; simulation locale et emplacements de prévisualisation |
| PWA | `sw.js`, `manifest.webmanifest`, métadonnée `gym-build`, URLs versionnées dans le HTML et le chargeur |
| Tests | Tests Node/VM ; Playwright Python (navigation, stockage, cloud simulé, responsive, performance, PWA) ; SQL local isolé |

Le profil cloud contient les préférences historiques mais exclut les bilans personnels de récupération et les photos. Les ajouts purement locaux doivent préserver ce contrat.

## Inventaire initial et plan par dépendances

Statuts des lots : TODO, IN_PROGRESS, IMPLEMENTED, VERIFIED, BLOCKED, NEEDS_APPROVAL.
La présence d'une fonction n'est pas une preuve de fonctionnement de tout le module.

| ID | État du lot | Présent / objectif restant | Dépendances et fichiers |
| --- | --- | --- | --- |
| MOTION-001 | IN_PROGRESS | Navigation et reprise existantes ; vérifier fenêtres, stockage, déconnexion et chronomètres | Foundation ; `app.js`, `gym-914.js`, `gym-915.js`, `monetisation.js`, tests |
| MOTION-018 | IN_PROGRESS | Validateurs, imports avec copie, sessions et protections existants ; préserver les contrats et corriger les échecs réels | Foundation ; `app.js`, `boot.js`, `_headers`, tests |
| MOTION-015 | IN_PROGRESS | Adaptations mobile/bureau et grilles existantes ; auditer zoom, petites tailles et fenêtres | 001 ; `index.html`, feuilles de style, tests responsive |
| MOTION-016 | TODO | Économie de batterie existante ; trois modes explicites à intégrer sans perdre les choix historiques | 001, 015 ; thèmes et réglages existants |
| MOTION-005 | TODO | Moteur Live complet, séries libres/dégressives et corrections existants ; vérifier reprise et échecs d'enregistrement | 001, 018 ; moteur de séance et tests |
| MOTION-006 | TODO | Statistiques, graphiques et périodes existants ; vérifier comparabilité, records et objectifs | 005 ; `progress*`, `motion102*` |
| MOTION-003 | TODO | Bilans déclaratifs existants ; estimation musculaire détaillée et données inconnues incomplètes | 005, 006 ; `c2*`, `c3*`, anatomie |
| MOTION-002 | TODO | Coach local existant, intentions rudimentaires ; contraintes de matériel, contexte et actions à améliorer | 003, 005, 006 ; `mx*`, catalogue, moteur Live |
| MOTION-009 | TODO | Séances ponctuelles et adaptation de durée existantes ; génération sous contraintes incomplète | 002, 003, 005 ; `fr*`, catalogue |
| MOTION-007 | TODO | Portions, repas favoris, duplication, recettes et liste prévisionnelle existants ; placard et courses par ingrédients incomplets | 018 ; `gn*`, `gym-913.js`, `m11*` |
| MOTION-013 | TODO | Masquage et réorganisation existants ; vérifier persistance et restauration accessible | 001, 003, 007 ; `homeOptions`, `m12*` |
| MOTION-011 | TODO | Liquid Glass et palettes existants ; améliorer cohérence et repli sans flou avec tests visuels | 015, 016 ; variables CSS existantes |
| MOTION-012 | TODO | Préférences motion et vitesse existantes ; vérifier réduction et nettoyage sans toucher aux chronomètres | 016 ; `gx*`, `motion107*` |
| MOTION-014 | TODO | Studio et synchronisation d'identité existants ; vérifier accessoires et rendu partagé avant modification | 015, 018 ; `avatar-lab.js`, `av2*` |
| MOTION-004 | TODO | Missions, XP, badges et récompenses à identifiants existants ; vérifier absence de doublons et jours de repos | 005, 006 ; `mission*` |
| MOTION-008 | TODO | Comptes, amis, chat et partage existants ; vérifier consentements et imports localement ; nouvelles capacités serveur à autoriser | 001, 018 ; `gc*`, `mtSocial*` |
| MOTION-010 | TODO | Simulation, emblèmes et réglages existants ; vérifier cohérence connectée et absence de paiement | 018, 014 ; `monetisation.js`, avatar |
| MOTION-017 | TODO | Emplacements locaux uniquement ; auditer densité, contenu vide et suppression Premium | 010, 015 ; `monetisation.js` |

Ordre : Foundation → Sport Intelligence → Daily Experience → Visual Experience → Community → Premium & Monetization → Quality Control. Les changements serveur restent à `NEEDS_APPROVAL` sans interrompre les travaux locaux indépendants.

## Journal des lots et preuves

### F0 — Analyse initiale et tests de départ

État : VERIFIED pour l'analyse locale, BLOCKED pour la vérification publique.

- Branche dédiée créée sans écraser les modifications antérieures.
- Node : `account_access.js`, `consent_reset55.js`, `monetisation_unit.js`, `workout915_quality.js` (52 invariants), `layout55.js`, `security_baseline.cjs` passent.
- PWA : échec réel avant lancement du navigateur : métadonnée `cache298` contre worker `v299` dans les modifications locales précédentes. À corriger dans F1.
- Playwright Python 3.14 disponible. Les premières exécutions `data_quality.py` et `performance_quality.py` ont expiré lors de la navigation locale. Diagnostic en cours ; aucun test navigateur déclaré réussi à ce stade.

### F1 — Cohérence PWA, accessibilité et fiabilité des fenêtres

État : VERIFIED sur le périmètre du lot. Dépendances : F0.

Objectifs : corriger la métadonnée de build, autoriser le zoom utilisateur, réutiliser le verrouillage de fond pour les fenêtres existantes, conserver position/focus à la fermeture. Fichiers : HTML, `app.js`, adaptateurs, `monetisation.js`, tests.

### F2 — Modes de performance

État : VERIFIED sur le périmètre du lot. Dépendances : F1.

Objectifs : modes Ultra/Balanced/Performance persistants, application immédiate, compatibilité du réglage historique et des préférences d'accessibilité. Aucun gain chiffré sans mesure.

## Besoins distants distincts — non appliqués

| Besoin | État | Motif |
| --- | --- | --- |
| Vérifier le site public | BLOCKED | Réponse HTTP 401 dans cet environnement |
| Défis partagés, comparaisons volontaires et recherche de partenaires | NEEDS_APPROVAL | Modèle serveur, consentements, protections des mineurs et politiques d'accès à spécifier avant nouvelles tables/RPC |
| Abonnement réel et attribution Premium | NEEDS_APPROVAL | Validation côté serveur liée au propriétaire ; le code public de simulation n'est pas une authentification |
| Signalements et nouvelles options de visibilité distantes | NEEDS_APPROVAL | Vérifier le schéma existant et les règles serveur avant toute extension |
| Publication, fusion sur main, déploiement | NEEDS_APPROVAL | Explicitement interdits sans nouvelle autorisation applicable |

## Restrictions maintenues

Aucun service payant, aucune automatisation externe, aucune modification de données/sécurité cloud, aucune publication ni suppression de données utilisateur. Tests sur fixtures locales ou APIs simulées ; les tests SQL nécessitent une base isolée et ne doivent pas viser Supabase distant.

## Bilan actuel — Foundation, Sport Intelligence et Daily Experience

Ce bilan décrit les lots effectivement développés et testés. Il ne déclare pas les 18 modules intégralement terminés. Les extensions restantes restent dans le plan ci-dessous.

Version de départ et de travail : **11.0.0.1**. Build local : **11.0.0.1-motion-cache300**, worker **gym-v300-11.0.0.1**. Aucun nouveau numéro commercial, aucune annonce automatique des changements, aucun déploiement. Les références du chargeur, du HTML et du cache incluent les deux nouveaux adaptateurs.

### Résultats par module

| ID | État du périmètre livré | Réalisation et preuve | Reste de la demande |
| --- | --- | --- | --- |
| MOTION-001 | VERIFIED | Fenêtres communes : fond verrouillé, défilement interne, focus/position restaurés, fenêtres Premium imbriquées ; déconnexion avec rechargement ; reprise Live ; tests Foundation, produit, mobile et PWA | Tests sur appareils physiques et autres navigateurs |
| MOTION-018 | VERIFIED | Retour à l'état antérieur après échec d'enregistrement des XP, décisions Coach, planning, import, hydratation et visibilité des widgets ; validation des nouveaux inventaires ; tests stockage, sécurité et cloud simulé | Audit serveur et tests SQL/Supabase isolés non exécutés ici ; aucune nouvelle politique distante |
| MOTION-015 | VERIFIED | Zoom rétabli, réglages sans colonne vide supplémentaire, courses compactes, neuf largeurs de 320 à 1920 px ; suite bureau jusqu'à 3440 px | Clavier virtuel et installation sur appareils physiques non certifiés |
| MOTION-016 | VERIFIED | Ultra / Balanced / Performance centralisés, différences réelles de verre/effets, choix persistant, priorité aux animations réduites ; 32 contrôles d'apparence | Détection fiable de ralentissements à développer ; aucun gain FPS chiffré annoncé |
| MOTION-005 | VERIFIED | Gym Express et actions Coach utilisent `start`, `g915.pickExercise`, les séries et le stockage existants ; vraie série validée et préservée ; 52 invariants Live et tests de reprise | Pas de nouvelle gestion gauche/droite dans ce lot |
| MOTION-006 | TODO | Calculs, comparaisons, calendrier et graphiques existants conservés ; tests de progression, calculs sur 5 000 séances et cache de rendu passent | Objectifs et rapports avancés à compléter après inventaire détaillé ; pas de nouveau moteur concurrent |
| MOTION-003 | VERIFIED | Modèle local documenté, séries principales/secondaires, historique, sommeil/ressenti, 13 groupes, gris si données absentes ; silhouettes existantes interactives ; bilan facultatif modifiable/supprimable | Estimation indicative non physiologique ; coefficients à calibrer avec des données adaptées |
| MOTION-002 | VERIFIED | Synonymes, contexte des contraintes, muscles à ménager, limites de matériel, génération locale et cartes ; fiche, alternative, ajout et remplacement ; essais réels sans API | Compréhension algorithmique limitée aux intentions reconnues ; pas de compréhension générale de toutes les formulations |
| MOTION-009 | VERIFIED | Durée 5–120 min, lieu, matériel explicite, niveau, objectif, groupes à ménager, alternatives, prévisualisation, sauvegarde dans Mes programmes et démarrage Live | Le niveau repose sur des repères conservateurs de catalogue ; les métadonnées incomplètes sont signalées ; pas de matériel personnalisé libre |
| MOTION-007 | VERIFIED | Placard, quantités, retrait, recherche, recettes/ingrédients manquants, ajout au menu existant ; courses regroupées par rayon, stock déduit, quantités, cases, produits manuels et persistance ; 18 contrôles intégrés | Pas de prix inventés, pas de garantie sans allergènes ; suggestions budget/allergies avancées non développées |
| MOTION-013 | VERIFIED | Réglages existants de masquage/réactivation vérifiés après rechargement ; rollback en cas d'échec ; ordre des cartes existant testé | Redimensionnement de widgets et nouveaux widgets contextuels restent à compléter |
| MOTION-011 | VERIFIED | Identité conservée, composants réutilisés, repli sans flou et réglages harmonisés ; palettes Système/OLED/Sombre/Clair/Graphite vérifiées | Aucune refonte intégrale ni certification de contraste de chaque composant ; contrôle mesuré sur texte/fond principaux |
| MOTION-012 | VERIFIED | Les préférences de réduction restent prioritaires, les modes ne modifient pas les chronomètres ; suite performance réussie | Extensions d'animations événementielles et mesure de 60 FPS non réalisées |
| MOTION-014 | TODO | Studio existant préservé ; tests avatar, grille, accessibilité et quota réussis dans les suites existantes | Pas de nouveaux dessins, accessoires ou nouvelle synchronisation dans ce lot |
| MOTION-004 | VERIFIED | Une récompense unique par identifiant, pas d'XP en mémoire après échec d'enregistrement, réessai sans doublon | Défis mensuels/personnalisés, nouveaux niveaux et paliers de badges à développer ; social soumis aux règles serveur |
| MOTION-008 | VERIFIED | Conditions et parcours existants conservés ; import transactionnel avec copie préalable ; 45 assertions cloud simulées et garde contre changements de compte | Nouveaux échanges, partenaires et comparaisons nécessitant le serveur restent NEEDS_APPROVAL |
| MOTION-010 | VERIFIED | Compte obligatoire, activation/retrait de la simulation, emblème/cercle, absence d'annonces et déconnexion vérifiés par l'interface | Nouveaux avantages/emblèmes à concevoir ; paiement réel et droits serveur non activés |
| MOTION-017 | VERIFIED | 26 écrans × 5 dimensions contrôlés ; inventaire/espacement existants testés ; emplacements supprimés en simulation Premium | Prévisualisation uniquement ; régie réelle et règles de diffusion restent à autoriser/vérifier |

### S1 — Adaptateur sportif local

Fichiers : `motion-intelligence.js`, intégration dans `app.js` et `boot.js`, styles dans `motion.css`, cache dans `sw.js`.

Le catalogue, les illustrations, les données d'anatomie, `completed`, `progressValid`, `c2Check`, `c3Compose`, `c3WriteCheck`, le planificateur et Workout Live restent les sources propriétaires. Le nouvel adaptateur filtre et compose les résultats ; il ne remplace aucun moteur de séance.

Les demandes suivantes sont couvertes par les tests : pectoraux/« pecs », sans matériel, ajout d'haltères avec exclusion du banc dans la suite de la conversation, séance à durée limitée, technique du premier résultat via le Coach existant, groupes déjà travaillés, remplacement et ajout confirmés. Un matériau inconnu n'est jamais considéré comme « sans matériel ». Les exercices avec banc identifié exigent que le banc soit disponible. Les variantes manifestement avancées et les répétitions d'une même famille de mouvement sont écartées du générateur débutant.

Si les contraintes réduisent la variété, la durée annoncée est celle de la proposition calculée, éventuellement plus courte que le budget. Les repos, transitions et préparation sont inclus. Aucune charge n'est inventée et aucun programme n'est remplacé automatiquement.

### S2 — Estimation de récupération

Les coefficients sont centralisés dans `motionIntelligence.recoveryRules` :

| Paramètre | Valeur de travail |
| --- | --- |
| Fenêtre d'observation | 14 jours |
| Poids d'une sollicitation principale / secondaire | 1 / 0,5 |
| Base de la fenêtre d'estimation | 24 h |
| Extension par série pondérée | 3 h |
| Plafond de base | 96 h |
| Contribution d'un palier dégressif | 0,5, plafonnée à trois paliers |
| Ajustement maximal pour le ressenti/sommeil | 50 % |

Ce sont des coefficients algorithmiques configurables, **sans validation physiologique**. L'affichage donne une catégorie textuelle et ses sources. Un historique absent ou trop ancien donne « Données insuffisantes ». Les séries d'échauffement/passées ne sont pas prises en compte. Le sommeil, sa qualité et le ressenti renseignés peuvent modérer l'estimation. Les données de bilan sont enregistrées dans `coach2.checkins` et restent exclues du payload cloud existant.

### D1 — Placard et courses

Fichiers : `motion-nutrition.js`, entrées des outils Nutrition dans `app.js`, styles et cache.

Le menu prévisionnel existant (`gym-m11-menu`) est conservé. Les nouvelles listes sont enregistrées dans `state.nutritionPantry` et `state.nutritionShopping`, incluses dans l'export local existant. Leur taille, leurs quantités et leurs champs d'affichage sont validés à l'import. Un ancien brouillon local sous `gym-m11-pantry-v1` / `gym-m11-shopping-v1` peut être lu sans suppression ; la prochaine modification l'enregistre dans l'état principal.

`CLOUD_PROFILE` et `CLOUD_FIELDS` sont inchangés : aucune nouvelle donnée n'est envoyée à Supabase. Les ingrédients sont multipliés selon la portion réelle du catalogue, regroupés par identifiant et diminués du stock. Les références absentes, quantités invalides et cycles de recettes produisent une erreur et préservent la liste précédente. La régénération conserve les produits manuels et conserve une case cochée uniquement si la quantité n'a pas changé.

### Tests exécutés et preuves

| Vérification | Résultat actuel |
| --- | --- |
| Syntaxe des fichiers JS modifiés et `git diff --check` | Réussite |
| `motion_intelligence_unit.cjs` | Matériel strict, banc, niveau, budgets, objectifs, contexte, exclusions, données absentes et récupération : réussite |
| `motion_nutrition_unit.cjs` | Portions, regroupement, stock, cycles, erreurs et produits manuels : réussite |
| `storage_actions.cjs` | Échecs et réessais XP/planning/import/Coach/hydratation/accueil : réussite |
| `workout915_quality.js` | 52 invariants réussis |
| `account_access.js`, `consent_reset55.js`, `monetisation_unit.js`, `layout55.js`, `security_baseline.cjs` | Réussite |
| `motion_foundation.py` | 593 contrôles, zéro échec |
| `sport_intelligence.py` | 31 contrôles, zéro échec |
| `nutrition_planner.py` | 18 contrôles, zéro échec |
| `product_regressions.py` | 12 contrôles, zéro échec |
| `appearance_quality.py` | 30 combinaisons palette/mode/largeur + 2 apparences système, zéro échec |
| `mobile_stability.py` | 305 cas, zéro échec |
| `desktop_stability.py` | 12 configurations, zéro échec |
| `monetisation_quality.py` | 130 parcours écran/dimension réussis |
| `data_quality.py` | Stockage corrompu, copie, concurrence, photos/tokens et déconnexion inter-onglets : réussite |
| `cloud_quality.py` | 45 assertions sur API simulée, réussite ; aucun service distant utilisé |
| `performance_quality.py` | 21 assertions réussies ; minuteries, cache de calcul et DOM préservés |
| `pwa_quality.py` | Icônes décodées, restauration, cache, navigation et séance active hors ligne : réussite |

Rapports JSON : `test-results/motion-foundation.json`, `sport-intelligence.json`, `nutrition-planner.json`, `product-regressions.json`, `appearance-quality.json`, `mobile-stability.json`, `desktop-stability.json`. Les journaux détaillés `*-run.txt` restent locaux et sont ignorés par Git.

Les blocages initiaux du serveur HTTP Python sous Windows ont été isolés : les mêmes icônes se décodaient dans le navigateur avec ressources locales. Les tests réseau/PWA utilisent désormais `tests/static_server.cjs` et `tests/local_http.py`, sans dépendance ajoutée. Les tests hors réseau utilisent `tests/local_app.py` et les vrais fichiers de l'application. Les assertions d'historique des versions/bornes bureau ont été adaptées aux composants réellement présents en 11.0.0.1 ; les parcours complets ont été relancés avec succès.

Rendus réellement inspectés : réglages à 390 et 1280 px, Express, Recovery, courses et connexion mobile. Les captures sont dans `test-results/motion-*.png`. Les contrôles automatiques couvrent 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 px, ainsi que 2560 et 3440 px dans la suite bureau ; portrait/paysage et thèmes clair/sombre sont inclus. Les palettes supplémentaires ont été contrôlées dans le navigateur. Cela ne remplace pas des essais physiques Safari/iOS ou Android.

### Non exécuté et limites restantes

- Aucun test sur un compte réel, une base distante, un appareil physique, WebKit/Firefox ou une application iOS compilée.
- Tests SQL/Supabase local complet non exécutés : la suite API simulée ne constitue pas un audit des politiques de production.
- Aucun audit public du site : réponse 401 sur le domaine demandé.
- Pas de certification de conformité publicitaire, d'accessibilité complète ou de précision sportive/médicale.
- Extensions avancées restant TODO : objectifs/rapports détaillés, défis mensuels/personnalisés et nouveaux niveaux, taille des widgets, nouveaux accessoires/dessins Avatar, recommandations alimentaires par allergies/budget, détection de ralentissements et nouveaux avantages Premium.
- Extensions serveur et publication restent NEEDS_APPROVAL. Les fonctionnalités locales existantes ne sont pas présentées comme des interactions sociales distantes.

### Dépendances, données et état de livraison

Deux modules JavaScript autonomes ajoutés, sans dépendance de production, sans changement de framework. Le serveur de test n'utilise que les bibliothèques standard Node/Python et Playwright déjà installé. Deux champs locaux optionnels sont validés ; aucune migration destructive, table, colonne, RPC ou règle distante n'est modifiée.

Les modifications précédentes de déconnexion/Coach/Premium ont été conservées et vérifiées. Les nouvelles fonctionnalités passent par les composants et validations existants. Les développements et leurs preuves sont enregistrés dans le commit local `ae29883` sur la branche dédiée ; ce bilan est finalisé dans un commit documentaire distinct. Aucun push ni fusion sur main. Aucun coût, abonnement, paiement, script publicitaire réel ou automatisation externe ajouté.

## Prochains lots locaux

Ces tâches restent autorisées par la mission, mais ne sont pas déclarées réalisées dans ce lot :

| Tâche | État | Dépendances | Prochain résultat attendu |
| --- | --- | --- | --- |
| INT-01 — Objectifs sportifs avancés et rapports | TODO | MOTION-005/006, historique comparable | Inventorier les objectifs existants, compléter les objectifs manquants et les rapports hebdomadaires/mensuels locaux avec tests de calcul |
| CH-01 — Défis mensuels/personnalisés | TODO | MOTION-004, récompenses uniques | Étendre le moteur `mission*`, sans deuxième registre XP, puis vérifier repos et idempotence |
| DASH-01 — Taille et nouveaux widgets | TODO | MOTION-013, données fiables | Étendre les dispositions `m12*` et bureau existantes avec une alternative clavier et restauration |
| NUT-01 — Contraintes alimentaires avancées | TODO | MOTION-007, métadonnées fiables | Préférences et allergies déclarées, limites explicites quand les étiquettes ne permettent pas de conclure ; coût seulement si source disponible |
| AV-01 — Accessoires et compatibilité | TODO | MOTION-014, rendu partagé | Prototypes ciblés dans le style existant avant changements artistiques importants, puis règles de superposition et tests d'identité |
| PERF-01 — Détection locale de lenteurs | TODO | MOTION-016, mesures reproductibles | Proposer un mode plus léger sans changer automatiquement le choix utilisateur ; aucune télémétrie externe |
| PREM-01 — Présentation d'avantages supplémentaires | TODO | MOTION-010, capacités effectivement disponibles | Aperçus clairement identifiés et réglages de visibilité ; aucun droit serveur ou paiement réel |
| QA-02 — Appareils et navigateurs supplémentaires | BLOCKED | Outils/appareils disponibles | Exécuter WebKit/Firefox et les parcours physiques iOS/Android ; ne pas assimiler Chromium à ces plateformes |

La publication statique de la version 11.0.0.6 est autorisée. La version effectivement servie par le domaine public protégé devra être vérifiée séparément après publication ; les évolutions de base et règles cloud restent bloquées.

## Lot MOTION-019 à MOTION-031 — intégration locale en cours

Branch de développement initiale : `development/motion-foundation`. Version applicative de la présente publication : `11.0.0.6`. Aucun changement commercial ou de base distante.

| ID | Etat | Perimetre realise | Fichiers / preuve |
| --- | --- | --- | --- |
| MOTION-020 | IN_PROGRESS | Export JSON categorise, import formatte v1, copie de securite avant remplacement, avertissements de confidentialite | `motion-next.js`, `motion-next.css`, test unitaire prévu |
| MOTION-024 | IN_PROGRESS | Diagnostic local stockage, PWA, navigateur, ecran, service worker, rapport copie/téléchargement | `motion-next.js` |
| MOTION-030 | IN_PROGRESS | Textes, contrastes, reduction mouvement/verre/flou, espacement et boutons persistants | `motion-next.js`, `motion-next.css`, `app.js` |
| MOTION-027 | IN_PROGRESS | Profils de materiel multiples, inventaire local et suppression | `motion-next.js` |
| MOTION-026 | IN_PROGRESS | Templates locaux, duplication/sauvegarde dans les programmes existants | `motion-next.js`, integration Sport |
| MOTION-028 | IN_PROGRESS | Vue planning locale et export ICS | `motion-next.js` |
| MOTION-021 | IN_PROGRESS | Recommandations fondees sur les charges historiques compatibles et historique des decisions | `motion-next.js` |
| MOTION-019 | IN_PROGRESS | Creation locale de parcours, phases, durees, avancement et archivage | `motion-next.js` |
| MOTION-023 | IN_PROGRESS | Preferences Gym Focus, distinctions Essential/Immersive/Night, reuse du moteur Live existant | `motion-next.js` |
| MOTION-022 | IN_PROGRESS | Mesures locales, filtres dans l'ecran de progression, suppression et avertissements; photos strictement privées non encore incluses dans cette sauvegarde | `motion-next.js` |
| MOTION-025 | IN_PROGRESS | Replay interactif base sur l'historique reel, scenes suivant/precedent/pause | `motion-next.js` |
| MOTION-031 | IN_PROGRESS | Dictionnaire local accent-insensitive, categories, termes associes | `motion-next.js`, test unitaire |
| MOTION-029 | IN_PROGRESS | Assistant local relie aux fonctions reelles et au centre d'aide | `motion-next.js`, integration Help |

Tests attendus : syntaxe JS, `tests/motion_next_unit.cjs`, suites existantes motion/intelligence/nutrition/storage/PWA. Aucun test navigateur n'est declare réussi sans execution effective.

Lot 11.0.0.3 : les intégrations initiales sont implémentées, mais plusieurs critères nécessitent encore des tests navigateur complets et des approfondissements fonctionnels avant statut VERIFIED.

### Correction de la barre Sport

La barre `Programme / Mes programmes / Exercices / Coach / Historique` reste maintenant sur une rangée unique, avec défilement horizontal discret sur les écrans où les cinq libellés ne peuvent pas tenir. Les règles mobiles à deux colonnes ont été supprimées. Correction vérifiée par syntaxe, suite de mise en page et absence d’erreur de whitespace.
