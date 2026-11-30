// TraditionalLevelGenerator + KaizoLevelGenerator (unificados; difieren en CFG)
import { listFiles, loadAndDecode, shuffle } from "./levels.js";
import { buildUniqueFallback } from "./names.js";
import { applyObjectSwaps } from "./orchestrator.js";

export const LEVEL_SIZES = {
  SMALL:  { numSegments: 5,  goalPosition: 2256, totalSize: 2416 },
  MEDIUM: { numSegments: 10, goalPosition: 4496, totalSize: 4656 },
  LARGE:  { numSegments: 20, goalPosition: 8976, totalSize: 9136 },
};
const CFG = {
  traditional: { folder: "Tradicional", label1: 0,  label2: 7,  forceStyle: null },
  kaizo:       { folder: "Kaizo",       label1: 10, label2: 13, forceStyle: 2 },
};
const SEGMENT_LENGTH = 448, GRID = 16, SAFE_ZONE_END = 96, GB_LEVEL_ID = "obj_gb_level", DEFAULT_PIPE_ID = "obj_tuberia";
const PIPE_KW = ["pipe", "tuberia", "tubo", "pipebase", "gb_level"];
const TILE_LAYERS = ["S2", "S3"];
const TRUE_POINTERS = ["air", "fire", "claw", "energy"];
const NUMERIC_FLAGS = ["pinkcoin", "rock", "can_complement", "sierra", "bumper", "ice"];
const GOAL_IDS = ["obj_goalcard", "obj_flagpole", "obj_goalgate", "obj_goalcard_res", "obj_goalcard_get", "obj_goalcard_res_smw"];
const isPipe = id => PIPE_KW.some(k => id.toLowerCase().includes(k));
const GB = ["spr_SMB_gb_level", "spr_SMB3_gb_level", "spr_SMW_gb_level", "spr_NSMBU_gb_level", "spr_SM3DW_gb_level"];
const gbSprite = gs => GB[gs] ?? "spr_SMB3_gb_level";
const STYLE_NAMES = ["memeweriano clasico", "super memewe 3", "super meme world", "new memeweriano u hd", "memewe 3d"];
const has = (o, k) => k in o && o[k] !== null && o[k] !== undefined;
const num = (v, d) => (typeof v === "number" && !isNaN(v) ? v : d);

// ── helpers de lectura con claves legacy ──
const safeInt = (o, k, lk, d) => has(o, k) ? Math.trunc(num(o[k], d)) : has(o, lk) ? Math.trunc(num(o[lk], d)) : d;
const safeDouble = (o, k, lk, d) => has(o, k) ? num(o[k], d) : has(o, lk) ? num(o[lk], d) : d;
const safeMinus1 = (o, k, lks) => { if (has(o, k)) return num(o[k], -1); for (const a of lks) if (a !== k && has(o, a)) return num(o[a], -1); return -1; };

// ── Autotile ──
function rng(gx, gy, seed) {
  let h = (BigInt(gx) * 374761393n + BigInt(gy) * 1234567891n + BigInt(seed) * 2654435769n) & 0xFFFFFFFFn;
  h ^= h >> 13n; h = (h * 1540483477n) & 0xFFFFFFFFn; h ^= h >> 15n;
  return Number(h & 0xFFFFFFFFn);
}
const pick = (arr, gx, gy, seed) => arr.length ? arr[rng(gx, gy, seed) % arr.length] : 0;

