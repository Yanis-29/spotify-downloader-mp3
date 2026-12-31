# Configuration et utilisation de TRACKLIST

## Vue d'ensemble

Le site est une application statique publiée depuis GitHub/Netlify. Il n'utilise aucune Netlify Function, aucun serveur séparé et aucun Client Secret.

## Spotify

Le site utilise Authorization Code with PKCE dans le navigateur pour lire les métadonnées accessibles d'une playlist publique. Le Client ID est à renseigner dans spotify-config.js. Ne place jamais de Client Secret dans le dépôt.

Les applications Spotify Personal exigent Premium pour leur propriétaire et sont limitées au propriétaire et à cinq autres utilisateurs autorisés. Si tu ne remplis pas les conditions, ne paie pas uniquement pour ce projet. L'import Spotify restera inactif tant qu'une application développeur autorisée n'est pas disponible.

## Recherche et archive ZIP

Openverse est interrogé par titre et artiste avec un filtre MP3 et une liste de licences ouvertes. Les correspondances restent des candidates : vérifie la licence, le créateur et la page d'origine.

Le bouton « Télécharger le ZIP » récupère les URLs de fichiers depuis le navigateur. Les sites tiers doivent autoriser les requêtes CORS pour que cela fonctionne. Si un hébergeur bloque l'accès, son fichier sera affiché dans « Non téléchargeables ». Le site ne contourne pas ces restrictions.

L'archive contient les MP3 récupérés et un fichier ATTRIBUTIONS.txt. Limites actuelles : 35 Mo par fichier, 150 Mo par ZIP et 150 recherches de morceaux par session. Les recherches qui dépassent les limites du catalogue sont indiquées « Non vérifiées ».

## Netlify gratuit

Le site n'utilise aucune Netlify Function. Reste sur l'offre Free : ne souscris pas à un plan payant et n'achète pas de crédits. Si le quota gratuit est atteint, attends son renouvellement ; ne dépense rien pour ce projet.

Dans Netlify, garde main, une commande de build vide et Publish directory « . ».
