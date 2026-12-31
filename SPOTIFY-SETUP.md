# Configuration Spotify (PKCE) et hébergement gratuit

## Le site n'a pas besoin de Netlify Functions

L'application utilise le flux officiel **Authorization Code with PKCE** directement depuis le navigateur. Cela évite d'avoir un serveur Netlify, un Client Secret ou des fonctions Netlify. Seul le **Client ID** (qui n'est pas un secret) est nécessaire dans `spotify-config.js`.

Les jetons OAuth restent dans `sessionStorage` et sont effacés lorsque la session du navigateur se termine ou lorsque l'utilisateur clique sur Déconnecter. Le code utilise une vérification d'état OAuth et PKCE.

## Configuration quand Spotify donne accès à une application développeur

1. Crée une application dans le [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. Dans les paramètres de l'application, ajoute comme Redirect URI l'adresse exacte du site, avec son chemin. Par exemple : `https://TON-SITE.netlify.app/` ou l'URL GitHub Pages.
3. Copie le **Client ID**, jamais le Client Secret.
4. Colle le Client ID dans `spotify-config.js`, à la place de la chaîne vide.
5. Enregistre le fichier et republie le site.
6. Clique sur « Connecter Spotify », accepte l'autorisation demandée, puis colle le lien de ta playlist publique.

## Limites d'accès Spotify en décembre 2026

Les applications du niveau Personal sont destinées à l'usage personnel / non commercial. Spotify demande que le propriétaire de l'application possède Premium ; le propriétaire peut autoriser jusqu'à cinq autres utilisateurs. Pour une intégration ouverte à tous, Spotify demande un accès Business, avec entreprise enregistrée, vérification et approbation.

Si le compte développeur ne satisfait pas ces conditions, l'authentification ne pourra pas être activée. Ne paie rien pour contourner cette limite : conserve l'import CSV/TXT et le catalogue Openverse en attendant.

## Quotas Netlify : ne pas payer

L'offre Free de Netlify comprend 300 crédits par cycle mensuel, avec une limite stricte. Si le quota est épuisé, les sites sont mis en pause jusqu'au prochain renouvellement. Il n'y a pas de recharge possible sur l'offre Free. Ne passe pas à une offre payante et n'active pas de recharge.

Le flux PKCE ci-dessus n'utilise **aucune Netlify Function**, mais Netlify facture toujours certains usages du site statique, notamment 15 crédits par déploiement de production, les requêtes et la bande passante. Si tu as déjà épuisé le quota :
- les commits GitHub peuvent être conservés ;
- Netlify ne publiera pas le nouveau déploiement tant que le quota n'aura pas été renouvelé ;
- tu peux attendre le prochain cycle mensuel sans payer ;
- pour publier gratuitement en attendant, active GitHub Pages dans le dépôt : Settings → Pages → Deploy from a branch → main → /(root) → Save.

Les crédits de Netlify ne sont pas un abonnement caché : reste sur Free et ne renseigne aucun moyen de paiement pour ce projet.

## Données et droits

L'intégration lit seulement les métadonnées auxquelles l'utilisateur a autorisé l'accès. Elle ne télécharge pas les fichiers audio Spotify et n'essaie pas de les extraire. Les titres, artistes et pochettes Spotify sont soumis aux conditions et règles d'attribution Spotify.
