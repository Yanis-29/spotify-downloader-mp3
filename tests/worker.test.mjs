import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import worker from "../src/worker.mjs";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const env = { ASSETS: { fetch: async () => new Response("asset") } };
const call = (path, init, workerEnv = env) => worker.fetch(new Request("https://exemple.test" + path, init), workerEnv);
const search = (tracks, workerEnv = env) => call("/.netlify/functions/audio-search", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ tracks })
}, workerEnv);
const playlist = url => call("/.netlify/functions/spotify-playlist?url=" + encodeURIComponent(url));
const track = { title: "Morceau Libre", artist: "Artiste" };

function mockCatalogues({ ccmixter = [], docs = [], metadata } = {}) {
  globalThis.fetch = async input => {
    const url = new URL(input);
    const reply = body => {
      if (body instanceof Error) throw body;
      return Response.json(body);
    };
    if (url.hostname === "ccmixter.org") {
      const view = url.searchParams.get("dataview");
      const rows = Array.isArray(ccmixter) ? ccmixter : null;
      if (view === "info") {
        return reply(rows ? rows.map(row => row.info || row) : (ccmixter.info || []));
      }
      if (view === "files") {
        const requestedId = url.searchParams.get("ids");
        if (rows) {
          const selected = rows.filter(row => !requestedId || String((row.info || row).upload_id) === requestedId);
          return reply(selected.flatMap(row => row.files || []));
        }
        return reply(ccmixter.files || []);
      }
      throw new Error("Vue ccMixter inattendue : " + view);
    }
    if (url.pathname === "/advancedsearch.php") return reply(docs instanceof Error ? docs : { response: { docs } });
    if (url.pathname.startsWith("/metadata/")) return reply(metadata ?? { files: [] });
    throw new Error("Source non prévue : " + url.hostname + url.pathname);
  };
}

async function firstResult(workerEnv = env) {
  const response = await search([track], workerEnv);
  assert.equal(response.status, 200);
  return (await response.json()).results[0];
}

function ccMixterRow(licenseUrl = "https://creativecommons.org/licenses/by/4.0/") {
  return {
    info: {
      license_url: licenseUrl,
      upload_id: "123",
      file_name: track.title,
      user_name: track.artist,
      file_page_url: "https://ccmixter.org/files/artiste/123"
    },
    files: [{
      upload_id: "123",
      files: [{
        download_url: "https://ccmixter.org/content/morceau.mp3",
        file_name: "morceau.mp3",
        file_format_info: { "default-ext": "mp3", mime_type: "audio/mpeg", "media-type": "audio" },
        file_rawsize: "1024"
      }]
    }]
  };
}

test("les autres chemins sont servis par les fichiers statiques", async () => {
  assert.equal(await (await call("/inconnu")).text(), "asset");
});

test("audio-search refuse les requêtes invalides", async () => {
  assert.equal((await call("/.netlify/functions/audio-search")).status, 405);
  assert.equal((await call("/.netlify/functions/audio-search", { method: "POST", body: "{" })).status, 400);
  assert.equal((await search([])).status, 400);
  assert.equal((await search([{ artist: "sans titre" }])).status, 400);
});

test("catalogues en panne : erreur explicite et état non confirmé", async () => {
  globalThis.fetch = async () => { throw new Error("réseau coupé"); };
  const result = await firstResult();
  assert.deepEqual(result.candidates, []);
  assert.deepEqual(result.providers, { ccmixter: "indisponible", internetArchive: "indisponible", jamendo: "non_configuré" });
  assert.ok(result.providerErrors.ccmixter.length > 0);
  assert.ok(result.providerErrors.internetArchive.length > 0);
});

test("ccMixter récupère séparément les infos, les licences et les fichiers", async () => {
  const calls = [];
  const row = ccMixterRow();
  globalThis.fetch = async input => {
    const url = new URL(input);
    if (url.hostname === "ccmixter.org") {
      const view = url.searchParams.get("dataview");
      calls.push({ view, id: url.searchParams.get("ids"), search: url.searchParams.get("search") });
      if (view === "info") return Response.json([row.info]);
      if (view === "files") return Response.json(row.files);
      throw new Error("Vue inattendue");
    }
    if (url.pathname === "/advancedsearch.php") return Response.json({ response: { docs: [] } });
    throw new Error("URL inattendue");
  };
  const result = await firstResult();
  assert.ok(calls.some(call => call.view === "info" && call.search === track.title));
  assert.ok(calls.some(call => call.view === "files" && call.id === "123"));
  assert.equal(result.providers.ccmixter, "ok");
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].provider, "ccMixter");
  assert.equal(result.candidates[0].license, "by");
});

