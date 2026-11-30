// LocalLevelsService + KeywordsLoader (fetch en vez de assets)
// NOTA: las rutas de fetch son RELATIVAS A LA PÁGINA (index.html en la raíz),
// no a este módulo, por eso aquí NO se usa "../".
//
// Soporta DOS formatos de niveles (se detecta solo, sin configurar nada):
//   1) levels/<carpeta>/<nombre>.swe      → archivo original (Base64 + firma)
//   2) levels/<carpeta>/<nombre>.swe.gz   → JSON del nivel comprimido con gzip
//      (lo genera scripts/compress-levels.mjs; ocupa ~5-10x menos, necesario
//       porque GitHub Pages limita el sitio publicado a 1 GB)
import { decodeSwe } from "./swe.js";

let indexCache = null, keywords = null, keywordsPromise = null;
let gzMode = null; // null = aún no sabemos, true = hay .gz, false = solo .swe

// Misma normalización que usa el orchestrator (minúsculas + sin tildes)
export const normText = s => String(s).toLowerCase()
  .replace(/á/g, "a").replace(/é/g, "e").replace(/í/g, "i")
  .replace(/ó/g, "o").replace(/ú/g, "u").replace(/ñ/g, "n")
  .replace(/ü/g, "u").replace(/ö/g, "o").replace(/ä/g, "a");

// Barajado Fisher-Yates (devuelve una COPIA; no muta el array original/cacheado)
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const levelUrl = (folder, file, ext = "") =>
  `levels/${encodeURIComponent(folder)}/${encodeURIComponent(file)}${ext}`;

export async function listFiles(folder) {
  try {
    if (!indexCache) {
      const r = await fetch("levels/index.json");
      if (!r.ok) throw new Error("HTTP " + r.status);
      indexCache = await r.json();
    }
    return indexCache[folder] ?? [];
  } catch (e) { console.error("levels/index.json", e); return []; }
}

// Devuelve el contenido CRUDO del .swe (Base64 + firma) o null
export async function readSwe(folder, file) {
  try {
    const r = await fetch(levelUrl(folder, file));
    return r.ok ? await r.text() : null;
  } catch (e) { return null; }
}

// Descomprime gzip con la API nativa; si el servidor ya lo descomprimió
// (Content-Encoding), el contenido llega como texto plano y se devuelve tal cual.
async function gunzipToText(buf) {
  const u8 = new Uint8Array(buf);
  if (u8[0] === 0x1f && u8[1] === 0x8b) {
    const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"));
    return await new Response(stream).text();
  }
  return new TextDecoder("utf-8").decode(u8);
}

// → string JSON | undefined (404: no existe .gz) | null (otro error)
async function readGz(folder, file) {
  try {
    const r = await fetch(levelUrl(folder, file, ".gz"));
    if (r.status === 404) return undefined;
    if (!r.ok) return null;
    return (await gunzipToText(await r.arrayBuffer())).trim();
  } catch (e) { console.error("readGz", e); return null; }
}

// → string JSON del nivel | null
export async function loadAndDecode(folder, file) {
  if (gzMode !== false) {
    const j = await readGz(folder, file);
    if (j) { gzMode = true; return j; }
    if (j === undefined && gzMode === null) gzMode = false; // no hay .gz → usar .swe
  }
  const raw = await readSwe(folder, file);
  return raw ? decodeSwe(raw) : null;
}

// Idempotente y seguro ante llamadas concurrentes. Hay que hacer `await loadKeywords()`
// antes de usar kwMatches / interpretPrompt.
export function loadKeywords() {
  keywordsPromise ??= (async () => {
    try {
      const r = await fetch("keywords/keywords.json");
      if (!r.ok) throw new Error("HTTP " + r.status);
      const raw = await r.json();
      keywords = {};
      // Se normalizan las keywords igual que el texto del usuario (si no, una keyword
      // con tilde o mayúscula nunca podría coincidir).
      for (const [k, v] of Object.entries(raw))
        keywords[k] = (Array.isArray(v) ? v : []).map(normText).filter(Boolean);
    } catch (e) {
      console.warn("keywords/keywords.json no disponible", e);
      keywords = {};
      keywordsPromise = null; // permite reintentar en la siguiente llamada
    }
  })();
  return keywordsPromise;
}

export const kwMatches = (text, key) => (keywords?.[key] ?? []).some(k => text.includes(k));