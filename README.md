# Tracklist — Playlist Matcher

Application web statique qui lit les métadonnées accessibles d'une playlist Spotify, recherche des fichiers MP3 répertoriés sous licences ouvertes dans Openverse, et sépare les titres pour lesquels aucune correspondance n'a été trouvée.

## Fonctionnement

1. Colle un lien de playlist Spotify publique.
2. Autorise l'application avec le flux Authorization Code with PKCE.
3. Le site importe les titres, artistes et liens Spotify accessibles par l'API.
4. Le site recherche chaque piste dans le catalogue audio Openverse en filtrant les formats MP3 et les licences ouvertes connues.
5. Les correspondances candidates et les titres sans source MP3 trouvée sont affichés séparément.
6. Tu peux consulter la licence et la page d'origine avant d'ouvrir le fichier MP3. La liste des titres sans résultat peut être exportée en TXT.

## Limites importantes

- Ce site ne télécharge pas les flux audio Spotify et ne contourne pas les protections Spotify. Les règles officielles interdisent de faciliter le téléchargement de contenu Spotify ou le « stream ripping ».
- Les fichiers affichés proviennent de tiers répertoriés par Openverse. Une correspondance textuelle n'est pas une garantie qu'il s'agit de l'enregistrement original.
- Openverse ne garantit pas l'exactitude des licences fournies par les sources. Vérifie la licence et les conditions sur le site d'origine avant toute utilisation.
- La recherche ne peut pas garantir qu'une version MP3 libre existe pour chaque piste. Les titres sans correspondance candidate sont rangés dans « Non trouvés ».
- L'API Spotify est soumise à ses conditions et à ses quotas. Les applications Personal exigent Premium pour leur propriétaire et sont limitées au propriétaire ainsi qu'à cinq autres utilisateurs autorisés. Pour une intégration ouverte à tous, Spotify demande un accès Business accordé aux entreprises admissibles.
- Le code OAuth PKCE ne contient aucun Client Secret. Les jetons restent dans la session du navigateur.
- La recherche Openverse anonyme est soumise à une limite de requêtes. Le site espace les recherches et s'arrête si l'API répond 429.

## Configuration Spotify

1. Crée une application dans le Spotify Developer Dashboard si tu remplis les conditions d'accès.
2. Ajoute la Redirect URI exacte du site Netlify dans les réglages de l'application.
3. Copie son Client ID dans spotify-config.js.
4. Redéploie le site.
5. Connecte-toi à Spotify, puis importe une playlist publique.

Ne renseigne jamais un Client Secret dans GitHub. Si les conditions Spotify Personal ne sont pas réunies, n'achète pas Premium uniquement pour ce projet : garde le site en attente ou utilise un jeu de données dont tu détiens les droits.

## Hébergement gratuit

Le site est statique : aucune Netlify Function, aucun build et aucun serveur séparé ne sont requis. Dans Netlify, utilise la branche main, une commande de build vide et le dossier de publication « . ». Reste sur l'offre Free et n'active aucun paiement ou recharge de crédits.

## Licence

Le code de ce projet est distribué sous MIT. Les fichiers audio référencés par Openverse conservent leurs propres licences : la licence MIT du code ne s'applique pas à ces enregistrements.
