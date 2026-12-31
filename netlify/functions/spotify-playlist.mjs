import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const createSpotifyUrlInfo = require("spotify-url-info");
const spotifyInfo = createSpotifyUrlInfo(fetch);

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=60, s-maxage=300",
      "x-content-type-options": "nosniff"
    }
  });
}

export default async function handler(request) {
  if (request.method !== "GET") {
    return json({ error: "Méthode non autorisée." }, 405);
  }

  const requestUrl = new URL(request.url);
  const input = requestUrl.searchParams.get("url") || "";
  let playlistUrl;

  try {
    const parsed = new URL(input);
    if (
      parsed.protocol !== "https:" ||
      !["open.spotify.com", "www.open.spotify.com"].includes(parsed.hostname)
    ) {
      return json({ error: "Seuls les liens de playlists publiques Spotify sont acceptés." }, 400);
    }

    const match = parsed.pathname.match(/^\/playlist\/([A-Za-z0-9]{10,40})(?:\/|$)/);
    if (!match) {
      return json({ error: "Lien de playlist Spotify invalide." }, 400);
    }

    playlistUrl = "https://open.spotify.com/playlist/" + match[1];
  } catch {
    return json({ error: "Adresse de playlist invalide." }, 400);
  }

  try {
    const details = await spotifyInfo.getDetails(playlistUrl, {
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; Tracklist/1.0; +https://spotify-downloader-mp3.netlify.app/)",
        "accept-language": "fr-FR,fr;q=0.9,en;q=0.7"
      }
    });

    const tracks = (Array.isArray(details.tracks) ? details.tracks : [])
      .filter((track) => track && typeof track.name === "string" && track.name.trim())
      .map((track) => {
        const uri = typeof track.uri === "string" ? track.uri : "";
        const id = uri.startsWith("spotify:track:") ? uri.slice("spotify:track:".length) : "";
        return {
          title: track.name.trim(),
          artist: typeof track.artist === "string" ? track.artist.trim() : "",
          spotifyUrl: id ? "https://open.spotify.com/track/" + id : ""
        };
      });

    if (!tracks.length) {
      return json({
        error: "Spotify n’a renvoyé aucun titre. La playlist est peut-être privée ou l’aperçu public est momentanément indisponible."
      }, 502);
    }

    return json({
      name: typeof details.preview?.title === "string" ? details.preview.title : "Playlist Spotify",
      tracks,
      limited: tracks.length >= 100,
      count: tracks.length,
      source: "Métadonnées publiques de l’aperçu Spotify"
    });
  } catch {
    return json({
      error: "L’aperçu public Spotify n’a pas pu être lu. Réessaie plus tard ou colle directement les titres dans le champ prévu."
    }, 502);
  }
}
