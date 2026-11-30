#!/usr/bin/env node
// Convierte tus .swe originales (1.57 GB) en .swe.gz pequeños y genera levels/index.json.
//
// Estructura esperada (la carpeta de ORIGINALES no se sube a GitHub):
//   levels-src/1-1 SMB/*.swe
//   levels-src/Kaizo/*.swe
//   levels-src/Tradicional/*.swe
// Resultado (esto SÍ se sube):
//   levels/<carpeta>/<nombre>.swe.gz   +   levels/index.json
//
// Uso (desde la raíz del repo):   node scripts/compress-levels.mjs
// Otra ruta de origen:            node scripts/compress-levels.mjs "D:/ruta/assets/levels"

import { readdir, readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.resolve(process.argv[2] ?? path.join(ROOT, "levels-src"));
const OUT = path.join(ROOT, "levels");
const FOLDERS = ["1-1 SMB", "Kaizo", "Tradicional"]; // EXACTO (Pages distingue mayúsculas)

const { decodeSwe } = await import(pathToFileURL(path.join(ROOT, "js", "swe.js")).href);
const cmp = (a, b) => a.localeCompare(b, "es", { numeric: true, sensitivity: "base" });
const mb = n => (n / 1048576).toFixed(1) + " MB";

try { await stat(SRC); } catch {
  console.error(`❌ No existe la carpeta de origen: ${SRC}\n   Copia tus 3 carpetas de niveles ahí (o pasa la ruta como argumento).`);
  process.exit(1);
}

const index = {};
let totalIn = 0, totalOut = 0, bad = 0;

for (const folder of FOLDERS) {
  const names = (await readdir(path.join(SRC, folder)).catch(() => []))
    .filter(n => n.toLowerCase().endsWith(".swe")).sort(cmp);
  await mkdir(path.join(OUT, folder), { recursive: true });
  const ok = [];
  for (const name of names) {
    const raw = await readFile(path.join(SRC, folder, name), "utf8");
    const json = decodeSwe(raw);
    let valid = false;
    if (json) { try { JSON.parse(json); valid = true; } catch {} }
    if (!valid) { console.warn(`⚠️  Inválido, se omite: ${folder}/${name}`); bad++; continue; }
    const gz = gzipSync(Buffer.from(json, "utf8"), { level: 9 });
    await writeFile(path.join(OUT, folder, name + ".gz"), gz);
    totalIn += Buffer.byteLength(raw); totalOut += gz.length; ok.push(name);
  }
  index[folder] = ok;
  console.log(`📁 ${folder}: ${ok.length}/${names.length} archivo(s)`);
}

await writeFile(path.join(OUT, "index.json"), JSON.stringify(index, null, 2) + "\n", "utf8");
console.log(`✅ ${mb(totalIn)} → ${mb(totalOut)} (${bad} omitidos). levels/index.json generado.`);
if (totalOut > 900 * 1048576) console.warn("⚠️  Aún supera ~900 MB: GitHub Pages permite máx. 1 GB por sitio.");