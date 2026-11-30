// LevelPreviewView → <canvas>
export class LevelPreview {
  constructor(canvas) { this.canvas = canvas; this.ctx = canvas.getContext("2d"); this.items = []; this.top = 0; this.worldW = 0; this.worldH = 432; }
  setLevel(json) {
    this.items = [];
    const root = json.S0 ?? json.MAIN; if (!root) return;
    this.#layer(root, ["S2","SUELO","GROUND"], 16, 16, () => "rgb(160,100,50)");
    this.#layer(root, ["S4","NIVEL","OBJETOS","ENEMIGOS","BLOQUES"], 16, 16, id => this.#color(id));
    this.#layer(root, ["S5","TUBERIAS"], 32, 32, () => "rgb(40,180,70)");
    this.#layer(root, ["S7","PLATAFORMAS"], 48, 8, () => "lightgray");
    this.#layer(root, ["S8","PUERTAS"], 16, 32, () => "rgb(170,90,220)");
    if (this.items.length) {
      let minY = Infinity, maxY = -Infinity, maxX = 0;
      for (const it of this.items) { minY = Math.min(minY, it.y); maxY = Math.max(maxY, it.y + it.h); maxX = Math.max(maxX, it.x + it.w); }
      this.top = Math.min(minY, maxY - 432); this.worldH = maxY - this.top; this.worldW = maxX;
    } else this.worldW = 0;
    this.render();
  }
  #layer(root, keys, w, h, color) {
    keys.forEach(k => (root[k] ?? []).forEach(o => {
      const id = o.ID ?? o.object ?? "";
      this.items.push({ x: o.xx ?? o.x_pos ?? 0, y: o.yy ?? o.y_pos ?? 0, w, h, c: color(id) });
    }));
  }
  #color(id) {
    const enemies = ["goomb","koopa","spiny","boo_","bowser","bro","thwomp","blooper","cheep","lakitu","bomb","chuck","pplant","beetle","bones"];
    if (id.includes("goal") || id.includes("flagpole")) return "cyan";
    if (id.includes("coin")) return "yellow";
    if (id.includes("block")) return "rgb(255,150,0)";
    if (enemies.some(e => id.includes(e))) return "rgb(230,50,50)";
    return "white";
  }
  setHeight(px) { this.heightPx = px; this.render(); }
  render() {
    const h = Math.max(1, Math.floor(this.heightPx ?? 300)), scale = h / this.worldH;
    const w = Math.max(1, Math.floor(this.worldW * scale));
    this.canvas.width = w; this.canvas.height = h;
    this.canvas.style.width = w + "px"; this.canvas.style.height = h + "px";
    const c = this.ctx; c.scale(scale, scale); c.translate(0, -this.top);
    for (const it of this.items) { c.fillStyle = it.c; c.fillRect(it.x, it.y, it.w, it.h); }
  }
}