function autotileIndex(grid, gx, gy) {
  const h = (dx, dy) => grid.has(`${gx + dx},${gy + dy}`);
  const T = h(0,-1), L = h(-1,0), R = h(1,0), B = h(0,1), TL = h(-1,-1), TR = h(1,-1), BL = h(-1,1), BR = h(1,1);
  if (!T && !L && !R && !B) return 44;
  if (T && !L && !R && !B) return 0;
  if (!T && !L && !R && B) return 2;
  if (!T && !L && R && !B) return 1;
  if (!T && L && !R && !B) return 3;
  if (T && !L && !R && B) return 45;
  if (!T && L && R && !B) return pick([46,50,51,52], gx, gy, 1);
  if (T && !L && R && !B) return TR ? 8 : 4;
  if (T && L && !R && !B) return TL ? 11 : 7;
  if (!T && !L && R && B) return BR ? 9 : 5;
  if (!T && L && !R && B) return BL ? 10 : 6;
  if (!T && L && R && B) {
    if (!BL && !BR) return 13; if (!BL && BR) return 19; if (BL && !BR) return 20;
    if (!TL && !TR) return pick([21,53,54,55], gx, gy, 5);
    if (TL && !TR) return pick([53,54], gx, gy, 3);
    if (!TL && TR) return pick([54,55], gx, gy, 4);
    return pick([21,53,54,55], gx, gy, 5);
  }
  if (T && L && R && !B) {
    if (!TL && !TR) return 15; if (TL && !TR) return 42;
    if (!TL && TR) return BR ? 25 : 39;
    return pick([27,56,57,58], gx, gy, 9);
  }
  if (T && L && !R && B) { if (!TL) return 22; if (TL && !BL) return 23; return pick([24,62,63,64], gx, gy, 16); }
  if (T && !L && R && B) { if (!TR) return 17; return pick([18,59,60,61], gx, gy, TR && !BR ? 19 : 20); }
  const mTL = !TL, mTR = !TR, mBL = !BL, mBR = !BR;
  const missing = +mTL + +mTR + +mBL + +mBR;
  if (missing === 0) return pick([43,47,48,49], gx, gy, 0);
  if (missing === 1) { if (mTL) return 39; if (mTR) return 42; if (mBL) return 40; if (mBR) return 41; }
  if (missing === 2) {
    if (mTL && mTR && !mBL && !mBR) return 34;
    if (mTL && mBR) return 35; if (mTR && mBL) return 35;
    if (mTL && mTR) return pick([39,42], gx, gy, 21);
    if (mBL && mBR) return pick([40,41], gx, gy, 22);
    if (mTL && mBL) return pick([39,40], gx, gy, 23);
    if (mTR && mBR) return pick([42,41], gx, gy, 24);
  }
  if (missing === 3) {
    if (!mTL) return pick([39,43,47,48,49], gx, gy, 25);
    if (!mTR) return pick([42,43,47,48,49], gx, gy, 26);
    if (!mBL) return pick([40,43,47,48,49], gx, gy, 27);
    if (!mBR) return pick([41,43,47,48,49], gx, gy, 28);
  }
  return pick([43,47,48,49], gx, gy, 29);
}
function applyAutotile(s2) {
  const isGround = t => { const id = t.ID ?? ""; return !id || /ground|suelo|block|bloque/i.test(id); };
  const set = new Set();
  s2.forEach(t => { if (isGround(t)) set.add(`${Math.trunc((t.xx ?? 0) / GRID)},${Math.trunc((t.yy ?? 0) / GRID)}`); });
  s2.forEach(t => { if (isGround(t)) t.i = autotileIndex(set, Math.trunc((t.xx ?? 0) / GRID), Math.trunc((t.yy ?? 0) / GRID)); });
}

