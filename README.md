# Spotify Downloader MP3 — Playlist Studio

**Playlist Studio** est une petite application web en français pour organiser une liste de morceaux et écouter des fichiers MP3 déjà présents sur ton appareil.

Projet indépendant, non affilié à Spotify.

## Fonctionnalités

- Importer une liste de morceaux depuis un fichier CSV ou TXT.
- Coller des lignes au format \`Artiste - Titre\` ou simplement \`Titre\`.
- Rechercher dans la bibliothèque et retirer les morceaux individuellement.
- Ignorer les doublons lors de l'import.
- Enregistrer la bibliothèque dans le navigateur avec \`localStorage\`.
- Exporter les titres au format CSV ou TXT.
- Sélectionner et écouter localement des fichiers MP3.
- Ouvrir un lien public de playlist Spotify dans un nouvel onglet.
- Interface responsive, en français et sans dépendance externe.

## Important : limites Spotify

Cette version **ne télécharge pas de fichiers audio depuis Spotify** et ne récupère pas automatiquement les titres d'une playlist à partir de son URL. Un lien de playlist ne donne pas, à lui seul, accès aux métadonnées complètes ni aux fichiers MP3. Le site ne demande aucune connexion Spotify et ne contourne pas les protections d'accès.

Pour remplir la bibliothèque, importe un fichier CSV/TXT contenant les titres ou colle-les manuellement. Pour écouter de la musique, sélectionne des fichiers MP3 que tu possèdes déjà et que tu es autorisé à utiliser.

## Utilisation sur ordinateur

Aucune installation n'est nécessaire :

1. Ouvre le dépôt GitHub.
2. Télécharge le projet ou clone-le.
3. Ouvre le fichier \`index.html\` dans un navigateur récent.
4. Importe une liste CSV/TXT, colle des titres ou charge quelques fichiers MP3.

Les morceaux sont stockés dans le stockage local du navigateur. Les fichiers audio ne sont pas téléversés. Les fichiers MP3 doivent être resélectionnés après avoir fermé ou rechargé la page.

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

- Ajouter plusieurs playlists et des dossiers.
- Améliorer l'association entre titres et fichiers audio locaux.
- Importer les métadonnées depuis des exports personnels ou des sources disposant d'un accès autorisé.
- Ajouter d'autres plateformes au moyen de connecteurs conformes à leurs conditions d'utilisation.
- Ajouter des tests automatisés et une meilleure gestion des sauvegardes.

## Licence

Ce projet est distribué sous licence MIT. Voir le fichier \`LICENSE\`.
