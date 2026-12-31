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
- Ouvrir un lien public de playlist Spotify dans un nouvel onglet.
- Interface responsive, en français et sans dépendance JavaScript externe.

## Important : Spotify et les droits d'auteur

Cette application **ne télécharge pas de fichiers audio depuis Spotify**. L'import automatique des métadonnées de playlist est prévu pour une prochaine étape. Pour cette fonction, la playlist devra être publique afin que l'application puisse lire les éléments rendus accessibles par Spotify. Il faudra également un backend pour conserver le Client Secret Spotify en sécurité : il ne doit jamais être placé dans le code JavaScript public du navigateur. Cette lecture des métadonnées ne donne pas accès aux fichiers audio MP3. Le site ne demande pas à l'utilisateur de connecter son compte personnel et ne contourne pas les protections d'accès.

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
4. Importe une liste CSV/TXT, colle des titres ou charge quelques fichiers MP3.
5. Pour chercher des musiques sous licence ouverte, utilise la section « Explorer le catalogue audio ».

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
