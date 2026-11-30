// Level1_1Generator
import { listFiles, loadAndDecode, shuffle } from "./levels.js";
import { buildFallbackNameAndDesc, cleanText } from "./names.js";
const FOLDER = "1-1 SMB";

export async function loadRandomLevel() {
  const files = shuffle(await listFiles(FOLDER));
  if (!files.length) throw new Error("Error al recuperar los datos");
  let jsonStr = null;
  for (const f of files) { jsonStr = await loadAndDecode(FOLDER, f); if (jsonStr) break; }
  if (!jsonStr) throw new Error("No se pudo leer ningún dato");

  const [suffix, rawDesc] = buildFallbackNameAndDesc();
  const name = cleanText(`1-1 ${suffix}`, true).slice(0, 46);
  const desc = cleanText(rawDesc, true).slice(0, 80) || name;

  const json = JSON.parse(jsonStr);
  const s1 = json.S0?.S1?.[0];
  if (s1) { s1.desc = desc; if ("name" in s1) s1.name = name; }
  else {
    const aj = json.MAIN?.AJUSTES?.[0];
    if (aj) { aj.description = desc; if ("name" in aj) aj.name = name; if ("desc" in aj) aj.desc = desc; }
  }
  return { json, name };
}
