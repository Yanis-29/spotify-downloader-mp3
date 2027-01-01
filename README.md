# TRACKLIST — Import de playlists

[![CI](https://github.com/Yanis-29/spotify-downloader-mp3/actions/workflows/ci.yml/badge.svg)](https://github.com/Yanis-29/spotify-downloader-mp3/actions/workflows/ci.yml)

Application web qui lit les **titres et artistes** d'une playlist Spotify publique, puis cherche des fichiers audio publiés sous **licences ouvertes** dans Openverse, Jamendo, ccMixter et Internet Archive.

> TRACKLIST ne télécharge pas l'audio protégé de Spotify et ne contourne aucune protection. Projet indépendant, non affilié à Spotify.

## Fonctionnalités

- Import d'une playlist Spotify publique, sans compte ni clé API (100 titres au maximum).
- Saisie par copier-coller pour les playlists plus longues, sans doublons.
- Recherche dans Openverse, Jamendo (si configuré), ccMixter et Internet Archive.
- Filtrage des licences Creative Commons et du domaine public.
- Résultats séparés : correspondances possibles, non téléchargeables et **non vérifiés**.
- Archive ZIP avec les fichiers accessibles et un fichier `ATTRIBUTIONS.txt`.
- Interface adaptée au téléphone.

Un morceau n'est classé « Aucun MP3 trouvé » que si toutes les recherches ont abouti. Dès qu'un catalogue échoue, il reste « Non vérifié ».

## Architecture

```
index.html                interface (HTML, CSS, JavaScript)
netlify/functions/        fonctions serveur, partagées par les deux hébergeurs
  spotify-playlist.mjs    GET  /.netlify/functions/spotify-playlist?url=…
  audio-search.mjs        POST /.netlify/functions/audio-search
src/worker.mjs            point d'entrée Cloudflare Workers
scripts/build.mjs         copie le site dans dist/
tests/                    tests des routes et des erreurs (sans réseau)
wrangler.jsonc            configuration Cloudflare
netlify.toml              configuration Netlify (solution de secours)
```

Les chemins `/.netlify/functions/…` sont conservés sur Cloudflare pour que l'interface reste identique.

## Installation

Node.js 22.19 ou plus récent est nécessaire.

```bash
git clone https://github.com/Yanis-29/spotify-downloader-mp3
cd spotify-downloader-mp3
npm ci
npm run dev      # http://localhost:8787
```

## Configuration

Jamendo est une source optionnelle qui nécessite un `client_id` développeur (API de lecture). Les autres catalogues fonctionnent sans cette configuration. Pour activer Jamendo sur Cloudflare, crée une application en lecture seule sur le portail développeur Jamendo, récupère son `client_id`, puis exécute `npx wrangler secret put JAMENDO_CLIENT_ID` depuis le dépôt. Le `client_id` est un identifiant d’application, pas un mot de passe ; ne publie pas de secret de compte. Sans cet identifiant, le diagnostic affiche « non configuré » et la recherche continue avec les autres catalogues.

## Tests

```bash
npm test         # routes, licences et gestion des pannes
npm run check    # compile le Worker sans le publier
```

GitHub Actions lance ces deux commandes sur chaque pull request et sur `main`.

## Déploiement

### Cloudflare Workers (principal)

Le site utilise [Workers avec Static Assets](https://developers.cloudflare.com/workers/static-assets/).

1. Dans le tableau de bord Cloudflare : **Workers & Pages → Create application → GitHub**.
2. Choisir ce dépôt. Le nom du Worker doit être `spotify-downloader-mp3`, comme dans `wrangler.jsonc`.
3. Garder la commande de déploiement `npx wrangler deploy`, puis **Save and Deploy**.

Ensuite, [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) redéploie à chaque push sur `main`.

### Netlify (secours)

`netlify.toml` reste en place. Sur l'offre gratuite, chaque déploiement de production consomme des crédits. Ajouter `[skip netlify]` au message d'un commit évite de reconstruire le site Netlify.

## Limites

- 35 Mo par fichier, 150 Mo par archive, 150 recherches par session.
- Openverse : un appel toutes les 3,2 s environ, 180 par jour et par navigateur. Jamendo : API officielle avec `client_id`, et seuls les titres dont `audiodownload_allowed` est vrai et dont la licence Creative Commons est reconnue sont retenus.
- Offre gratuite Cloudflare : 100 000 appels de Worker par jour, 10 ms de CPU et 50 sous-requêtes par appel ([limites](https://developers.cloudflare.com/workers/platform/limits/)). Les fichiers statiques sont gratuits et illimités.
- L'import Spotify dépend du format de l'aperçu public : Spotify peut le modifier ou le bloquer.
- Une correspondance de titre ne garantit pas qu'il s'agit du même enregistrement. Vérifier la licence sur la page d'origine avant toute réutilisation.
- Certains hébergeurs bloquent le téléchargement depuis le navigateur (CORS).

## Crédits

[spotify-url-info](https://github.com/microlinkhq/spotify-url-info) lit les métadonnées publiques. [playlist-exporter](https://github.com/ARGRA-cpu/playlist-exporter) a servi d'exemple pour l'import par copier-coller.

## Licence

Code sous licence MIT (voir [LICENSE](LICENSE)). Les fichiers audio tiers gardent leurs propres licences.