// ── Normalización y constructores ──
function normalizeObjectStable(c, orig) {
  const mv = (from, to, fn = v => v) => { if (from in c) { c[to] = fn(c[from]); delete c[from]; } };
  if ("x_pos" in c) delete c.x_pos;
  if ("y_pos" in c) { c.yy = num(orig.y_pos, 368); delete c.y_pos; }
  mv("object", "ID"); mv("index", "i"); mv("sprite", "spr"); mv("color", "clr"); mv("size", "sz");
  mv("width", "wth"); mv("height", "hht"); mv("depth", "dph"); mv("paracaidas", "parachute");
  mv("progresivo", "progress"); mv("modo_water", "w_mode"); mv("direct_t", "dir"); mv("rotacion", "rot");
  if ("s_scaley" in c) { const r = num(c.s_scaley, 1); c.scl = r === 0 ? 1 : r; delete c.s_scaley; }
  TRUE_POINTERS.forEach(k => { if (!has(c, k)) c[k] = null; });
  NUMERIC_FLAGS.forEach(k => { if (!has(c, k)) c[k] = 0; });
  ["parachute","progress","wings","sprout","rot","dir","inup","w_mode","key","sz","i","clr","dph","wth","hht"].forEach(k => { if (!has(c, k)) c[k] = 0; });
  c.scl = num(c.scl, 1) <= 0 ? 1 : c.scl;
  c.sprout = Math.max(0, num(c.sprout, 0));
  if (!c.spr) delete c.spr;
}
function buildTile(o, xx, yy, layer) {
  const c = { yy, i: safeInt(o, "i", "index", 0), xx };
  const id = o.ID ?? o.object ?? "";
  if (id) c.ID = id; else if (layer === "S2") c.ID = "obj_ground";
  return c;
}
function buildS4(o, id, xx, yy) {
  const c = {};
  TRUE_POINTERS.forEach(k => c[k] = null);
  NUMERIC_FLAGS.forEach(k => c[k] = safeInt(o, k, k, 0));
  Object.assign(c, {
    yy, xx, ID: id, key: safeInt(o, "key", "key", 0), sprout: Math.max(0, safeInt(o, "sprout", "sprout", 0)),
    wings: safeInt(o, "wings", "wings", 0), w_mode: safeInt(o, "w_mode", "modo_water", 0), rot: safeInt(o, "rot", "rotacion", 0),
    parachute: safeInt(o, "parachute", "paracaidas", 0), progress: safeInt(o, "progress", "progresivo", 0),
    inup: safeInt(o, "inup", "inup", 0), dir: safeInt(o, "dir", "direct_t", 0), sz: safeInt(o, "sz", "size", 0),
    i: safeInt(o, "i", "index", 0), clr: safeInt(o, "clr", "color", 0), dph: safeInt(o, "dph", "depth", 0),
  });
  const s = safeDouble(o, "scl", "s_scaley", 1); c.scl = s <= 0 ? 1 : s;
  c.wth = safeDouble(o, "wth", "width", 0); c.hht = safeDouble(o, "hht", "height", 0);
  const spr = o.spr ?? o.sprite ?? ""; if (spr) c.spr = spr;
  return c;
}
function buildS5(o, id, xx, yy, gs) {
  const c = buildS4(o, id, xx, yy);
  if (id === GB_LEVEL_ID) c.spr = gbSprite(gs);
  c.sclx = safeDouble(o, "sclx", "sclx", 1); c.wrp = safeInt(o, "wrp", "wrp", 0); c.msk = safeInt(o, "msk", "msk", 0);
  c.xscl = safeDouble(o, "xscl", "xscale", 1); c.yscl = safeDouble(o, "yscl", "yscale", 1);
  c.t_sz = safeInt(o, "t_sz", "t_size", 0);
  const td = safeInt(o, "t_dir", "t_direct_t", 0); c.t_dir = td; c.t_direct_t = td;
  c.t_clr = safeInt(o, "t_clr", "t_color", 0);
  c.t_s_sclx = safeDouble(o, "t_s_sclx", "t_s_scalex", 1); c.t_s_scly = safeDouble(o, "t_s_scly", "s_scaley", 1);
  c.t_rot = safeDouble(o, "t_rot", "t_rot", 0); c.t_xscl = safeDouble(o, "t_xscl", "t_xscl", 1); c.t_yscl = safeDouble(o, "t_yscl", "t_yscl", 1);
  c.t_x_pos = Math.trunc(safeDouble(o, "t_x_pos", "t_x_pos", -1)); c.t_y_pos = Math.trunc(safeDouble(o, "t_y_pos", "t_y_pos", -1));
  return c;
}
function buildS7(o, id, xx, yy) {
  const c = buildS4(o, id, xx, yy);
  c.xscl = safeDouble(o, "xscl", "xscale", 1); c.yscl = safeDouble(o, "yscl", "yscale", 1);
  if (c.wth < 1) c.wth = 1; if (c.hht < 1) c.hht = 1;
  return c;
}
function buildS8(o, id, xx, yy) {
  const c = buildS4(o, id, xx, yy);
  const drX = safeMinus1(o, "dr_x", ["dr_x","dest_x","target_x","door_x","link_x"]);
  const drY = safeMinus1(o, "dr_y", ["dr_y","dest_y","target_y","door_y","link_y"]);
  if (drX >= 0) c.dr_x = drX; if (drY >= 0) c.dr_y = drY;
  if (c.scl <= 0) c.scl = 1;
  ["sclx","xscl","yscl","t_s_sclx","t_s_scly","t_xscl","t_yscl","wrp","msk","t_sz","t_dir","t_direct_t","t_clr","t_rot","t_x_pos","t_y_pos"].forEach(k => delete c[k]);
  return c;
}
function getMaxX(json) {
  let max = 0;
  ["S2","S4","SUELO","OBJETOS"].forEach(l => (json[l] ?? []).forEach(o => { const x = Math.trunc(num(o.xx, num(o.x_pos, 0))); if (x > max) max = x; }));
  return max === 0 ? 2500 : max;
}
const dateStr = () => { const d = new Date(), p = n => String(n).padStart(2, "0"); return [`${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()}`, `${p(d.getHours())}:${p(d.getMinutes())}`]; };
const clone = o => JSON.parse(JSON.stringify(o));

