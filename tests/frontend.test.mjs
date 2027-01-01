import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { test } from "node:test";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const script = html.match(/<script>\\s*([\\s\\S]*?)\\s*<\\/script>/)?.[1];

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