test("ccMixter accepte une réponse info enveloppée avec items", async () => {
  const row = ccMixterRow();
  globalThis.fetch = async input => {
    const url = new URL(input);
    if (url.hostname === "ccmixter.org") {
      return Response.json(
        url.searchParams.get("dataview") === "info"
          ? { items: [row.info] }
          : row.files
      );
    }
    if (url.pathname === "/advancedsearch.php") return Response.json({ response: { docs: [] } });
    throw new Error("URL inattendue");
  };
  const result = await firstResult();
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].title, track.title);
});

test("seuls les MP3 sous licence reconnue sont proposés depuis ccMixter", async () => {
  const row = ccMixterRow();
  row.files[0].files.push({
    download_url: "https://ccmixter.org/content/unauthorized.wav",
    file_name: "unauthorized.wav",
    file_format_info: { "default-ext": "wav", mime_type: "audio/wav", "media-type": "audio" }
  });
  const restricted = ccMixterRow("https://example.test/all-rights-reserved");
  restricted.info.upload_id = "456";
  restricted.files[0].upload_id = "456";
  mockCatalogues({ ccmixter: [row, restricted] });
  const { candidates } = await firstResult();
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].license, "by");
  assert.match(candidates[0].url, /morceau\.mp3$/);
});


test("Internet Archive cherche tous les items audio sous licence ouverte, sans limiter deux collections", async () => {
  let capturedQuery = "";
  globalThis.fetch = async input => {
    const url = new URL(input);
    if (url.hostname === "ccmixter.org") return Response.json([]);
    if (url.pathname === "/advancedsearch.php") {
      capturedQuery += " " + url.searchParams.get("q");
      return Response.json({ response: { docs: [] } });
    }
    throw new Error("URL inattendue");
  };
  const result = await firstResult();
  assert.match(capturedQuery, /mediatype:audio/);
  assert.match(capturedQuery, /licenseurl:\(\*http\*\)/);
  assert.doesNotMatch(capturedQuery, /collection:/);
  assert.equal(result.providers.internetArchive, "ok");
});

test("métadonnées Internet Archive en échec : recherche incomplète", async () => {
  mockCatalogues({
    docs: [{ identifier: "x", mediatype: "audio", licenseurl: "https://creativecommons.org/licenses/by/4.0/" }],
    metadata: new Error("délai dépassé")
  });
  const result = await firstResult();
  assert.equal(result.providers.ccmixter, "ok");
  assert.equal(result.providers.internetArchive, "indisponible");
  assert.ok(result.providerErrors.internetArchive.length > 0);
});

test("recherche complète sans résultat : les deux catalogues sont ok", async () => {
  mockCatalogues();
  assert.deepEqual((await firstResult()).providers, { ccmixter: "ok", internetArchive: "ok", jamendo: "non_configuré" });
});

test("catalog-health indique l'état des catalogues et signale Jamendo non configuré", async () => {
  globalThis.fetch = async input => {
    const url = new URL(input);
    if (url.hostname === "api.openverse.org") return Response.json({ results: [] });
    if (url.hostname === "ccmixter.org") return Response.json([]);
    if (url.hostname === "archive.org") return Response.json({ response: { docs: [] } });
    throw new Error("Hôte inconnu");
  };
  const response = await call("/.netlify/functions/catalog-health");
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.catalogs.openverse.status, "ok");
  assert.equal(body.catalogs.ccmixter.status, "ok");
  assert.equal(body.catalogs.internetArchive.status, "ok");
  assert.equal(body.catalogs.jamendo.status, "non_configuré");
});


test("Jamendo ajoute uniquement les MP3 autorisés sous licence ouverte", async () => {
  const calls = [];
  globalThis.fetch = async input => {
    const url = new URL(input);
    if (url.hostname === "api.jamendo.com") {
      calls.push(url);
      return Response.json({
        headers: { code: 0, status: "success" },
        results: [{
          id: "98765",
          name: track.title,
          artist_name: track.artist,
          license_ccurl: "http://creativecommons.org/licenses/by/4.0/",
          audiodownload_allowed: true,
          audiodownload: "https://cdn.jamendo.test/audio.mp3",
          shareurl: "https://www.jamendo.com/track/98765"
        }]
      });
    }
    if (url.hostname === "ccmixter.org") return Response.json([]);
    if (url.pathname === "/advancedsearch.php") return Response.json({ response: { docs: [] } });
    throw new Error("URL inattendue : " + url.href);
  };

  const result = await firstResult({ ...env, JAMENDO_CLIENT_ID: "client-test" });
  assert.equal(result.providers.jamendo, "ok");
  assert.equal(result.candidates.length, 1);
  assert.equal(result.candidates[0].provider, "Jamendo");
  assert.equal(result.candidates[0].license, "by");
  assert.equal(result.candidates[0].license_url, "https://creativecommons.org/licenses/by/4.0/");
  assert.equal(result.candidates[0].url, "https://cdn.jamendo.test/audio.mp3");
  assert.ok(calls.length >= 1);
  assert.ok(calls.every(url => url.searchParams.get("client_id") === "client-test"));
});