// ════════════ PUNTO DE ENTRADA ════════════
// Devuelve { json, name } o lanza Error
export async function generateLevel({ kind, username, sizeKey = "SMALL", custom = null }) {
  const cfg = CFG[kind], size = LEVEL_SIZES[sizeKey];
  const files = shuffle(await listFiles(cfg.folder)).slice(0, size.numSegments * 2);
  if (!files.length) throw new Error("No se pudo obtener los datos");

  // Decodificar exactamente numSegments archivos válidos
  const segments = [];
  for (const f of files) {
    if (segments.length >= size.numSegments) break;
    const d = await loadAndDecode(cfg.folder, f);
    if (d) segments.push(d);
  }
  if (!segments.length) throw new Error("No se pudo leer ningún dato");

  const first = JSON.parse(segments[0]);
  const srcBase = first.S0 ?? first.MAIN;
  const oldS1 = srcBase?.S1?.[0] ?? first.AJUSTES?.[0] ?? srcBase?.AJUSTES?.[0] ?? {};
  const origStyle = num(oldS1.gamestyle, num(oldS1.apariencia, 0));
  const gametheme = oldS1.gametheme ?? oldS1.entorno ?? "ground";
  const styleOut = cfg.forceStyle ?? origStyle;
  const [aiName, aiDesc] = buildUniqueFallback(gametheme.replace(/_/g, " "), STYLE_NAMES[origStyle] ?? "memewe", kind);
  const [date, time] = dateStr();

  const s1 = {
    goal_y: num(oldS1.goal_y, num(oldS1.goal_y_pos, 368)), nightmode: num(oldS1.nightmode, num(oldS1.modo_noche, 0)),
    label_1: cfg.label1, autoscroll: 0, t_conditions: 0, wl: num(oldS1.wl, num(oldS1.water_level, 416)), mtrs: 0, wl_speed: 0.2,
    c_conditions: 0, conditions: 0, t: 1, start_y: num(oldS1.start_y, 400), date, time,
    goal_x: size.goalPosition, size: size.totalSize, gamestyle: styleOut, gametheme, ds_s: 0, label_2: cfg.label2,
    user: username, wl_limit: 416, o_conditions: 0, timer: 500, name: aiName, desc: aiDesc, tag1: cfg.label1, tag2: cfg.label2,
  };
  if (custom) Object.assign(s1, { gamestyle: custom.gamestyle, gametheme: custom.gametheme, nightmode: custom.nightmode, name: custom.levelName });
  const finalStyle = custom ? custom.gamestyle : styleOut;

  const layers = ["S2","S3","S4","S5","S6","S7","S8"];
  const S0 = { S1: [s1] }; layers.forEach(l => S0[l] = []);
  const SB1 = { S1: [clone(s1)] }; layers.forEach(l => SB1[l] = []);
  const res = { S0, SB1 };

  const spawnY = s1.start_y, clearMin = spawnY - 48, clearMax = spawnY - 16;
  let goalMoved = null;
  const layersMap = {
    S2: ["S2","SUELO","GROUND"], S3: ["S3","DECORACION"], S4: ["S4","NIVEL","OBJETOS","ENEMIGOS","BLOQUES"],
    S5: ["S5","TUBERIAS"], S7: ["S7","PLATAFORMAS"], S8: ["S8","PUERTAS"],
  };

  segments.forEach((str, i) => {
    const json = JSON.parse(str); const src = json.S0 ?? json.MAIN; if (!src) return;
    const widthOffset = i * SEGMENT_LENGTH, maxX = getMaxX(src);
    const cropStart = maxX > SEGMENT_LENGTH ? Math.floor(Math.random() * (Math.floor((maxX - SEGMENT_LENGTH) / GRID) + 1)) * GRID : 0;
    const cropEnd = cropStart + SEGMENT_LENGTH;

    for (const [target, keys] of Object.entries(layersMap)) for (const key of keys) {
      const arr = src[key]; if (!Array.isArray(arr)) continue;
      for (const o of arr) {
        const id = o.ID ?? o.object ?? "";
        const ox = num(o.xx, num(o.x_pos, 0));
        if (!id && !TILE_LAYERS.includes(target) && target !== "S5") continue;
        if (GOAL_IDS.includes(id)) {
          if (i === 0 && !goalMoved) {
            goalMoved = clone(o); goalMoved.xx = size.goalPosition; goalMoved.yy = Math.trunc(num(o.yy, num(o.y_pos, 368)));
            normalizeObjectStable(goalMoved, o);
          }
          continue;
        }
        if (ox < cropStart || ox > cropEnd) continue;
        const newXX = Math.trunc(ox) - cropStart + widthOffset, newYY = Math.trunc(num(o.yy, num(o.y_pos, 0)));
        if (i === 0 && newXX <= SAFE_ZONE_END && newYY >= clearMin && newYY <= clearMax) continue;

        let c;
        if (TILE_LAYERS.includes(target)) c = buildTile(o, newXX, newYY, target);
        else if (target === "S5" || isPipe(id)) c = buildS5(o, id, newXX, newYY, finalStyle);
        else if (target === "S7") c = buildS7(o, id, newXX, newYY);
        else if (target === "S8") c = buildS8(o, id, newXX, newYY);
        else c = buildS4(o, id, newXX, newYY);

        const dest = isPipe(id) && target !== "S5" ? "S5" : target;
        if (dest === "S5" && !c.ID) c.ID = DEFAULT_PIPE_ID;
        S0[dest].push(c);
      }
    }
  });

  if (goalMoved) S0.S4.push(goalMoved);
  applyAutotile(S0.S2);
  if (custom?.swapRequest) applyObjectSwaps(S0.S4, custom.swapRequest, sizeKey, S0.S5);

  [S0, SB1].forEach(b => { b.S1[0].name = aiName; b.S1[0].desc = aiDesc; });
  if (custom) { S0.S1[0].name = aiName; } // igual que el original: el nombre final lo decide aiName
  return { json: res, name: aiName.trim().slice(0, 46) || (kind === "kaizo" ? "Nivel Kaizo" : "Nivel Mix Tradicional") };
}
