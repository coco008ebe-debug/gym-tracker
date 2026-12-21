# MOTION 11.0.0.2 — publication autorisée

Autorisation explicite de l'utilisateur le 21 décembre 2026 : publier le lot sous le numéro **11.0.0.2**.

## Contenu

- Gym Coach : contexte des contraintes et cartes interactives.
- Gym Express : génération locale, alternatives, sauvegarde et moteur Live existant.
- Gym Recovery : silhouettes interactives, estimation indicative et bilan quotidien.
- Nutrition : placard, menu et liste de courses ; inventaires dans la sauvegarde locale.
- Modes Ultra, Balanced et Performance ; corrections de persistance et de fenêtres.
- Accès Premium connecté et essai invité du Coach limité à dix minutes.

## Préparation

- Ancienne production Git : `7917588` (11.0.0.1).
- Développements validés : `ae29883` ; rapport : `4fdefc2`.
- Version applicative : `11.0.0.2` ; build : `11.0.0.2-motion-cache301` ; cache : `gym-v301-11.0.0.2`.
- Les anciennes notes sont conservées. Aucune fenêtre de nouveautés ni film ne s'ouvre automatiquement après mise à jour.
- Aucun changement de base de données, de règles cloud ou de paiement.

## Vérification de publication

La publication sera vérifiée avec le commit distant, le contrôle **Cloudflare Pages** associé et, si l'accès est possible, les ressources effectivement servies.

Le contrôle de production précédent confirme le projet Cloudflare **gymtracker**, relié à `main`, et l'hôte `gymtracker-84u.pages.dev`. Le domaine `gymtracker.pages.dev` fourni dans la mission ne doit pas être présenté comme un déploiement vérifié de ce dépôt sans preuve supplémentaire.

Préparation vérifiée : syntaxe JavaScript, cohérence version/cache, passage de 11.0.0.1 à 11.0.0.2, absence de fenêtre automatique, consultation explicite des notes, contrôles unitaires, parcours Premium/Coach/Express/Recovery/Nutrition et fonctionnement PWA hors connexion réussis.

Ce document décrit la préparation avant envoi. Le résultat effectif de la publication est donné par le contrôle Cloudflare Pages associé au commit de `main` et par le rapport final de la conversation ; il ne se déduit pas de la seule présence de ce fichier.

## Ajout Discord

Ajout et publication immédiate autorisés ensuite par l'utilisateur : `https://discord.gg/nhA2Nkryzp`.
Le lien rejoint Instagram et TikTok dans le pied de page commun, avec ouverture dans un nouvel onglet et icône dédiée. Version conservée : **11.0.0.2** ; build/cache actualisés à **302** pour distribuer ce changement aux installations PWA.

## Centre d'aide

Centre MOTION Help Center ajouté à la version **11.0.0.2** : 18 catégories et 185 questions/réponses locales, recherche, liens directs, retours utiles et formulaire de rapport copiable sans envoi automatique.

La navigation depuis les réglages et le menu bureau reste dans l'application. Les liens depuis la connexion, les pages juridiques et le pied de page ouvrent `help.html` plutôt que de relancer l'application. La page et ses ressources sont précachées pour l'utilisation hors connexion. Aucun service externe ni changement cloud.

Correction du rendu responsive, des styles de l'en-tête et du balisage de la grille de catégories. Validation : syntaxe JavaScript, données FAQ (18 catégories, 185 identifiants uniques), navigation interne sans rechargement, vues à 1050 px et 390 px, recherche, lien direct, tests d'accès, mise en page, baseline sécurité et PWA hors connexion. Build/cache PWA : **304**.
