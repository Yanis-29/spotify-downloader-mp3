# TRACKLIST

> **STATUT : ABANDONNÉ — 2 janvier 2027**
>
> Ce projet est arrêté et n'est plus maintenu. **La version en ligne ne fonctionne plus** : le Worker Cloudflare a été supprimé et le site hébergé n'est plus disponible. Le dépôt est conservé publiquement comme archive du travail réalisé. Le code présent ici n'est pas garanti fonctionnel et aucun correctif, mise à jour ou support n'est prévu.
>
> Voir [ABANDONED.md](ABANDONED.md) pour l'historique de l'abandon.


[![CI](https://github.com/Yanis-29/spotify-downloader-mp3/actions/workflows/ci.yml/badge.svg)](https://github.com/Yanis-29/spotify-downloader-mp3/actions/workflows/ci.yml)

Tracklist peut ouvrir un lien de playlist Spotify dans un nouvel onglet. L'utilisateur fournit ensuite les titres par copier-coller ou via un fichier CSV/TXT ; Tracklist recherche les MP3 proposés au téléchargement sous licences ouvertes, puis crée une archive ZIP avec les crédits.

## Utilisation

1. Colle le lien Spotify dans le champ dédié et ouvre la playlist dans un nouvel onglet. Tracklist ne lit pas automatiquement les données Spotify.
2. Tu peux aussi importer un fichier CSV ou TXT. Les tableaux avec colonnes Titre/Artiste sont acceptés.
3. Lance la recherche. Les correspondances, absences et erreurs de catalogue sont séparées.
4. Télécharge les fichiers trouvés dans une archive ZIP. Un fichier `ATTRIBUTIONS.txt` est ajouté avec les informations de source et de licence.

Le champ de lien sert à ouvrir la playlist Spotify ; il ne lit pas son contenu. Pour alimenter Tracklist, copie les titres depuis la playlist et colle-les au format `Titre — Artiste`, ou importe un CSV/TXT. Tracklist n'utilise ni scraping, ni l'API Spotify.

## Sources audio

- Openverse : recherche de fichiers audio identifiés comme MP3 et associés à une licence ouverte.
- ccMixter : métadonnées de piste, informations de licence et fichiers MP3.
- Internet Archive : recherche d'éléments audio et vérification des fichiers MP3.
- Jamendo : source facultative, activée uniquement avec le secret Worker `JAMENDO_CLIENT_ID`. Seuls les téléchargements explicitement autorisés par Jamendo et les licences Creative Commons reconnues sont retenus.

Une correspondance de titre n'est pas une garantie qu'il s'agit du même enregistrement. Vérifie la page d'origine et les conditions de licence avant toute réutilisation. Les sources peuvent être indisponibles ou bloquer le téléchargement direct depuis le navigateur (CORS) ; dans ce cas, le fichier est indiqué comme non téléchargeable.

## Architecture

```
index.html                         interface HTML/CSS/JavaScript
netlify/functions/audio-search.mjs recherche ccMixter, Internet Archive, Jamendo
netlify/functions/catalog-health.mjs diagnostic des sources
netlify/functions/spotify-playlist.mjs endpoint historique désactivé (HTTP 410)
src/worker.mjs                     code historique du Worker Cloudflare (déploiement supprimé)
scripts/build.mjs                  copie le site dans dist/
tests/                              tests Worker et interface
wrangler.jsonc                     configuration Cloudflare Workers
netlify.toml                       configuration de secours Netlify
```

## Développement

Node.js 22.19 ou plus récent.

```bash
git clone https://github.com/Yanis-29/spotify-downloader-mp3
cd spotify-downloader-mp3
npm ci
npm test
npm run check
npm run dev
```

## Configuration facultative historique

La configuration ci-dessous est conservée à titre d'archive. Le projet est abandonné et aucun déploiement Cloudflare n'est actif.

Pour activer Jamendo, crée une application API en lecture seule sur le portail développeur Jamendo, puis configure le secret du Worker :

```bash
npx wrangler secret put JAMENDO_CLIENT_ID
```

Sans ce secret, Tracklist continue avec les autres catalogues.

## Limites techniques

- Jusqu'à 150 titres recherchés par session.
- L'API secondaire accepte 3 titres par requête.
- Openverse est interrogé progressivement pour respecter ses limites publiques.
- Chaque fichier MP3 est limité à 35 Mo et l'archive à 150 Mo.
- Le navigateur doit pouvoir accéder aux fichiers sources en CORS pour les placer dans le ZIP.
- Les données affichées viennent des métadonnées des catalogues et peuvent être incomplètes ou erronées.

Tracklist est un projet indépendant et n'est pas affilié à Spotify. Il ne télécharge pas l'audio protégé de Spotify et ne convertit pas les flux YouTube.

## Tests

`npm test` exécute les tests des routes, des licences, des réponses catalogue et du parseur de listes. `npm run check` vérifie la compilation du Worker sans le publier.
