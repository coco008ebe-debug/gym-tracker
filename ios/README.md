# GYM TRACKER iOS — Live Activities
Prototype natif non compilé. Nécessite macOS, Xcode et XcodeGen.
1. Installer Xcode et XcodeGen (brew install xcodegen).
2. Dans ios/, lancer xcodegen generate.
3. Ouvrir GymTracker.xcodeproj, choisir son équipe de signature pour les deux cibles et adapter les identifiants si nécessaire.
4. Connecter l’iPhone, sélectionner GymTracker et lancer Run.
5. Autoriser les activités en direct si nécessaire, démarrer une séance, puis quitter l’application pour voir la Dynamic Island.
Les données WebKit sont séparées de Safari : exporter/importer une sauvegarde si nécessaire. L’activité native utilise les dates système pour les chronomètres, sans serveur push. Les transitions nécessitent une action dans l’app. Aucun certificat ni secret n’est inclus.
