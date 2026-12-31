# Configuration et utilisation de TRACKLIST

## Import public Spotify

Aucun Client ID, Client Secret, OAuth ou compte Premium n'est nécessaire. L'import automatique s'appuie sur les métadonnées exposées par l'aperçu public Spotify, via le paquet open source `spotify-url-info` dans une Netlify Function.

Seules les playlists publiques sont prises en charge. Le composant `spotify-url-info` expose au maximum 100 titres par playlist. Si le site atteint cette limite, colle les titres restants dans la seconde zone : ils sont ajoutés sans doublons. L'aperçu public peut aussi être temporairement indisponible si Spotify modifie son site. Le format conseillé est « Titre — Artiste », une ligne par morceau ; les tableaux séparés par des tabulations sont acceptés.

## Recherche et archive ZIP

Openverse est interrogé par titre et artiste. Si aucun résultat suffisamment proche n'est trouvé, le site interroge ensuite ccMixter et Internet Archive, en filtrant les MP3 répertoriés sous licences Creative Commons ou domaine public. Une correspondance textuelle n'est pas une garantie qu'il s'agit du même enregistrement. Vérifie le créateur, la source et la licence.

Le bouton ZIP récupère les fichiers tiers directement depuis le navigateur. Les sites tiers doivent autoriser les requêtes CORS. Si un hébergeur bloque l'accès, son fichier sera affiché dans « Non téléchargeables » ; le site ne contourne pas ce blocage.

Limites : 35 Mo par fichier, 150 Mo par archive et 150 recherches de morceaux par session. Openverse est interrogé une fois par titre, avec environ 3,2 secondes entre les appels et un plafond local de 180 appels par jour. ccMixter et Internet Archive essaient aussi le titre seul quand la recherche titre+artiste est trop large. En cas de limite ou d'erreur Openverse, les titres non traités sont indiqués « Non vérifiés ».

Le site ne télécharge pas l'audio protégé de Spotify.

## Netlify Free

Le dépôt comprend `netlify.toml`, `package.json` et `netlify/functions/spotify-playlist.mjs`. Netlify doit installer `spotify-url-info` puis publier le site et sa fonction.

L'offre Free est à 0 € mais les déploiements de production, requêtes et exécutions de fonctions utilisent le quota mensuel de crédits. Le plan Free a un plafond strict et pas de recharge automatique payante. Reste sur Free et n'active pas d'achat de crédits.


## Si des titres apparaissent « Non vérifiés »

L'import Spotify et les recherches complémentaires ccMixter / Internet Archive passent par des fonctions Netlify. Si le quota de crédits Netlify est épuisé, Netlify met le site et ses fonctions en pause : ces requêtes ne peuvent alors plus répondre. Les titres concernés restent volontairement « Non vérifiés » (ce n'est pas la preuve qu'ils sont introuvables). Sur l'offre Free, il faut attendre le début du prochain cycle de facturation pour que les projets reprennent ; aucun achat de crédits n'est possible sur Free. Le site affiche désormais un message qui distingue ce cas d'une absence réelle de résultat.
