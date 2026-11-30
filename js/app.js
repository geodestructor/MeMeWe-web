// MainFragment + DownloadActivity
import { loadKeywords } from "./levels.js";
import { generateLevel } from "./generator.js";
import { loadRandomLevel } from "./level11.js";
import { interpretPrompt } from "./orchestrator.js";
import { signLevel } from "./swe.js";
import { LevelPreview } from "./preview.js";

const $ = id => document.getElementById(id);
let selectedSize = "SMALL", isProcessing = false, current = null; // current = {json, name, username}

function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2500); }

// ── Usuario ──
$("etUser").value = localStorage.getItem("username") ?? "Player";
const saveUser = () => localStorage.setItem("username", $("etUser").value);
$("btnSave").onclick = () => { saveUser(); toast("Usuario guardado"); $("etUser").blur(); };
$("etUser").onblur = saveUser;
const username = () => $("etUser").value.trim() || "Player";

// ── Selector de tamaño ──
const sizeBtns = { SMALL: $("btnSizeSmall"), MEDIUM: $("btnSizeMedium"), LARGE: $("btnSizeLarge") };
Object.entries(sizeBtns).forEach(([k, b]) => b.onclick = () => {
  selectedSize = k; Object.entries(sizeBtns).forEach(([k2, b2]) => b2.classList.toggle("sel", k2 === k));
});

// ── Control de estado ──
const MAIN_BTNS = ["btnTraditional","btnCustom","btnLevel1_1","btnKaizo","btnSave"];
function setEnabled(on) { MAIN_BTNS.forEach(id => $(id).disabled = !on); Object.values(sizeBtns).forEach(b => b.style.pointerEvents = on ? "" : "none"); }
const spinner = (id, on) => $(id).hidden = !on;
function finish() { isProcessing = false; setEnabled(true); ["progressTraditional","progressKaizo","progressCustom","progressLevel1_1"].forEach(i => spinner(i, false)); }
async function runOnce(progressId, task) {
  if (isProcessing) return toast("⏳ Espera, ya hay una operación en curso...");
  isProcessing = true; setEnabled(false); if (progressId) spinner(progressId, true);
  try { const r = await task(); if (r) openDownload(r); }
  catch (e) { console.error(e); toast("❌ " + e.message); }
  finally { finish(); }
}

// ── Botones de generación ──
$("btnTraditional").onclick = () => runOnce("progressTraditional", async () => {
  toast("🍄 Creando Nivel Tradicional..."); return { ...await generateLevel({ kind: "traditional", username: username(), sizeKey: selectedSize }), username: username() };
});
$("btnKaizo").onclick = () => runOnce("progressKaizo", async () => {
  toast("💀 Creando Nivel Kaizo..."); return { ...await generateLevel({ kind: "kaizo", username: username(), sizeKey: selectedSize }), username: username() };
});
$("btnLevel1_1").onclick = () => runOnce("progressLevel1_1", async () => {
  toast("🏰 Creando nivel 1-1..."); return { ...await loadRandomLevel(), username: username() };
});

// ── Diálogo de nivel personalizado ──
$("btnCustom").onclick = () => {
  if (isProcessing) return toast("⏳ Espera, ya hay una operación en curso...");
  const dlg = document.createElement("dialog");
  dlg.innerHTML = `<h3>Nivel Personalizado</h3><p class="small">Describe el nivel que quieres (tema, estilo, tamaño, objetos...)</p>
    <textarea placeholder="Ej: nivel kaizo de castillo con muchos bowser"></textarea>
    <menu><button class="btn dark" value="cancel">Cancelar</button><button class="btn" style="background:#FFCC00;color:#000" value="ok">Generar</button></menu>`;
  document.body.appendChild(dlg); dlg.showModal();
  dlg.querySelector("menu").onclick = e => {
    const v = e.target.value; if (!v) return;
    const prompt = dlg.querySelector("textarea").value; dlg.close(); dlg.remove();
    if (v !== "ok" || !prompt.trim()) return;
    runOnce("progressCustom", async () => {
      toast("✨ Creando Nivel Personalizado...");
      await loadKeywords();   // keywords.json debe estar cargado antes de interpretar
      const p = interpretPrompt(prompt);
      const r = await generateLevel({ kind: p.category, username: username(), sizeKey: p.sizeKey, custom: p });
      return { ...r, username: username() };
    });
  };
  dlg.addEventListener("cancel", () => dlg.remove());
};

// ═════════ Pantalla de descargas ═════════
const preview = new LevelPreview($("levelPreview"));
const dlBtn = $("btnDownloadSWE"), shBtn = $("btnShareSWE");
let zoom = 70, readyTimer = null; const ZMIN = 40, ZMAX = 100, ZSTEP = 15;

function recursiveUpdateUser(obj, name) {
  let n = 0;
  if (Array.isArray(obj)) obj.forEach(v => n += recursiveUpdateUser(v, name));
  else if (obj && typeof obj === "object") for (const k of Object.keys(obj)) { if (k === "user") { obj[k] = name; n++; } else n += recursiveUpdateUser(obj[k], name); }
  return n;
}
function applyZoom() {
  preview.setHeight($("previewContainer").clientHeight * zoom / 100);
  $("btnZoomOut").disabled = zoom <= ZMIN; $("btnZoomIn").disabled = zoom >= ZMAX;
}
$("btnZoomOut").onclick = () => { zoom = Math.max(ZMIN, zoom - ZSTEP); applyZoom(); };
$("btnZoomIn").onclick = () => { zoom = Math.min(ZMAX, zoom + ZSTEP); applyZoom(); };
window.addEventListener("resize", () => { if (!$("screenDownload").hidden) applyZoom(); });
$("btnClose").onclick = () => { clearTimeout(readyTimer); $("screenDownload").hidden = true; $("screenMain").hidden = false; current = null; };

function openDownload(level) {
  current = level;
  $("screenMain").hidden = true; $("screenDownload").hidden = false;
  $("tvLevelName").textContent = level.name;
  dlBtn.disabled = true; dlBtn.textContent = "Preparando..."; shBtn.disabled = true;
  clearTimeout(readyTimer);
  readyTimer = setTimeout(() => {   // el original espera 1.5 s
    if (!current) return;
    preview.setLevel(level.json);
    applyZoom();
    recursiveUpdateUser(level.json, level.username || "Jugador");
    dlBtn.disabled = false; dlBtn.textContent = "Descargar .swe"; shBtn.disabled = false;
  }, 1500);
}

async function buildFile() {
  const signed = await signLevel(JSON.stringify(current.json));
  const fileName = `${current.name || "Nivel"}.swe`;
  return new File([signed], fileName, { type: "application/octet-stream" });
}
dlBtn.onclick = async () => {
  try {
    const f = await buildFile(), a = document.createElement("a");
    a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast("✅ Descargado: " + f.name);
    $("btnClose").click();
  } catch (e) { toast("❌ Error al guardar el archivo"); console.error(e); }
};
shBtn.onclick = async () => {
  try {
    const f = await buildFile();
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: f.name });
    else { dlBtn.click(); }
  } catch (e) { if (e.name !== "AbortError") toast("❌ Error al compartir: " + e.message); }
};

// ── Inicio ──
loadKeywords();