test("Jamendo ignore les titres sans autorisation de téléchargement ou sans licence reconnue", async () => {
  globalThis.fetch = async input => {
    const url = new URL(input);
    if (url.hostname === "api.jamendo.com") {
      return Response.json({
        headers: { code: 0 },
        results: [
          {
            id: "disabled",
            name: track.title,
            artist_name: track.artist,
            license_ccurl: "https://creativecommons.org/licenses/by/4.0/",
            audiodownload_allowed: false,
            audiodownload: "https://cdn.jamendo.test/disabled.mp3"
          },
          {
            id: "restricted",
            name: track.title,
            artist_name: track.artist,
            license_ccurl: "https://example.test/all-rights-reserved",
            audiodownload_allowed: true,
            audiodownload: "https://cdn.jamendo.test/restricted.mp3"
          }
        ]
      });
    }
    if (url.hostname === "ccmixter.org") return Response.json([]);
    if (url.pathname === "/advancedsearch.php") return Response.json({ response: { docs: [] } });
    throw new Error("URL inattendue : " + url.href);
  };

  const result = await firstResult({ ...env, JAMENDO_CLIENT_ID: "client-test" });
  assert.equal(result.providers.jamendo, "ok");
  assert.deepEqual(result.candidates, []);
});

test("catalog-health vérifie Jamendo avec son identifiant lorsque configuré", async () => {
  let checkedClientId = "";
  globalThis.fetch = async input => {
    const url = new URL(input);
    if (url.hostname === "api.openverse.org") return Response.json({ results: [] });
    if (url.hostname === "ccmixter.org") return Response.json([]);
    if (url.hostname === "archive.org") return Response.json({ response: { docs: [] } });
    if (url.hostname === "api.jamendo.com") {
      checkedClientId = url.searchParams.get("client_id") || "";
      return Response.json({ headers: { code: 0 }, results: [] });
    }
    throw new Error("Hôte inconnu");
  };
  const response = await call("/.netlify/functions/catalog-health", undefined, {
    ...env,
    JAMENDO_CLIENT_ID: "client-test"
  });
  const body = await response.json();
  assert.equal(body.catalogs.jamendo.status, "ok");
  assert.equal(checkedClientId, "client-test");
});

test("catalog-health refuse les autres méthodes", async () => {
  assert.equal((await call("/.netlify/functions/catalog-health", { method: "POST" })).status, 405);
});

test("spotify-playlist refuse les autres adresses et méthodes", async () => {
  assert.equal((await playlist("https://exemple.test/playlist/37i9dQZF1DXcBWIGoYBM5M")).status, 400);
  assert.equal((await playlist("https://open.spotify.com/track/37i9dQZF1DXcBWIGoYBM5M")).status, 400);
  assert.equal((await call("/.netlify/functions/spotify-playlist", { method: "POST" })).status, 405);
});

test("spotify-playlist lit les titres de l'aperçu public", async () => {
  const entity = {
    type: "playlist",
    name: "Essai",
    uri: "spotify:playlist:37i9dQZF1DXcBWIGoYBM5M",
    coverArt: { sources: [{ url: "https://exemple.test/a.jpg", width: 300 }] },
    trackList: [{ uri: "spotify:track:abc", title: "Un titre", subtitle: "Une artiste", isPlayable: false }]
  };
  const data = JSON.stringify({
    props: {
      pageProps: {
        state: { data: { entity } }
      }
    }
  });
  globalThis.fetch = async () => new Response(
    `<html><head></head><body><script id="__NEXT_DATA__" type="application/json">${data}</script></body></html>`
  );
  const response = await playlist("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M");
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.name, "Essai");
  assert.deepEqual(body.tracks, [
    { title: "Un titre", artist: "Une artiste", spotifyUrl: "https://open.spotify.com/track/abc" }
  ]);
});

test("spotify-playlist signale clairement un aperçu illisible", async () => {
  globalThis.fetch = async () => { throw new Error("réseau coupé"); };
  const response = await playlist("https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M");
  assert.equal(response.status, 502);
  assert.match((await response.json()).error, /n’a pas pu être lu/);
});
