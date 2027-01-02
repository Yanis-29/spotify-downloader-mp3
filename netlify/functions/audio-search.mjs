const ALLOWED_LICENSES = new Set([
  "cc0", "pdm", "by", "by-sa", "by-nd",
  "by-nc", "by-nc-sa", "by-nc-nd"
]);

const MAX_TRACKS_PER_REQUEST = 3;
const MAX_FILE_CANDIDATES = 6;
const FETCH_TIMEOUT_MS = 12000;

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
  if (/creativecommons\.org\/publicdomain\/zero\//.test(license) || license.includes("/zero/")) return "cc0";
  if (license.includes("/publicdomain/")) return "pdm";
  if (license.includes("/licenses/by-nc-sa/")) return "by-nc-sa";
  if (license.includes("/licenses/by-nc-nd/")) return "by-nc-nd";
  if (license.includes("/licenses/by-sa/")) return "by-sa";
  if (license.includes("/licenses/by-nd/")) return "by-nd";
  if (license.includes("/licenses/by-nc/")) return "by-nc";
  if (license.includes("/licenses/by/")) return "by";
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
  if (x.length >= 8 && y.length >= 8 && (x.includes(y) || y.includes(x))) return 0.88;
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

function publicError(error) {
  return String(error?.message || "Erreur inconnue")
    .replace(/https?:\/\/\S+/g, "[source externe]")
    .slice(0, 180);
}

async function fetchJson(url, timeoutMs = FETCH_TIMEOUT_MS) {
  const response = await fetch(url, {
    headers: {
      accept: "application/json",
      "user-agent": "TRACKLIST/1.2 (+https://github.com/Yanis-29/spotify-downloader-mp3)"
    },
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const type = String(response.headers.get("content-type") || "").toLowerCase();
  if (type && !type.includes("json") && !type.includes("javascript")) {
    throw new Error("Réponse non JSON (content-type " + type.split(";")[0] + ")");
  }
  const declaredSize = Number(response.headers.get("content-length") || 0);
  if (declaredSize > 2 * 1024 * 1024) throw new Error("Réponse catalogue trop volumineuse");
  const text = await response.text();
  if (new TextEncoder().encode(text).byteLength > 2 * 1024 * 1024) {
    throw new Error("Réponse catalogue trop volumineuse");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Réponse JSON invalide");
  }
}

function extractCcmixterRows(payload) {
  if (Array.isArray(payload)) {
    if (payload.length === 1 && Array.isArray(payload[0]?.items)) return payload[0].items;
    if (payload.length === 1 && Array.isArray(payload[0]?.results)) return payload[0].results;
    return payload;
  }
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.records)) return payload.records;
  if (Array.isArray(payload?.data)) return payload.data;
  return null;
}

function isMp3File(file) {
  const info = file?.file_format_info || {};
  const name = String(file?.name || file?.file_name || file?.file_nicname || "");
  const ext = String(
    info["default-ext"] || file?.file_ext || file?.extension || ""
  ).replace(/^\./, "").toLowerCase();
  const mime = String(info.mime_type || file?.mime_type || file?.mimetype || "").toLowerCase();
  const media = String(info["media-type"] || file?.media_type || "").toLowerCase();
  return (
    ext === "mp3" ||
    mime === "audio/mpeg" ||
    (/\.mp3(?:$|[?#])/i.test(name) && (!media || media === "audio"))
  );
}

function ccmixterDownloadUrl(file) {
  return toHttps(file?.download_url || file?.file_download_url || file?.url || "");
}

// The ccMixter Query API separates upload metadata (info) from file
// metadata (files). Fetch both views: the files view alone does not reliably
// contain the title, artist, and license fields needed for safe matching.
const MAX_CCMIXTER_UPLOADS = 4;

function extractCcmixterFiles(payload) {
  const rows = extractCcmixterRows(payload);
  if (!rows) return null;
  const files = [];
  for (const row of rows) {
    if (row && Array.isArray(row.files)) files.push(...row.files);
    else if (row && (row.download_url || row.file_url || row.file_download_url)) files.push(row);
  }
  return files;
}

async function searchCcmixter(track) {
  const queries = [
    track.title,
    [track.title, track.artist].filter(Boolean).join(" ").trim()
  ].filter((query, index, list) => query && list.indexOf(query) === index);

  const uploads = new Map();
  const errors = [];
  let complete = true;

  // First collect upload metadata, including the original license declaration.
  for (const query of queries) {
    const params = new URLSearchParams({
      f: "json",
      dataview: "info",
      limit: "30",
      search: query,
      search_type: "any"
    });
    try {
      const payload = await fetchJson("https://ccmixter.org/api/query?" + params.toString());
      const rows = extractCcmixterRows(payload);
      if (!rows) throw new Error("Format JSON ccMixter (info) inattendu");

      for (const row of rows) {
        const uploadId = String(row?.upload_id || row?.id || "");
        if (!uploadId) continue;

        const title = String(row.file_name || row.upload_name || row.title || "");
        const creator = String(row.user_real_name || row.user_name || row.creator || "");
        const licenseUrl = row.license_url || row.licenseurl || "";
        const license = licenseCode(licenseUrl);
        if (!ALLOWED_LICENSES.has(license)) continue;

        const titleScore = similarity(track.title, title);
        const artistScore = track.artist ? similarity(track.artist, creator) : 0;
        if (titleScore < 0.45) continue;
        const score = titleScore * 0.78 + artistScore * 0.22;
        const previous = uploads.get(uploadId);
        if (!previous || score > previous.score) {
          uploads.set(uploadId, {
            uploadId,
            title,
            creator,
            user: String(row.user_name || row.username || ""),
            landing: toHttps(row.file_page_url),
            license,
            licenseUrl: toHttps(licenseUrl),
            score
          });
        }
      }
    } catch (error) {
      complete = false;
      errors.push("Recherche info : " + publicError(error));
    }
  }

  const rankedUploads = [...uploads.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_CCMIXTER_UPLOADS);

  // Then fetch the files view for each candidate upload ID. This is the
  // documented ccMixter API flow used by existing open-source clients.
  const fileResults = await Promise.all(rankedUploads.map(async upload => {
    const params = new URLSearchParams({
      f: "json",
      dataview: "files",
      ids: upload.uploadId
    });
    try {
      const payload = await fetchJson("https://ccmixter.org/api/query?" + params.toString());
      const files = extractCcmixterFiles(payload);
      if (!files) throw new Error("Format JSON ccMixter (files) inattendu");

      return files
        .filter(file => isMp3File(file) && ccmixterDownloadUrl(file))
        .map(file => {
          const url = ccmixterDownloadUrl(file);
          const landing = upload.landing ||
            (upload.user
              ? "https://ccmixter.org/files/" + encodeURIComponent(upload.user) + "/" + encodeURIComponent(upload.uploadId)
              : "");
          if (!landing) return null;
          return {
            title: upload.title,
            creator: upload.creator,
            url,
            foreign_landing_url: landing,
            license: upload.license,
            license_url: upload.licenseUrl,
            provider: "ccMixter",
            source: "ccMixter",
            size: Number(file.file_rawsize || file.filesize || file.size || 0) || null
          };
        })
        .filter(Boolean);
    } catch (error) {
      complete = false;
      errors.push("Fichiers " + upload.uploadId + " : " + publicError(error));
      return [];
    }
  }));

  const seen = new Set();
  const candidates = fileResults.flat().filter(item => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
  return { candidates, complete, errors };
}

async function searchInternetArchive(track) {
  const queries = [
    [track.title, track.artist].filter(Boolean).join(" ").trim(),
    track.title
  ].filter((query, index, list) => query && list.indexOf(query) === index);

  // Do not limit the search to two collections: many openly licensed music
  // items live in other Internet Archive collections.
  const docs = [];
  const seen = new Set();
  const errors = [];
  let complete = true;

  for (const query of queries) {
    const terms = safeWords(query);
    if (!terms.length) continue;
    const q = "(" + terms.join(" ") + ") AND mediatype:audio AND licenseurl:(*http*)";
    const params = new URLSearchParams({ q, rows: "50", output: "json" });
    for (const field of ["identifier", "title", "creator", "licenseurl", "format", "mediatype", "description"]) {
      params.append("fl[]", field);
    }

    try {
      const data = await fetchJson("https://archive.org/advancedsearch.php?" + params.toString());
      const rows = data.response?.docs;
      if (!Array.isArray(rows)) throw new Error("Format JSON Internet Archive inattendu");
      for (const doc of rows) {
        if (!doc?.identifier || doc.mediatype !== "audio" || seen.has(doc.identifier)) continue;
        seen.add(doc.identifier);
        docs.push(doc);
      }
    } catch (error) {
      complete = false;
      errors.push(publicError(error));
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
    .slice(0, MAX_FILE_CANDIDATES);

  const items = await Promise.all(eligible.map(async ({ doc, license }) => {
    try {
      const metadata = await fetchJson("https://archive.org/metadata/" + encodeURIComponent(doc.identifier));
      if (!Array.isArray(metadata.files)) throw new Error("Liste des fichiers absente");
      const mp3s = metadata.files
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
    } catch (error) {
      complete = false;
      errors.push("Métadonnées " + String(doc.identifier).slice(0, 48) + " : " + publicError(error));
      return [];
    }
  }));

  return { candidates: items.flat(), complete, errors };
}


async function searchJamendo(track, clientId) {
  const id = String(clientId || "").trim();
  if (!id) {
    return { candidates: [], complete: true, configured: false, errors: [] };
  }

  const queries = [
    track.title,
    [track.title, track.artist].filter(Boolean).join(" ").trim()
  ].filter((query, index, list) => query && list.indexOf(query) === index);

  const matches = new Map();
  const errors = [];
  let complete = true;

  for (const query of queries) {
    const params = new URLSearchParams({
      client_id: id,
      format: "json",
      limit: "30",
      search: query,
      include: "licenses,musicinfo",
      audioformat: "mp32",
      audiodlformat: "mp32"
    });

    try {
      const data = await fetchJson("https://api.jamendo.com/v3.0/tracks/?" + params.toString());
      if (Number(data?.headers?.code) !== 0 || !Array.isArray(data?.results)) {
        throw new Error(data?.headers?.error_message || "Format JSON Jamendo inattendu");
      }

      for (const row of data.results) {
        const trackId = String(row?.id || "");
        const title = String(row?.name || "").trim();
        const creator = String(row?.artist_name || "").trim();
        const url = toHttps(row?.audiodownload);
        const licenseUrl = toHttps(row?.license_ccurl);
        const license = licenseCode(licenseUrl);

        // Jamendo artists can disable downloads independently of the CC license.
        if (
          !trackId ||
          !title ||
          row?.audiodownload_allowed !== true ||
          !url ||
          !ALLOWED_LICENSES.has(license)
        ) continue;

        const titleScore = similarity(track.title, title);
        const artistScore = track.artist ? similarity(track.artist, creator) : 0;
        if (titleScore < 0.58) continue;

        const score = titleScore * 0.82 + artistScore * 0.18;
        const landing = toHttps(row?.shareurl || row?.shorturl) ||
          "https://www.jamendo.com/track/" + encodeURIComponent(trackId);
        const candidate = {
          title,
          creator,
          url,
          foreign_landing_url: landing,
          license,
          license_url: licenseUrl,
          provider: "Jamendo",
          source: "Jamendo",
          size: null,
          _score: score
        };
        const previous = matches.get(trackId);
        if (!previous || score > previous._score) matches.set(trackId, candidate);
      }
    } catch (error) {
      complete = false;
      errors.push(publicError(error));
    }
  }

  const candidates = [...matches.values()]
    .sort((a, b) => b._score - a._score)
    .slice(0, MAX_FILE_CANDIDATES)
    .map(({ _score, ...candidate }) => candidate);

  return { candidates, complete, configured: true, errors };
}

export default async function handler(request, env = {}) {
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Méthode non autorisée." }), {
      status: 405,
      headers: { "content-type": "application/json; charset=utf-8", "allow": "POST" }
    });
  }

  const contentType = String(request.headers.get("content-type") || "").toLowerCase();
  if (!contentType.includes("application/json")) return json({ error: "Cette API attend du JSON." }, 415);
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return json({ error: "Origine de requête refusée." }, 403);
  }

  const declaredSize = Number(request.headers.get("content-length") || 0);
  if (declaredSize > 16 * 1024) return json({ error: "Requête trop volumineuse." }, 413);

  let body;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 16 * 1024) {
      return json({ error: "Requête trop volumineuse." }, 413);
    }
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Corps JSON invalide." }, 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json({ error: "Corps JSON invalide." }, 400);
  }
  if (!Array.isArray(body.tracks) || body.tracks.length > MAX_TRACKS_PER_REQUEST) {
    return json({ error: "La requête doit contenir de 1 à 3 morceaux." }, 400);
  }

  const tracks = body.tracks;
  if (!tracks.length) return json({ error: "Aucun morceau fourni." }, 400);

  const cleanTracks = tracks.map(track => ({
    title: String(track?.title || "").trim().slice(0, 220),
    artist: String(track?.artist || "").trim().slice(0, 220)
  }));
  if (cleanTracks.some(track => !track.title)) {
    return json({ error: "Chaque morceau doit avoir un titre." }, 400);
  }

  const results = await Promise.all(cleanTracks.map(async track => {
    const [ccmixter, archive, jamendo] = await Promise.allSettled([
      searchCcmixter(track),
      searchInternetArchive(track),
      searchJamendo(track, env?.JAMENDO_CLIENT_ID)
    ]);

    const ccmixterValue = ccmixter.status === "fulfilled" ? ccmixter.value : null;
    const archiveValue = archive.status === "fulfilled" ? archive.value : null;
    const jamendoValue = jamendo.status === "fulfilled" ? jamendo.value : null;
    const candidates = [
      ...(ccmixterValue?.candidates || []),
      ...(archiveValue?.candidates || []),
      ...(jamendoValue?.candidates || [])
    ];
    const providers = {
      ccmixter: ccmixterValue?.complete ? "ok" : "indisponible",
      internetArchive: archiveValue?.complete ? "ok" : "indisponible",
      jamendo: jamendoValue?.configured === false
        ? "non_configuré"
        : (jamendoValue?.complete ? "ok" : "indisponible")
    };
    const providerErrors = {
      ccmixter: ccmixterValue?.errors || (ccmixter.status === "rejected" ? [publicError(ccmixter.reason)] : []),
      internetArchive: archiveValue?.errors || (archive.status === "rejected" ? [publicError(archive.reason)] : []),
      jamendo: jamendoValue?.errors || (jamendo.status === "rejected" ? [publicError(jamendo.reason)] : [])
    };
    return { track, candidates, providers, providerErrors };
  }));

  return json({ results });
}
