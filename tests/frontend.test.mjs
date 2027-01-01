import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { test } from "node:test";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const script = html.match(/<script>\s*([\s\S]*?)\s*<\/script>/)?.[1];

function element() {
  return {
    style: {},
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {},
    setAttribute() {},
    scrollIntoView() {},
    appendChild() {},
    remove() {},
    click() {},
    value: "",
    textContent: "",
    innerHTML: "",
    disabled: false
  };
}

test("la recherche gère un catalogue en erreur sans ReferenceError alternate", async () => {
  assert.ok(script, "le script de l'interface doit être présent");

  const elements = new Map();
  const storage = new Map();
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, element());
      return elements.get(id);
    },
    createElement() {
      return element();
    },
    body: { appendChild() {} }
  };
  const localStorage = {
    getItem(key) {
      return storage.has(key) ? storage.get(key) : null;
    },
    setItem(key, value) {
      storage.set(key, String(value));
    }
  };
  const fetch = async input => {
    const url = new URL(String(input), "https://tracklist.test");
    if (url.hostname === "api.openverse.org") {
      return { ok: true, status: 200, json: async () => ({ results: [] }) };
    }
    if (url.pathname === "/.netlify/functions/audio-search") {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          results: [{
            candidates: [],
            providers: {
              ccmixter: "indisponible",
              internetArchive: "ok",
              jamendo: "non_configuré"
            },
            providerErrors: {
              ccmixter: ["HTTP 503"],
              internetArchive: [],
              jamendo: []
            }
          }]
        })
      };
    }
    throw new Error("Requête inattendue : " + url.href);
  };

  const context = vm.createContext({
    document,
    localStorage,
    fetch,
    URL: globalThis.URL,
    URLSearchParams: globalThis.URLSearchParams,
    setTimeout: callback => {
      callback();
      return 0;
    },
    console
  });
  vm.runInContext(script, context, { timeout: 1000 });
  vm.runInContext(
    'playlistTracks = [{ title: "Morceau Libre", artist: "Artiste" }];',
    context
  );

  await vm.runInContext("searchPlaylistAudio()", context, { timeout: 3000 });

  assert.equal(vm.runInContext("pendingItems.length", context), 1);
  assert.match(
    vm.runInContext("pendingItems[0].reason", context),
    /ccmixter : HTTP 503/
  );
});


function parserContext() {
  const elements = new Map();
  const element = () => ({
    style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {}, setAttribute() {}, scrollIntoView() {},
    appendChild() {}, remove() {}, click() {},
    value: "", textContent: "", innerHTML: "", disabled: false
  });
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, element());
      return elements.get(id);
    },
    createElement: element,
    body: { appendChild() {} }
  };
  return vm.createContext({ document, URL, URLSearchParams, console });
}

test("le parseur accepte une liste en colonnes et élimine les doublons", () => {
  const context = parserContext();
  vm.runInContext(script, context, { timeout: 1000 });
  const parsed = JSON.parse(vm.runInContext(
    'JSON.stringify(parsePlaylistText("Titre\\tArtiste\\nOne More Time\\tDaft Punk\\nOne More Time\\tDaft Punk"))',
    context, { timeout: 1000 }
  ));
  assert.deepEqual(parsed, [{ title: "One More Time", artist: "Daft Punk" }]);
});

test("le parseur accepte un CSV avec des virgules entre guillemets", () => {
  const context = parserContext();
  vm.runInContext(script, context, { timeout: 1000 });
  const parsed = JSON.parse(vm.runInContext(
    'JSON.stringify(parsePlaylistText(\'Track Name,Artists,Album Name\\n"One, Two","Daft Punk","Discovery"\'))',
    context, { timeout: 1000 }
  ));
  assert.deepEqual(parsed, [{ title: "One, Two", artist: "Daft Punk" }]);
});

test("une URL Spotify seule n'est pas prise pour un titre", () => {
  const context = parserContext();
  vm.runInContext(script, context, { timeout: 1000 });
  const parsed = JSON.parse(vm.runInContext(
    'JSON.stringify(parsePlaylistText("https://open.spotify.com/playlist/3ASlRgfnLFMi0VWvlDqpxg"))',
    context, { timeout: 1000 }
  ));
  assert.deepEqual(parsed, []);
});

test("la vérification MP3 refuse un fichier WAV ou une réponse sans signature MP3", () => {
  const context = parserContext();
  vm.runInContext(script, context, { timeout: 1000 });
  assert.equal(vm.runInContext('mp3LooksValid(new Uint8Array([0x49,0x44,0x33,0]), "application/octet-stream")', context), true);
  assert.equal(vm.runInContext('mp3LooksValid(new Uint8Array([0,1,2,3]), "audio/wav")', context), false);
});


test("l'identifiant d'une playlist Spotify est extrait sans accepter un autre domaine", () => {
  const context = parserContext();
  vm.runInContext(script, context, { timeout: 1000 });
  assert.equal(
    vm.runInContext('spotifyPlaylistId("https://open.spotify.com/playlist/3ASlRgfnLFMi0VWvlDqpxg?si=abc")', context),
    "3ASlRgfnLFMi0VWvlDqpxg"
  );
  assert.equal(
    vm.runInContext('spotifyPlaylistId("https://example.com/playlist/3ASlRgfnLFMi0VWvlDqpxg")', context),
    ""
  );
  assert.equal(
    vm.runInContext('spotifyPlaylistId("spotify:playlist:3ASlRgfnLFMi0VWvlDqpxg")', context),
    "3ASlRgfnLFMi0VWvlDqpxg"
  );
});

test("les morceaux renvoyés par Spotify sont transformés en titre, artistes et lien", () => {
  const context = parserContext();
  vm.runInContext(script, context, { timeout: 1000 });
  const result = JSON.parse(vm.runInContext(
    'JSON.stringify(spotifyItemsToTracks([{item:{type:"track",id:"abc123",name:"One More Time",artists:[{name:"Daft Punk"},{name:"Romanthony"}],external_urls:{spotify:"https://open.spotify.com/track/abc123"}}},{item:null},{item:{type:"episode",name:"Podcast"}}]))',
    context, { timeout: 1000 }
  ));
  assert.deepEqual(result, [{
    title: "One More Time",
    artist: "Daft Punk, Romanthony",
    spotifyUrl: "https://open.spotify.com/track/abc123"
  }]);
});
