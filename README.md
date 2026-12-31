# Spotify Downloader MP3 — Playlist Studio

**Playlist Studio** est une application web en français pour organiser une liste de morceaux, rechercher des enregistrements audio sous licences ouvertes et écouter des fichiers MP3 locaux.

Projet indépendant, non affilié à Spotify.

## Fonctionnalités

- Importer une liste de morceaux depuis un fichier CSV ou TXT.
- Coller des lignes au format \`Artiste - Titre\` ou simplement \`Titre\`.
- Rechercher dans la bibliothèque et retirer les morceaux individuellement.
- Ignorer les doublons lors de l'import.
- Enregistrer la bibliothèque dans le navigateur avec \`localStorage\`.
- Exporter les titres au format CSV ou TXT.
- Sélectionner et écouter localement des fichiers MP3.
- Rechercher de l'audio ouvertement licencié via l'API Openverse.
- Afficher le créateur, la source, la licence et les liens de licence et de page d'origine.
- Ouvrir le fichier audio directement chez son hébergeur quand un lien MP3 est fourni.
- Autoriser Spotify avec PKCE et importer les métadonnées des playlists accessibles (titres, artistes, albums et liens Spotify).
- Interface responsive, en français et sans dépendance JavaScript externe.

## Important : Spotify et les droits d'auteur

Cette application **ne télécharge pas de fichiers audio depuis Spotify**. Elle utilise le flux d'autorisation officiel Spotify Authorization Code with PKCE pour lire les métadonnées publiques d'une playlist. Le code fonctionne côté navigateur : aucun Client Secret ni Netlify Function n'est nécessaire. Aucun accès aux playlists privées n'est demandé. Le propriétaire de l'application doit néanmoins disposer des autorisations développeur requises par Spotify. Le niveau Personal exige Premium pour le propriétaire, est réservé à un usage personnel non commercial et limite l'application au propriétaire ainsi qu'à cinq autres utilisateurs ajoutés.

Tu peux importer une liste de titres obtenue légalement, puis rechercher des enregistrements correspondants dans le catalogue de musique ouverte d'Openverse. Les résultats peuvent être des versions différentes (reprises, interprétations, extraits ou enregistrements historiques), et ne correspondent pas nécessairement à l'enregistrement de la playlist.

## Recherche Openverse : précautions importantes

- Openverse référence des fichiers hébergés par des sites tiers ; Openverse ne possède pas ces fichiers.
- Openverse indique que les informations de licence ne sont pas garanties. **Vérifie toujours la licence et les conditions sur la page d'origine avant de télécharger, partager ou réutiliser un fichier.**
- Respecte les conditions de chaque licence : attribution, restrictions d'usage commercial, absence de modification, partage à l'identique, etc.
- Les liens de téléchargement ouvrent l'hébergeur d'origine ; le site ne proxifie pas les fichiers et ne contourne pas les restrictions de leurs plateformes.
- Le projet utilise l'API Openverse de façon interactive, une recherche à la fois. Il ne scrape pas le catalogue et doit respecter ses limites et conditions d'utilisation.
- L'utilisation d'Openverse ne signifie pas que le projet est approuvé ou certifié par Openverse.

## Utilisation sur ordinateur

Aucune installation n'est nécessaire :

1. Ouvre le dépôt GitHub.
2. Télécharge le projet ou clone-le.
3. Ouvre le fichier \`index.html\` dans un navigateur récent.
4. Pour l'import Spotify, configure d'abord le Client ID dans `spotify-config.js` et la Redirect URI dans le tableau de bord Spotify. La playlist doit être publique ; l'application ne demande pas l'accès aux playlists privées.
5. Clique sur « Connecter Spotify », autorise l'accès, puis colle le lien de ta playlist publique.
6. Tu peux aussi importer une liste CSV/TXT, coller des titres ou charger des fichiers MP3 locaux.
7. Pour chercher des musiques sous licence ouverte, utilise la section « Explorer le catalogue audio ».

Les morceaux sont stockés dans le stockage local du navigateur. Les fichiers audio personnels ne sont pas téléversés. Les fichiers MP3 ajoutés manuellement doivent être resélectionnés après avoir fermé ou rechargé la page.

## Publication avec GitHub Pages

1. Dans le dépôt, ouvre **Settings → Pages**.
2. Sous **Build and deployment**, sélectionne **Deploy from a branch**.
3. Choisis la branche \`main\` et le dossier \`/(root)\`.
4. Clique sur **Save**.
5. Attends que GitHub Pages indique l'adresse du site dans cette même page.

Le fichier d'entrée est \`index.html\`, à la racine du dépôt.

## Structure

\`\`\`text
spotify-downloader-mp3/
├── index.html
├── README.md
├── LICENSE
└── .gitignore
\`\`\`

## Pistes d'évolution

- Améliorer l'association entre morceaux importés et résultats Openverse.
- Ajouter plusieurs playlists et des dossiers.
- Ajouter un export des crédits/attributions au format texte.
- Ajouter des tests automatisés et une meilleure gestion des sauvegardes.
- Ajouter d'autres catalogues uniquement avec leurs APIs officielles et en respectant les licences et conditions de téléchargement.

## Licence

Ce projet est distribué sous licence MIT. Voir le fichier \`LICENSE\`.

## Configuration Spotify et Netlify

Consulte [SPOTIFY-SETUP.md](./SPOTIFY-SETUP.md) pour la configuration PKCE, les limites d'accès Spotify et le déploiement sans payer. Le site n'utilise pas de Netlify Functions : l'authentification PKCE est réalisée directement dans le navigateur.

Pour les conditions d'accès Spotify et les instructions de configuration sans Netlify Functions, consulte [SPOTIFY-SETUP.md](./SPOTIFY-SETUP.md).
