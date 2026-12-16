# Native Push — 10.8.1 (candidate non déployée)

Ce Worker indépendant prépare les notifications Web Push réelles, avec stockage D1 dédié, authentification via la lecture du compte existant (aucune migration ni écriture Supabase), VAPID et événements prédéfinis uniquement. Le code est inactif tant que push-config.json ne contient pas l'URL de production.

## Configuration par le propriétaire Cloudflare (offre gratuite uniquement)
1. Dans push-worker : npm install. Copier wrangler.example.jsonc vers wrangler.jsonc.
2. npx wrangler login ; npx wrangler d1 create gym-native-push. Insérer l'identifiant de la base dans wrangler.jsonc.
3. npx wrangler d1 execute gym-native-push --remote --file schema.sql.
4. Générer UNE paire VAPID P-256 avec npx web-push generate-vapid-keys (ne jamais commiter la clé privée). Enregistrer avec npx wrangler secret put VAPID_PUBLIC_KEY et npx wrangler secret put VAPID_PRIVATE_KEY.
5. npm run deploy. Vérifier la compatibilité effective du paquet, le cron, les quotas gratuits et la réception sur un compte test. Ne pas activer de plan payant.
6. Renseigner l'URL https://...workers.dev dans le push-config.json public, après vérification de l'origine, puis déployer le frontend. Ne jamais mettre de token ni de secret dans ce fichier.
7. Sur iPhone : ajouter l'application à l'accueil, ouvrir l'icône et accepter l'autorisation. Réglages → Notifications Studio → Activer Web Push → Test à distance. Verrouiller le téléphone et vérifier le centre système.

## Périmètre
Test distant différé (cron toutes les minutes, sans garantie de ponctualité) et rappels t0/t1/n0/n1/n2/n3 pour la journée courante, recalculés à l'ouverture et pendant l'utilisation. Les rappels programmés n'ont pas accès aux actions réalisées depuis un autre appareil. Les autres événements, particulièrement messages et changements de classement en arrière-plan, restent à raccorder à une source autorisée d'événements serveur. Aucun accès aux données d'amis par ce Worker. Le test et les rappels distants ne sont pas validés en production. La limite gratuite CPU/cron peut nécessiter un autre mode de planification après essai. Dépendances et déploiement à tester sur Cloudflare avant publication. Le backend ne reçoit que l'identifiant du compte, l'abonnement, les types et heures de rappels, les préférences son/confidentialité. Désactiver l'abonnement sur l'appareil en cas de déconnexion.
