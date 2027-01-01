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

async function probe(url, validate) {
  const started = Date.now();
  try {
    const response = await fetch(url, {
      headers: {
        accept: "application/json",
        "user-agent": "TRACKLIST/1.2 (+https://github.com/Yanis-29/spotify-downloader-mp3)"
      },
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) {
      return { status: "indisponible", httpStatus: response.status, elapsedMs: Date.now() - started };
    }
    const data = await response.json();
    if (!validate(data)) {
      return { status: "réponse_invalide", elapsedMs: Date.now() - started };
    }
    return { status: "ok", elapsedMs: Date.now() - started };
  } catch (error) {
    return {
      status: "indisponible",
      error: String(error?.message || "Erreur réseau").slice(0, 140),
      elapsedMs: Date.now() - started
    };
  }
}

export default async function handler(request, env = {}) {
  if (request.method !== "GET") return json({ error: "Méthode non autorisée." }, 405);

  const jamendoClientId = String(env?.JAMENDO_CLIENT_ID || "").trim();
  const jamendoUrl = new URL("https://api.jamendo.com/v3.0/tracks/");
  if (jamendoClientId) {
    jamendoUrl.search = new URLSearchParams({
      client_id: jamendoClientId,
      format: "json",
      limit: "1",
      search: "music"
    }).toString();
  }

  const checks = await Promise.all([
    probe(
      "https://api.openverse.org/v1/audio/?q=music&page_size=1",
      data => Array.isArray(data?.results)
    ),
    probe(
      "https://ccmixter.org/api/query?f=json&dataview=info&limit=1",
      data => Array.isArray(data) || Array.isArray(data?.items) || Array.isArray(data?.results)
    ),
    probe(
      "https://ccmixter.org/api/query?f=json&dataview=files&limit=1",
      data => Array.isArray(data) || Array.isArray(data?.items) || Array.isArray(data?.results)
    ),
    probe(
      "https://archive.org/advancedsearch.php?q=mediatype:audio%20AND%20licenseurl:(*http*)&fl[]=identifier&rows=1&output=json",
      data => Array.isArray(data?.response?.docs)
    ),
    jamendoClientId
      ? probe(jamendoUrl.toString(), data => Number(data?.headers?.code) === 0 && Array.isArray(data?.results))
      : Promise.resolve({ status: "non_configuré" })
  ]);

  return json({
    checkedAt: new Date().toISOString(),
    catalogs: {
      openverse: checks[0],
      ccmixter: {
        status: checks[1].status === "ok" && checks[2].status === "ok" ? "ok" : "indisponible",
        info: checks[1],
        files: checks[2]
      },
      internetArchive: checks[3],
      jamendo: checks[4]
    }
  });
}
