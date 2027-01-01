import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import worker from "../src/worker.mjs";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const env = { ASSETS: { fetch: async () => new Response("asset") } };
const call = (path, init) => worker.fetch(new Request("https://exemple.test" + path, init), env);
const search = tracks => call("/.netlify/functions/audio-search", {
  method: "POST",
  body: JSON.stringify({ tracks })
});
const playlist = url => call("/.netlify/functions/spotify-playlist?url=" + encodeURIComponent(url));
const track = { title: "Morceau Libre", artist: "Artiste" };

// Remplace le réseau : aucune requête réelle n'est envoyée pendant les tests.
function mockCatalogues({ ccmixter = [], docs = [], metadata } = {}) {
  globalThis.fetch = async input => {
    const url = new URL(input);
    const reply = body => {
      if (body instanceof Error) throw body;
      return Response.json(body);
    };
    if (url.hostname === "ccmixter.org") return reply(ccmixter);
    if (url.pathname === "/advancedsearch.php") return reply(docs instanceof Error ? docs : { response: { docs } });
    return reply(metadata ?? { files: [] });
  };
}

async function firstResult() {
  const response = await search([track]);
  assert.equal(response.status, 200);
  return (await response.json()).results[0];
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

test("catalogues en panne : indisponibles, pas « introuvable »", async () => {
  globalThis.fetch = async () => { throw new Error("réseau coupé"); };
  const result = await firstResult();
  assert.deepEqual(result.candidates, []);
  assert.deepEqual(result.providers, { ccmixter: "indisponible", internetArchive: "indisponible" });
});

test("métadonnées Internet Archive en échec : recherche incomplète", async () => {
  mockCatalogues({
    docs: [{ identifier: "x", mediatype: "audio", licenseurl: "https://creativecommons.org/licenses/by/4.0/" }],
    metadata: new Error("délai dépassé")
  });
  const result = await firstResult();
  assert.equal(result.providers.ccmixter, "ok");
  assert.equal(result.providers.internetArchive, "indisponible");
});

test("recherche complète sans résultat : les deux catalogues sont ok", async () => {
  mockCatalogues();
  assert.deepEqual((await firstResult()).providers, { ccmixter: "ok", internetArchive: "ok" });
});

test("seuls les MP3 sous licence autorisée sont proposés", async () => {
  const row = license_url => ({
    license_url,
    upload_name: track.title,
    user_name: track.artist,
    file_page_url: "https://ccmixter.org/files/a/1",
    files: [{
      download_url: "https://ccmixter.org/content/" + encodeURIComponent(license_url) + ".mp3",
      file_format_info: { "default-ext": "mp3", mime_type: "audio/mpeg", "media-type": "audio" }
    }]
  });
  mockCatalogues({ ccmixter: [row("https://creativecommons.org/licenses/by/4.0/"), row("https://exemple.test/tous-droits")] });
  const { candidates } = await firstResult();
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].license, "by");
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
  const data = JSON.stringify({ props: { pageProps: { state: { data: { entity } } } } });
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
