const ALLOWED_LICENSES = new Set([
  "cc0", "pdm", "by", "by-sa", "by-nd",
  "by-nc", "by-nc-sa", "by-nc-nd"
]);

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=30, s-maxage=120",
      "x-content-type-options": "nosniff"
    }
  });
}

function safeWords(value) {
  return String(value || "")
    .normalize("NFC")
    .replace(/[’]/g, "'")
    .replace(/[^\p{L}\p{M}\p{N}'-]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .filter(word => !["AND", "OR", "NOT"].includes(word.toUpperCase()))
    .slice(0, 12);
}

function licenseCode(value) {
  const license = String(value || "").toLowerCase();
  if (license.includes("/zero/")) return "cc0";
  if (license.includes("/publicdomain/")) return "pdm";
  if (license.includes("/by-nc-sa/")) return "by-nc-sa";
  if (license.includes("/by-nc-nd/")) return "by-nc-nd";
  if (license.includes("/by-sa/")) return "by-sa";
  if (license.includes("/by-nd/")) return "by-nd";
  if (license.includes("/by-nc/")) return "by-nc";
  if (/creativecommons\.org\/licenses\/by\//.test(license)) return "by";
  return "";
}

function normal(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function similarity(a, b) {
  const x = normal(a), y = normal(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  if (x.includes(y) || y.includes(x)) return 0.88;
  const A = new Set(x.split(/\s+/)), B = new Set(y.split(/\s+/));
  let common = 0;
  for (const word of A) if (B.has(word)) common++;
  return common / (A.size + B.size - common || 1);
}

function toHttps(value) {
  try {
    const url = new URL(String(value || ""));
    if (url.protocol === "http:") url.protocol = "https:";
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

async function fetchJson(url, timeoutMs = 7000) {
  const response = await fetch(url, {
    headers: {
      accept: "application/json",
      "user-agent": "Tracklist/1.0 (public CC music catalogue search)"
    },
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const type = String(response.headers.get("content-type") || "").toLowerCase();
  if (type && !type.includes("json") && !type.includes("javascript")) {
    throw new Error("Réponse non JSON");
  }
  return response.json();
}

// Chaque catalogue renvoie { candidates, complete }.
// complete = false signifie qu'au moins une requête a échoué : un morceau sans
// résultat doit alors rester « Non vérifié », jamais « introuvable ».
async function searchCcmixter(track) {
  const queries = [
    [track.title, track.artist].filter(Boolean).join(" ").trim(),
    track.title
  ].filter((query, index, list) => query && list.indexOf(query) === index);

  const all = [];
  const seen = new Set();
  let complete = true;

  for (const query of queries) {
    const url = "https://ccmixter.org/api/query?" + new URLSearchParams({
      limit: "25",
      f: "json",
      search: query
    });
    let rows;
    try {
      rows = await fetchJson(url);
    } catch {
      complete = false;
      continue;
    }
    if (!Array.isArray(rows)) {
      complete = false;
      continue;
    }

    for (const row of rows) {
      const licenseUrl = row.license_url || "";
      const license = licenseCode(licenseUrl);
      if (!ALLOWED_LICENSES.has(license)) continue;

      const files = Array.isArray(row.files) ? row.files : [];
      const file = files.find(item => {
        const ext = String(item.file_format_info?.["default-ext"] || item.file_nicname || "").toLowerCase();
        const mime = String(item.file_format_info?.mime_type || "").toLowerCase();
        const media = String(item.file_format_info?.["media-type"] || "").toLowerCase();
        return (ext === "mp3" || mime === "audio/mpeg") && (media === "audio" || mime === "audio/mpeg");
      });
      if (!file) continue;

      const url = toHttps(file.download_url);
      const landing = toHttps(row.file_page_url);
      if (!url || !landing || seen.has(url)) continue;
      seen.add(url);
      all.push({
        title: String(row.upload_name || ""),
        creator: String(row.user_real_name || row.user_name || ""),
        url,
        foreign_landing_url: landing,
        license,
        license_url: toHttps(licenseUrl),
        provider: "ccMixter",
        source: "ccMixter",
        size: Number(file.file_rawsize || 0) || null
      });
    }
  }
  return { candidates: all, complete };
}

async function searchInternetArchive(track) {
  const queries = [
    [track.title, track.artist].filter(Boolean).join(" ").trim(),
    track.title
  ].filter((query, index, list) => query && list.indexOf(query) === index);

  const musicFilter = "mediatype:(audio) AND collection:(audio_music OR netlabels) AND licenseurl:(*http*)";
  const docs = [];
  const seen = new Set();
  let complete = true;

  for (const query of queries) {
    const terms = safeWords(query);
    if (!terms.length) continue;
    const q = "(" + terms.join(" ") + ") AND " + musicFilter;
    const params = new URLSearchParams({ q, rows: "30", output: "json" });
    for (const field of ["identifier", "title", "creator", "licenseurl", "format", "mediatype", "description"]) {
      params.append("fl[]", field);
    }
    let rows;
    try {
      const data = await fetchJson("https://archive.org/advancedsearch.php?" + params.toString());
      rows = data.response?.docs;
    } catch {
      complete = false;
      continue;
    }
    if (!Array.isArray(rows)) {
      complete = false;
      continue;
    }
    for (const doc of rows) {
      if (!doc?.identifier || doc.mediatype !== "audio" || seen.has(doc.identifier)) continue;
      seen.add(doc.identifier);
      docs.push(doc);
    }
  }

  const eligible = docs
    .map(doc => ({ doc, license: licenseCode(doc.licenseurl) }))
    .filter(item => ALLOWED_LICENSES.has(item.license))
    .sort((a, b) => {
      const aScore = similarity(track.title, a.doc.title) * 0.82 + similarity(track.artist, a.doc.creator) * 0.18;
      const bScore = similarity(track.title, b.doc.title) * 0.82 + similarity(track.artist, b.doc.creator) * 0.18;
      return bScore - aScore;
    })
    .slice(0, 3);

  const items = await Promise.all(eligible.map(async ({ doc, license }) => {
    try {
      const metadata = await fetchJson("https://archive.org/metadata/" + encodeURIComponent(doc.identifier));
      const files = Array.isArray(metadata.files) ? metadata.files : [];
      const mp3s = files
        .filter(file => file && typeof file.name === "string" && /\.mp3$/i.test(file.name) && !file.private)
        .map(file => {
          const basename = file.name.split("/").pop().replace(/\.mp3$/i, "").replace(/^\d+[ _.-]+/, "");
          return { file, basename, score: similarity(track.title, basename) };
        })
        .filter(item => item.score >= 0.68)
        .sort((a, b) => b.score - a.score)
        .slice(0, 1);

      return mp3s.map(({ file, basename }) => {
        const path = file.name.split("/").map(segment => encodeURIComponent(segment)).join("/");
        return {
          title: basename,
          creator: String(doc.creator || ""),
          url: "https://archive.org/download/" + encodeURIComponent(doc.identifier) + "/" + path,
          foreign_landing_url: "https://archive.org/details/" + encodeURIComponent(doc.identifier),
          license,
          license_url: toHttps(doc.licenseurl),
          provider: "Internet Archive",
          source: "Internet Archive",
          size: Number(file.size || 0) || null
        };
      });
    } catch {
      complete = false;
      return [];
    }
  }));

  return { candidates: items.flat(), complete };
}

export default async function handler(request) {
  if (request.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Corps JSON invalide." }, 400);
  }

  const tracks = Array.isArray(body.tracks) ? body.tracks.slice(0, 5) : [];
  if (!tracks.length) return json({ error: "Aucun morceau fourni." }, 400);

  const cleanTracks = tracks.map(track => ({
    title: String(track?.title || "").trim().slice(0, 220),
    artist: String(track?.artist || "").trim().slice(0, 220)
  }));

  if (cleanTracks.some(track => !track.title)) {
    return json({ error: "Chaque morceau doit avoir un titre." }, 400);
  }

  const results = await Promise.all(cleanTracks.map(async track => {
    const [ccmixter, archive] = await Promise.allSettled([
      searchCcmixter(track),
      searchInternetArchive(track)
    ]);
    const candidates = [
      ...(ccmixter.status === "fulfilled" ? ccmixter.value.candidates : []),
      ...(archive.status === "fulfilled" ? archive.value.candidates : [])
    ];
    const state = result => result.status === "fulfilled" && result.value.complete ? "ok" : "indisponible";
    const providers = { ccmixter: state(ccmixter), internetArchive: state(archive) };
    return { track, candidates, providers };
  }));

  return json({ results });
}
