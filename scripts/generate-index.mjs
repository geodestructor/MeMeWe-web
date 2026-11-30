#!/usr/bin/env node
// Genera levels/index.json escaneando las carpetas de levels/.
// Uso (desde cualquier carpeta):   node scripts/generate-index.mjs
// Resultado: {"1-1 SMB":[...],"Kaizo":[...],"Tradicional":[...]}
// Acepta archivos .swe y/o .swe.gz; en el índice SIEMPRE se escribe el nombre .swe.
// (Si usas scripts/compress-levels.mjs, ese script ya genera el índice por ti.)

import { readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const LEVELS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "levels");
const FOLDERS = ["1-1 SMB", "Kaizo", "Tradicional"]; // deben coincidir EXACTO (GitHub Pages distingue mayúsculas)

const index = {};
let total = 0;

for (const folder of FOLDERS) {
  let names = [];
  try {
    const entries = await readdir(path.join(LEVELS_DIR, folder), { withFileTypes: true });
    names = [...new Set(entries
      .filter(e => e.isFile() && /\.swe(\.gz)?$/i.test(e.name))
      .map(e => e.name.replace(/\.gz$/i, "")))]
      .sort((a, b) => a.localeCompare(b, "es", { numeric: true, sensitivity: "base" }));
  } catch (e) {
    console.warn(`⚠️  No se pudo leer "levels/${folder}" (${e.code ?? e.message}). Se deja la lista vacía.`);
  }
  if (names.length === 0) console.warn(`⚠️  "${folder}" no tiene archivos .swe`);
  index[folder] = names;
  total += names.length;
  console.log(`📁 ${folder}: ${names.length} archivo(s)`);
}

await writeFile(path.join(LEVELS_DIR, "index.json"), JSON.stringify(index, null, 2) + "\n", "utf8");
console.log(`✅ levels/index.json generado (${total} archivos en total)`);