function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

export default async function handler(request) {
  if (request.method !== "GET") return json({ error: "Méthode non autorisée." }, 405);
  return json({
    error: "L’import automatique par URL Spotify n’est pas disponible. Colle la liste des titres ou importe un fichier CSV/TXT dans Tracklist."
  }, 410);
}
