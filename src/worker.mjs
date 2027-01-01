// Point d'entrée Cloudflare Workers.
// Les fonctions de netlify/functions utilisent les objets Request/Response
// standards : elles sont partagées telles quelles par les deux hébergeurs.
import audioSearch from "../netlify/functions/audio-search.mjs";
import spotifyPlaylist from "../netlify/functions/spotify-playlist.mjs";
import catalogHealth from "../netlify/functions/catalog-health.mjs";

// Les chemins Netlify sont conservés : le front-end reste identique partout.
const routes = new Map([
  ["/.netlify/functions/audio-search", audioSearch],
  ["/.netlify/functions/spotify-playlist", spotifyPlaylist],
  ["/.netlify/functions/catalog-health", catalogHealth]
]);

export default {
  async fetch(request, env) {
    const handler = routes.get(new URL(request.url).pathname);
    return handler ? handler(request, env) : env.ASSETS.fetch(request);
  }
};
