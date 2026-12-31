# TRACKLIST — Playlist Audio

Application web statique qui lit les métadonnées accessibles d'une playlist Spotify, recherche des fichiers MP3 répertoriés sous licences ouvertes et prépare une archive ZIP des fichiers que le navigateur peut effectivement récupérer.

## Fonctionnement

1. Colle un lien de playlist Spotify publique.
2. Autorise l'application avec le flux Authorization Code with PKCE.
3. Le site importe les titres, artistes et liens Spotify accessibles par l'API.
4. Le site recherche chaque piste dans le catalogue audio Openverse en filtrant les formats MP3 et les licences ouvertes connues.
5. Les correspondances candidates, les titres sans correspondance et les recherches non vérifiées sont séparés.
6. Clique sur « Télécharger le ZIP » pour récupérer les fichiers candidats accessibles. Un fichier ATTRIBUTIONS.txt est ajouté à l'archive.
7. Les fichiers qui échouent (CORS, lien bloqué, fichier trop volumineux ou réponse qui n'est pas un MP3) apparaissent dans « Non téléchargeables ».

## Limites importantes

- Le site ne télécharge pas les flux audio Spotify et ne contourne pas les protections Spotify.
- Les fichiers du ZIP proviennent de tiers répertoriés par Openverse. Une correspondance textuelle ne garantit pas qu'il s'agit du même enregistrement que dans la playlist.
- Openverse ne garantit pas l'exactitude des licences fournies par les sources. Vérifie la licence et les conditions sur le site d'origine avant toute utilisation.
- Un hébergeur peut bloquer les téléchargements directs depuis le navigateur par CORS. Dans ce cas, le fichier est listé comme non téléchargeable et n'est pas ajouté au ZIP.
- Le ZIP est limité à 35 Mo par MP3 et 150 Mo par archive pour éviter une consommation mémoire excessive dans le navigateur.
- La recherche est limitée à 150 titres par session et espacée pour respecter les limites du catalogue gratuit. Les titres non traités sont marqués « Non vérifiés », pas « indisponibles ».
- Les applications Spotify Personal exigent Premium pour leur propriétaire et sont limitées au propriétaire ainsi qu'à cinq autres utilisateurs autorisés. Pour une intégration ouverte à tous, Spotify demande un accès Business accordé aux entreprises admissibles.
- Le code OAuth PKCE ne contient aucun Client Secret. Les jetons restent dans la session du navigateur.

## Configuration Spotify

1. Crée une application dans le Spotify Developer Dashboard si tu remplis les conditions d'accès.
2. Ajoute la Redirect URI exacte du site Netlify dans les réglages de l'application.
3. Copie son Client ID dans spotify-config.js.
4. Redéploie le site.
5. Connecte-toi à Spotify, puis importe une playlist publique.

Ne renseigne jamais un Client Secret dans GitHub. Si les conditions Spotify Personal ne sont pas réunies, n'achète pas Premium uniquement pour ce projet : garde le site en attente ou utilise un jeu de données dont tu détiens les droits.

## Hébergement gratuit

Le site est statique : aucune Netlify Function, aucun build et aucun serveur séparé ne sont requis. Dans Netlify, utilise la branche main, une commande de build vide et le dossier de publication « . ». Reste sur l'offre Free et n'active aucun paiement ou recharge.

## Licence

Le code est distribué sous MIT. Les fichiers audio référencés par Openverse conservent leurs propres licences : la licence MIT du code ne s'applique pas à ces enregistrements.
