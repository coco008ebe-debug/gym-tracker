# Gym Tracker

Application personnelle de suivi de musculation.

Le suivi de la mission MOTION du 21 décembre 2026, l'inventaire des modules,
les vérifications et les limites sont dans [MOTION-DEVELOPMENT.md](MOTION-DEVELOPMENT.md).
Le développement courant conserve la version applicative `11.0.0.1` ; aucune publication automatique.

Les adaptateurs `motion-intelligence.js` et `motion-nutrition.js` réutilisent le
catalogue, les bilans, les programmes, le planificateur alimentaire et Workout Live.
Le placard et les courses sont inclus dans la sauvegarde locale et exclus de Gym Cloud.

Tests locaux sans compte réel :

```text
node tests/motion_intelligence_unit.cjs
node tests/motion_nutrition_unit.cjs
node tests/storage_actions.cjs
node tests/workout915_quality.js
python tests/motion_foundation.py
python tests/sport_intelligence.py
python tests/nutrition_planner.py
python tests/product_regressions.py
python tests/pwa_quality.py
```

Les tests navigateur utilisent Playwright avec Chromium. Le serveur HTTP de test
utilise uniquement Node et écoute sur l'interface locale. Aucun service distant,
paiement ou abonnement n'est nécessaire pour ces tests.

Exercise data by [RepDB (repdb.co)](https://repdb.co).

Photographies optionnelles pour les démonstrations féminines : Wikimedia Commons, [PTPioneer](https://www.ptpioneer.com/) ([TRX squat](https://commons.wikimedia.org/wiki/File:TRX_exercise_Squat_2.jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)), [Klewis425](https://commons.wikimedia.org/wiki/File:Single_Leg_Bridge.jpg) ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)), [Nenad Stojkovic](https://commons.wikimedia.org/wiki/File:Woman_doing_squat_workout_in_gym_with_barbell.jpg) ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)). Photos non retouchées, éventuellement affichées en miniature.

Gym Visual Studio : schémas vectoriels originaux embarqués, indicatifs, sans dérivation des illustrations RepDB. Ils ne constituent pas une validation professionnelle des mouvements.

## 9.1.3 — candidat non publié

74 nouvelles entrées génériques, valeurs nutritionnelles indicatives (pas un import vérifié de Ciqual), 8 recettes originales calculées par portion et 15 exercices machine candidats. Illustrations par [Food Icon Pack](https://foodiconpack.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Photographies de présentation Wikimedia Commons, crédits individuels dans les fiches. Nouvelles machines : [Open Exercise Illustrations](https://github.com/MarvinNazari/exercise-images), CC0, images générées par IA à vérifier techniquement avant publication. Pas de modification du schéma cloud. Les objectifs de 1 000 aliments, 150 recettes, 100 machines, les photographies de chaque aliment et la couverture féminine complète restent à atteindre. Les tests navigateur et la vérification des images sont requis avant mise en production.
