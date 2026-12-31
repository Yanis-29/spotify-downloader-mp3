# TRACKLIST — Import de playlists

Site web statique avec une petite fonction Netlify pour lire les métadonnées publiques des playlists Spotify, puis rechercher des fichiers audio répertoriés sous licences ouvertes.

## Utilisation

1. Colle le lien d’une playlist Spotify publique et clique sur **Importer la playlist**.
2. Si l’aperçu public ne renvoie pas tous les titres, colle une liste de morceaux dans la seconde zone. Le format conseillé est **Titre — Artiste**, une ligne par morceau. Les tableaux copiés depuis Spotify avec des colonnes séparées par des tabulations sont aussi acceptés.
3. TRACKLIST recherche des correspondances dans le catalogue audio Openverse.
4. Les résultats sont séparés entre correspondances possibles, titres sans résultat, téléchargements bloqués et titres non vérifiés.
5. Le bouton ZIP regroupe les fichiers tiers effectivement accessibles et ajoute un fichier `ATTRIBUTIONS.txt`.

## Import Spotify sans Client ID

Le site n'utilise plus OAuth, Client ID ni Client Secret. La fonction `netlify/functions/spotify-playlist.mjs` utilise le paquet open source [spotify-url-info](https://github.com/microlinkhq/spotify-url-info) pour lire les métadonnées exposées par l'aperçu public Spotify.

Cela fonctionne uniquement avec les playlists publiques et peut renvoyer une liste partielle (l'aperçu Spotify peut être limité). Si la liste est tronquée ou inaccessible, le champ de collage permet de continuer sans identifiant. Comme cette méthode s'appuie sur le format de la page publique Spotify, une modification côté Spotify peut casser l'import automatique.

## Limites importantes

- Le site ne télécharge pas les flux audio protégés de Spotify et ne contourne pas leurs protections.
- Les fichiers audio recherchés proviennent de catalogues tiers et non de Spotify. Une correspondance textuelle ne garantit pas qu'il s'agit du même enregistrement ou de la même interprétation.
- Les licences Openverse sont issues des métadonnées des sources. Vérifie la licence et les conditions sur la page d'origine avant de réutiliser un fichier.
- Certains hébergeurs bloquent le téléchargement direct depuis le navigateur (CORS). Ces fichiers sont affichés comme non téléchargeables ; le site ne contourne pas ce blocage.
- Limites du ZIP : 35 Mo par fichier et 150 Mo par archive.
- La recherche Openverse est limitée à 150 titres par session, espacée d’environ 3,2 secondes et plafonnée localement à 180 appels par jour. ccMixter et Internet Archive essaient aussi une recherche par titre seul si la recherche titre+artiste est trop large. En cas de limitation du catalogue, le reste est classé « Non vérifié ».

## Déploiement gratuit

Le dépôt contient `netlify.toml`, `package.json` et la fonction Netlify. Connecte le dépôt GitHub à Netlify et conserve l'offre **Free**. Le plan Free possède un plafond strict de crédits : les fonctions, requêtes et déploiements de production consomment des crédits, mais l'offre Free n'active pas de recharge payante automatique. Ne passe pas à une offre payante et n'active pas d'option d'achat de crédits.

## Projets open source consultés

- [spotify-url-info](https://github.com/microlinkhq/spotify-url-info) — métadonnées Spotify obtenues à partir de liens publics sans clé API.
- [playlist-exporter](https://github.com/ARGRA-cpu/playlist-exporter) — exemple d'import par copier-coller de titres, sans compte ni serveur.

## Licence

Le code du site est distribué sous MIT. Les fichiers audio tiers conservent leurs licences propres ; la licence du code ne s'applique pas à ces enregistrements.


## Si des titres apparaissent « Non vérifiés »

L'import Spotify et les recherches complémentaires ccMixter / Internet Archive passent par des fonctions Netlify. Si le quota de crédits Netlify est épuisé, Netlify met le site et ses fonctions en pause : ces requêtes ne peuvent alors plus répondre. Les titres concernés restent volontairement « Non vérifiés » (ce n'est pas la preuve qu'ils sont introuvables). Sur l'offre Free, il faut attendre le début du prochain cycle de facturation pour que les projets reprennent ; aucun achat de crédits n'est possible sur Free. Le site affiche désormais un message qui distingue ce cas d'une absence réelle de résultat.
