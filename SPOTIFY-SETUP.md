# Mise en route

## Ce que fait le site

Tracklist importe les métadonnées accessibles d'une playlist Spotify et cherche des fichiers MP3 dans Openverse. Il ne récupère pas l'audio Spotify. Le résultat est séparé entre « MP3 trouvés » (correspondances candidates à vérifier) et « Non trouvés ».

## Spotify

Le flux Authorization Code with PKCE fonctionne dans le navigateur sans Client Secret. Le propriétaire de l'application doit cependant respecter les conditions du niveau Spotify Personal : compte Premium, usage non commercial et maximum de cinq utilisateurs ajoutés, en plus du propriétaire. Une application destinée au public nécessite un accès Business accordé par Spotify à une entreprise enregistrée et vérifiée.

Si tu n'as pas Premium, ne paie pas pour ce projet. L'import Spotify restera inactif tant que tu ne disposes pas d'une application développeur autorisée. Le site indique cette limite au lieu de prétendre que l'import fonctionne.

## Client ID et Redirect URI

1. Spotify Developer Dashboard : crée ou ouvre ton application.
2. Ajoute l'URL de ton site Netlify, par exemple https://spotify-downloader-mp3.netlify.app/, comme Redirect URI exacte.
3. Mets le Client ID dans spotify-config.js.
4. N'ajoute jamais le Client Secret dans le dépôt.
5. Déploie le commit sur Netlify.

Aucun scope privé n'est demandé. Le jeton est utilisé pour les informations publiques uniquement.

## Sources audio

Openverse effectue une recherche par titre et artiste, filtrée sur MP3 et les licences ouvertes courantes. Les résultats restent des correspondances candidates : vérifie la licence et la page d'origine. Le bouton « Ouvrir le MP3 » ouvre le fichier chez l'hébergeur ; selon le navigateur et le serveur, il peut s'ouvrir dans un lecteur au lieu d'être enregistré automatiquement.

Openverse ne certifie pas l'exactitude des licences. Ne considère jamais une étiquette de licence comme une garantie juridique sans consulter la source. L'API publique applique des limites de requêtes ; le site espace les demandes et s'arrête lorsqu'une limite est atteinte.

## Netlify gratuit

Le site n'utilise aucune Netlify Function. Il est publié depuis le fichier index.html à la racine. Reste sur Free : ne souscris pas à un plan payant et n'achète pas de crédits. Si le quota gratuit est atteint, attends son renouvellement ; ne dépense rien pour ce projet.
