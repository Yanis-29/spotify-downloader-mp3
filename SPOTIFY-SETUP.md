# Configuration Spotify et hébergement gratuit

## Architecture : pas de serveur Netlify nécessaire

L'application utilise le flux officiel **Authorization Code with PKCE** directement dans le navigateur. Spotify documente ce flux pour les applications web qui ne peuvent pas conserver de Client Secret.

- Aucun Netlify Function n'est utilisé.
- Aucun Client Secret n'est placé dans GitHub.
- Le Client ID est un identifiant public, configuré dans `spotify-config.js`.
- Les jetons sont conservés dans `sessionStorage` et supprimés à la déconnexion ou à la fermeture de la session.
- Le site ne demande aucun scope privé : il vise uniquement les informations publiques des playlists.
- La playlist doit être accessible et publique.

## Configuration quand Spotify donne accès à une application

1. Crée une application dans le [Spotify Developer Dashboard](https://developer.spotify.com/dashboard), si tu remplis les conditions de Spotify.
2. Dans les réglages de l'application, ajoute la Redirect URI exacte du site. Exemple : `https://TON-SITE.netlify.app/`.
3. Copie le **Client ID** (pas le Client Secret).
4. Remplace la chaîne vide de `spotify-config.js` par ce Client ID.
5. Enregistre le fichier et laisse Netlify publier le site si ce dépôt est bien relié à ton projet Netlify.
6. Clique sur « Connecter Spotify », puis colle le lien de la playlist publique et clique sur « Importer la playlist ».

La Redirect URI doit correspondre exactement à l'adresse indiquée dans le Developer Dashboard. Le site utilise `window.location.origin + window.location.pathname` comme Redirect URI.

## Limites du niveau Spotify Personal (décembre 2026)

Spotify indique que les nouvelles applications commencent sur le niveau Personal :

- usage personnel, d'apprentissage et non commercial ;
- le propriétaire de l'application doit avoir Spotify Premium ;
- l'application est utilisable par le propriétaire et jusqu'à cinq utilisateurs supplémentaires inscrits dans la liste d'autorisation ;
- une intégration ouverte à tous nécessite le niveau Business, réservé aux entreprises enregistrées et soumis à vérification et approbation.

Si le propriétaire de l'application n'a pas Premium, ou si le compte utilisateur ne figure pas sur la liste autorisée, Spotify peut refuser l'appel API avec une erreur 403. **Ne paie pas un abonnement uniquement pour ce projet** : conserve les importations CSV/TXT et le catalogue Openverse si les conditions Spotify ne sont pas réunies.

Les conditions développeur Spotify exigent également que le titulaire ait la capacité juridique d'accepter l'accord développeur. Si tu es mineur, fais vérifier ces conditions par un parent ou un représentant légal avant toute inscription ou acceptation. Ne modifie pas ta date de naissance et ne contourne pas les conditions d'âge.

## Quotas Netlify : rester à 0 €

Sur le nouveau plan Free, Netlify indique 300 crédits par mois et une limite stricte :

- déploiement de production : 15 crédits ;
- Deploy Previews et branch deploys : 0 crédit ;
- bande passante et requêtes web : consommation supplémentaire selon l'usage.

Avec les **298 crédits disponibles** que tu as indiqués, un déploiement de production à 15 crédits laisserait environ 283 crédits, avant les autres usages du site.

Pour ne rien payer :
- reste sur le plan Free ;
- n'achète pas de packs de crédits ;
- n'active pas d'option de recharge ;
- si le quota est épuisé, attends le renouvellement du cycle gratuit ou publie temporairement avec GitHub Pages.

Le flux PKCE n'utilise pas de fonctions serveur et ne consomme donc pas de crédits de calcul Netlify Functions. Netlify facture cependant les déploiements de production, les requêtes et la bande passante sur le plan à crédits.

## Dépannage

- **Client ID manquant** : renseigne le Client ID dans `spotify-config.js`.
- **redirect_uri_mismatch** : compare caractère par caractère la Redirect URI du Developer Dashboard et l'adresse utilisée par le site.
- **403 Forbidden** : vérifie que le propriétaire de l'application Personal a Premium et que le compte autorisant l'application figure dans la liste des utilisateurs autorisés.
- **404 Not Found** : vérifie que le lien correspond à une playlist publique accessible.
- **429 Too Many Requests** : attends avant de relancer l'import.

## Données et droits

Le site importe uniquement les métadonnées accessibles (titres, artistes, albums et liens vers Spotify). Il ne télécharge pas les fichiers audio Spotify et ne tente pas de les extraire. Chaque titre importé renvoie vers sa page Spotify. Les fichiers MP3 de la section Openverse proviennent de sites tiers : vérifie la licence et les conditions sur la page d'origine.
