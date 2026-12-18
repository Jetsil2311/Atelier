// Ambiente vivo del encabezado: campos de color difuminados, resplandor, bokeh,
// partículas (lluvia, nieve, hojas, pétalos, chispas) y decoración festiva.
// No es realista: transmite un sentimiento. Sin dependencias de React.
import type { Season } from "@/lib/types";
import type { EventKey, Phase, Wx } from "@/lib/context";

export interface SceneConfig { phase: Phase; wx: Wx; season: Season; event: EventKey | null; paper: string }
export interface SceneReading { light: boolean }

type RGB = [number, number, number];
const R = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
function rgb(h: string): RGB { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function hex(r: number, g: number, b: number) { return "#" + ((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).slice(1); }
function mix(a: string, b: string, t: number) { const x = rgb(a), y = rgb(b); return hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); }
function rgba(h: string, a: number) { const x = rgb(h); return `rgba(${x[0]},${x[1]},${x[2]},${a})`; }
function relLum(r: number, g: number, b: number) {
  const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

interface Mood { b: [string, string, string]; bl: [string, string, string]; g: string; light: boolean; cozy: boolean }

// Paletas por contexto. Regla: la zona del texto queda muy clara o muy oscura, nunca en tonos medios.
function pickMood(c: SceneConfig): Mood {
  const dim = c.phase === "dusk" || c.phase === "night";
  const { wx, event: ev, season: se } = c;
  const cozy = wx === "cold" || wx === "snow" || (se === "winter" && wx !== "rain");
  let m: Omit<Mood, "cozy" | "light"> & { light?: boolean };
  if (ev === "navidad" || ev === "nochebuena")
    m = dim ? { b: ["#1E0B0F", "#45141B", "#8E3A26"], bl: ["#8E1F2B", "#1F4B33", "#D9822B"], g: "#FFC15A" }
            : { b: ["#2C0F12", "#5A1B22", "#A84B2C"], bl: ["#B3242F", "#2F6B4F", "#F0A04B"], g: "#FFC15A" };
  else if (ev === "anio") m = { b: ["#0B0E2C", "#231552", "#6E3872"], bl: ["#E4A93A", "#5B3BA8", "#D1507A"], g: "#FFD27A" };
  else if (ev === "muertos") m = { b: ["#1A0C27", "#3F1540", "#B0501A"], bl: ["#FFA41B", "#B0267A", "#5B2A86"], g: "#FFB02E" };
  else if (ev === "patrias") m = { b: ["#0C3324", "#185A3B", "#9E2632"], bl: ["#2E9E64", "#F6F1E4", "#C8102E"], g: "#FFE6A3" };
  else if (ev === "valentin")
    m = dim ? { b: ["#33111F", "#66223D", "#B5506A"], bl: ["#E5527A", "#FFC2A8", "#8A2A5A"], g: "#FFC9B8" }
            : { b: ["#FCEAEF", "#F8D3DE", "#EDA3B8"], bl: ["#FFFFFF", "#F08FAA", "#FFD5C2"], g: "#FFF1C9", light: true };
  else if (wx === "rain")
    m = dim ? { b: ["#0C1520", "#1C2B3A", "#3F5768"], bl: ["#3E6A8A", "#2A4B66", "#7C9BB0"], g: "#9FB8CC" }
            : { b: ["#1F2D3A", "#33475A", "#6C8697"], bl: ["#5F86A3", "#3B5870", "#A9BFCC"], g: "#C9D8E2" };
  else if (cozy)
    m = dim ? { b: ["#190C0A", "#3E1C13", "#8A4220"], bl: ["#C2562A", "#7A2E22", "#F0A04B"], g: "#FFB347" }
            : { b: ["#251310", "#522819", "#C06C2A"], bl: ["#C2562A", "#8A3A26", "#FFB347"], g: "#FFB347" };
  else if (dim)
    m = c.phase === "night" ? { b: ["#0B0F2A", "#1F1846", "#4E2F5C"], bl: ["#6B4BB0", "#E0905A", "#2F3E8A"], g: "#F6D58A" }
                            : { b: ["#241B42", "#5E2C4C", "#C86E3E"], bl: ["#F4A95C", "#B04A7A", "#5A4A9A"], g: "#FFC983" };
  else if (se === "autumn") m = { b: ["#FCF0DD", "#F7DDB9", "#E7A970"], bl: ["#F0A36A", "#FBEBCF", "#D8794A"], g: "#FFD36B", light: true };
  else if (se === "spring") m = { b: ["#FDEEF1", "#FAEBDD", "#DDEDCC"], bl: ["#F8C6D3", "#D3EBBC", "#FFF6D6"], g: "#FFE08A", light: true };
  else if (se === "summer") m = { b: ["#FFF3CF", "#FFE0B8", "#A9E0D5"], bl: ["#FFC97A", "#8ED9D2", "#FFB09A"], g: "#FFD54A", light: true };
  else m = { b: ["#FDEDD2", "#FAD9B8", "#F4BCAE"], bl: ["#FFDE98", "#F8BDBD", "#FFF4DE"], g: "#FFC94D", light: true };
  if (wx === "cloud" && !cozy && !dim && !ev) {
    m = { b: m.b.map((x) => mix(x, "#D9D5DC", 0.45)) as Mood["b"], bl: m.bl.map((x) => mix(x, "#D9D5DC", 0.4)) as Mood["bl"], g: "#FFF0C8", light: true };
  }
  return { b: m.b, bl: m.bl, g: m.g, light: !!m.light, cozy };
}

type Kind = "rain" | "snow" | "leaf" | "petal" | "mote" | "heart" | "conf";
interface P { k: Kind; x: number; y: number; ph: number; v: number; sw: number; s: number; r: number; rot: number; vr: number; fl: number; vf: number; c: string; l: number; a: number; w: number; h: number; fire: boolean; ember: boolean }
interface Bauble { fx: number; L: number; r: number; c: string; th: number; om: number; ph: number; band: boolean; ax: number; ay: number; bx: number; by: number }
interface Burst { x: number; y: number; age: number; c: string; pts: { a: number; v: number }[] }

export class Scene {
  private ctx: CanvasRenderingContext2D;
  private W = 0; private H = 0; private dpr = 1;
  private c: SceneConfig | null = null;
  private mood!: Mood;
  private time = 0; private raf = 0; private last = 0; private running = false; private visible = true;
  private scrim = 0.2;
  private parts: P[] = [];
  private splash: { x: number; y: number; t: number }[] = [];
  private bursts: Burst[] = [];
  private nextBurst = 1;
  private bokeh: { x: number; y: number; r: number; ph: number; sp: number; a: number }[] = [];
  private garland = false; private flags = false;
  private needles: { u: number; a: number; l: number; c: string; o: number }[] = [];
  private berries: { u: number; o: number }[] = [];
  private baubles: Bauble[] = [];
  private lights: { u: number; c: string; p: number; s: number }[] = [];
  private frameEvery: number;
  private frameCount = 0;
  readonly reduced: boolean;

  constructor(private canvas: HTMLCanvasElement, private onReading: (r: SceneReading) => void) {
    this.ctx = canvas.getContext("2d")!;
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & { deviceMemory?: number };
    // Gama media: 30 fps y menos densidad de píxeles.
    this.frameEvery = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 ? 2 : 1;
    canvas.addEventListener("pointerdown", this.onTap);
  }

  configure(c: SceneConfig) {
    this.c = c;
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !this.c) return;
    this.W = r.width; this.H = r.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.frameEvery > 1 ? 1.5 : 2);
    this.canvas.width = Math.round(this.W * this.dpr);
    this.canvas.height = Math.round(this.H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.build();
    this.measure();
    if (!this.running) this.draw(0);
  }

  start() {
    if (this.reduced) { this.time = 5; this.draw(0); return; }
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  setVisible(v: boolean) { this.visible = v; }

  destroy() { this.stop(); this.canvas.removeEventListener("pointerdown", this.onTap); }

  private frame = (ts: number) => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);
    if (!this.visible || document.hidden) { this.last = ts; return; }
    if (++this.frameCount % this.frameEvery) return;
    const dt = Math.min(0.05, (ts - this.last) / 1000 || 0);
    this.last = ts;
    this.time += dt;
    this.draw(dt);
  };

  // Mide el fondo detrás del texto y decide tinta clara u oscura (contraste real, no supuesto).
  private measure() {
    const { W, H } = this;
    this.ctx.save();
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.scrim = 0;
    this.drawMood();
    const img = this.ctx.getImageData(0, Math.round(H * 0.2 * this.dpr), Math.round(W * 0.75 * this.dpr), Math.round(H * 0.45 * this.dpr));
    this.ctx.restore();
    let sum = 0, n = 0;
    const step = 4 * 37;
    for (let i = 0; i < img.data.length; i += step) { sum += relLum(img.data[i]!, img.data[i + 1]!, img.data[i + 2]!); n++; }
    const L = n ? sum / n : 0;
    // Contraste contra tinta oscura (#1E1A16 ≈ 0.011) y clara (#FFF8EE ≈ 0.94).
    const vsDark = (L + 0.05) / 0.061, vsLight = 0.99 / (L + 0.05);
    const light = vsDark >= vsLight;
    // Velo detrás del saludo: más fuerte si el fondo cae en tonos medios.
    const best = Math.max(vsDark, vsLight);
    this.scrim = best >= 9 ? 0.14 : best >= 6 ? 0.24 : 0.36;
    this.mood.light = light;
    this.onReading({ light });
  }

  private build() {
    const c = this.c!, { W, H } = this, wx = c.wx;
    this.mood = pickMood(c);
    this.bokeh = Array.from({ length: 9 }, () => ({ x: R(0, W), y: R(H * 0.05, H * 0.8), r: R(18, 58), ph: R(0, 6.3), sp: R(0.12, 0.3), a: R(0.07, 0.17) }));
    const parts: P[] = [];
    const base = (k: Kind): P => ({ k, x: R(0, W), y: R(-20, H), ph: R(0, 6.3), v: 0, sw: 12, s: 0, r: 0, rot: R(0, 6.3), vr: 0, fl: R(0, 6.3), vf: 0, c: "#fff", l: 0, a: 1, w: 1, h: 1, fire: false, ember: false });
    const add = (k: Kind, n: number, fn: (o: P) => void) => { for (let i = 0; i < n; i++) { const o = base(k); fn(o); parts.push(o); } };
    const dense = this.frameEvery > 1 ? 0.6 : 1;
    const N = (n: number) => Math.round(n * dense);

    if (wx === "rain") add("rain", N(150), (o) => { o.l = R(10, 22); o.v = R(520, 880); o.a = R(0.22, 0.5); o.w = R(0.7, 1.3); });
    const xmas = c.event === "navidad" || c.event === "nochebuena";
    const snowN = wx === "snow" ? 120 : c.season === "winter" && wx !== "rain" && xmas ? 46 : wx === "cold" && c.season === "winter" ? 14 : 0;
    if (snowN) add("snow", N(snowN), (o) => { o.r = R(1, 3.6); o.v = R(16, 52) * (o.r / 2.4); o.sw = R(8, 26); });
    if (c.season === "autumn" && wx !== "snow")
      add("leaf", N(wx === "rain" ? 14 : 28), (o) => { o.s = R(5, 9); o.vr = R(-1.4, 1.4); o.vf = R(1.4, 3.4); o.v = R(28, 64); o.sw = R(14, 40); o.c = pick(["#D9822B", "#B5472A", "#E0A12E", "#8A4B24", "#C96A2B", "#A63A22"]); });
    if (c.season === "spring" && wx !== "rain" && wx !== "snow")
      add("petal", N(34), (o) => { o.s = R(3, 5.5); o.vr = R(-2, 2); o.v = R(20, 48); o.sw = R(16, 36); o.c = pick(["#F6C6D0", "#F9DCE2", "#EEA9BC", "#FFFFFF"]); });
    if (c.season === "summer" && wx !== "rain")
      add("mote", N(22), (o) => { o.r = R(1.2, 2.6); o.v = -R(6, 14); o.sw = R(10, 30); o.fire = c.phase === "night" || c.phase === "dusk"; });
    if (c.event === "muertos")
      add("petal", N(32), (o) => { o.s = R(4, 7); o.vr = R(-1.6, 1.6); o.v = R(22, 50); o.sw = R(16, 36); o.c = pick(["#F28A1A", "#F5A623", "#E86F10", "#FFC93C"]); });
    if (c.event === "valentin")
      add("heart", N(16), (o) => { o.s = R(5, 11); o.v = -R(18, 40); o.sw = R(10, 24); o.c = pick(["#F3A6B7", "#E56B87", "#FFD3DC", "#C93A5E"]); });
    if (c.event === "anio" || c.event === "patrias") {
      const cols = c.event === "patrias" ? ["#1E7A46", "#FFFFFF", "#C8102E"] : ["#F4D35E", "#EE6C4D", "#9AD1D4", "#FFFFFF", "#E56B87"];
      add("conf", N(64), (o) => { o.w = R(4, 8); o.h = R(2, 4); o.vr = R(-3, 3); o.vf = R(2, 5); o.v = R(30, 80); o.sw = R(10, 30); o.c = pick(cols); });
    }
    if (this.mood.cozy && wx !== "snow")
      add("mote", N(14), (o) => { o.y = R(H * 0.3, H); o.r = R(1.2, 2.6); o.v = -R(10, 26); o.sw = R(8, 22); o.fire = true; o.ember = true; });
    this.parts = parts;
    this.splash = []; this.bursts = []; this.nextBurst = 1;

    this.garland = xmas;
    this.flags = c.event === "muertos" || c.event === "patrias";
    this.needles = this.garland ? Array.from({ length: 260 }, () => ({ u: R(0, 1), a: R(-2.6, -0.5), l: R(6, 12), c: pick(["#1F4B33", "#2E6A48", "#3C8056", "#17382A"]), o: R(-4, 4) })) : [];
    this.berries = this.garland ? Array.from({ length: 20 }, () => ({ u: R(0.03, 0.97), o: R(-2, 3) })) : [];
    const bl: [number, number, number, string][] = [[0.11, 26, 10.5, "#C0392B"], [0.37, 40, 13, "#E2BC6B"], [0.58, 56, 14.5, "#F2EBDD"], [0.73, 34, 12, "#2F6B4F"], [0.87, 62, 15.5, "#B02A37"]];
    this.baubles = this.garland ? bl.map(([fx, L, r, col], i) => ({ fx, L, r, c: col, th: R(-0.18, 0.18), om: 0, ph: R(0, 6.3), band: i % 2 === 0, ax: 0, ay: 0, bx: 0, by: 0 })) : [];
    this.lights = this.garland ? Array.from({ length: 15 }, (_, i) => ({ u: (i + 0.5) / 15, c: ["#FFD27A", "#FF7A7A", "#8CE6A5", "#FFB347", "#9EC9FF"][i % 5]!, p: R(0, 6.3), s: R(1.6, 3.2) })) : [];
    if (this.garland) this.updBaubles(0);
  }

  // ---------- dibujo ----------
  private draw(dt: number) {
    if (!this.c || !this.W) return;
    const { ctx, W, H } = this;
    ctx.clearRect(0, 0, W, H);
    this.drawMood();
    this.drawScrim();
    this.drawFront();
    this.drawParts(dt);
    this.fireworks(dt);
    if (this.garland) { this.updBaubles(dt); this.drawGarland(); this.drawBaubles(); }
    if (this.flags) this.drawFlags();
  }

  private drawMood() {
    const { ctx, W, H, mood: m, time } = this;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, m.b[0]); g.addColorStop(0.62, m.b[1]); g.addColorStop(1, m.b[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const pos = [[0.1, 0.82], [0.95, 0.55], [0.5, 1.04]] as const;
    const blobA = m.light ? 0.42 : 0.55;
    m.bl.forEach((c, i) => {
      const x = pos[i]![0] * W + Math.sin(time * 0.2 + i * 2.1) * 34, y = pos[i]![1] * H + Math.cos(time * 0.17 + i * 1.3) * 22;
      const r = W * (0.78 + 0.12 * Math.sin(time * 0.15 + i));
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, rgba(c, blobA)); rg.addColorStop(0.5, rgba(c, blobA * 0.35)); rg.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    });
    // Resplandor dorado en la esquina; parpadea como chimenea si el día es acogedor.
    const fl = m.cozy ? 1 + 0.07 * Math.sin(time * 3.1) + 0.04 * Math.sin(time * 7.7) : 1 + 0.03 * Math.sin(time * 0.9);
    const gx = W + 10 + Math.sin(time * 0.3) * 8, gy = -6, gr = W * 0.62;
    const gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    gg.addColorStop(0, rgba(m.g, Math.min(0.95, 0.9 * fl))); gg.addColorStop(0.28, rgba(m.g, 0.42 * fl)); gg.addColorStop(1, rgba(m.g, 0));
    ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
    for (const b of this.bokeh) {
      const y = b.y - ((time * b.sp * 20) % (H * 0.9)), yy = y < -b.r ? y + H * 0.9 + b.r : y;
      const al = b.a * (0.6 + 0.4 * Math.sin(time * 0.8 + b.ph));
      const bg = ctx.createRadialGradient(b.x, yy, 0, b.x, yy, b.r);
      bg.addColorStop(0, rgba(m.g, al)); bg.addColorStop(0.8, rgba(m.g, al * 0.7)); bg.addColorStop(1, rgba(m.g, 0));
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(b.x, yy, b.r, 0, 7); ctx.fill();
    }
  }

  private drawScrim() {
    if (!this.scrim) return;
    const { ctx, W, H } = this;
    const sc = ctx.createLinearGradient(0, H * 0.1, 0, H * 0.8);
    const s = this.mood.light ? "255,252,246" : "12,8,6", a = this.scrim;
    sc.addColorStop(0, `rgba(${s},0)`); sc.addColorStop(0.3, `rgba(${s},${a})`); sc.addColorStop(0.72, `rgba(${s},${a})`); sc.addColorStop(1, `rgba(${s},0)`);
    ctx.fillStyle = sc; ctx.fillRect(0, 0, W, H);
  }

  private frontY(x: number) { return this.H * 0.905 + 9 * Math.sin(x * 0.009 + 4.2) + 4.5 * Math.sin(x * 0.021 + 2.2); }

  // Ola del papel: une el encabezado con la página.
  private drawFront() {
    const { ctx, W, H } = this;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 6; x += 6) ctx.lineTo(x, this.frontY(x));
    ctx.lineTo(W, H); ctx.closePath();
    ctx.fillStyle = this.c!.paper; ctx.fill();
  }

  private drawParts(dt: number) {
    const { ctx, W, H, time } = this, light = this.mood.light;
    for (const o of this.parts) {
      const fade = Math.max(0, Math.min(1, (H - o.y) / 50));
      if (o.k === "rain") {
        o.y += o.v * dt; o.x -= o.v * 0.17 * dt;
        if (o.y > H * 0.885) { if (Math.random() < 0.35) this.splash.push({ x: o.x, y: this.frontY(o.x) + R(0, 5), t: 0 }); o.y = R(-40, -5); o.x = R(0, W + 80); }
        ctx.strokeStyle = light ? `rgba(55,75,105,${o.a})` : `rgba(220,234,255,${o.a})`;
        ctx.lineWidth = o.w; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + o.l * 0.17, o.y - o.l); ctx.stroke();
        continue;
      }
      o.y += o.v * dt;
      o.x += Math.sin(time * 0.8 + o.ph) * o.sw * dt + (o.k === "leaf" || o.k === "petal" || o.k === "conf" ? 9 * dt : 0);
      if (o.v > 0 && o.y > H + 12) { o.y = -14; o.x = R(0, W); } else if (o.v < 0 && o.y < -14) { o.y = H + 10; o.x = R(0, W); }
      if (o.x > W + 20) o.x = -10; if (o.x < -20) o.x = W + 10;
      if (o.k === "snow") {
        if (o.r > 2.5) {
          const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * 1.8);
          g.addColorStop(0, `rgba(255,255,255,${0.85 * fade})`); g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = g; ctx.fillRect(o.x - o.r * 2, o.y - o.r * 2, o.r * 4, o.r * 4);
        } else { ctx.fillStyle = `rgba(255,255,255,${0.9 * fade})`; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.fill(); }
      } else if (o.k === "leaf") {
        o.rot += o.vr * dt; o.fl += o.vf * dt; const c = Math.cos(o.fl);
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.scale(Math.max(0.12, Math.abs(c)), 1); ctx.globalAlpha = fade;
        ctx.fillStyle = o.c; this.leaf(o.s); ctx.fillStyle = `rgba(0,0,0,${(1 - Math.abs(c)) * 0.35})`; this.leaf(o.s * 0.98);
        ctx.restore(); ctx.globalAlpha = 1;
      } else if (o.k === "petal") {
        o.rot += o.vr * dt; ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.globalAlpha = 0.9 * fade;
        ctx.fillStyle = o.c; ctx.beginPath(); ctx.ellipse(0, 0, o.s, o.s * 0.55, 0, 0, 7); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
      } else if (o.k === "mote") {
        const tw = 0.5 + 0.5 * Math.sin(time * 2 + o.ph);
        if (o.fire) {
          const ec = o.ember ? "255,176,80" : "230,255,150", g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * 5);
          g.addColorStop(0, `rgba(${ec},${0.9 * tw})`); g.addColorStop(1, `rgba(${ec},0)`);
          ctx.fillStyle = g; ctx.fillRect(o.x - o.r * 5, o.y - o.r * 5, o.r * 10, o.r * 10);
        } else { ctx.fillStyle = `rgba(255,236,170,${0.55 * tw})`; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 7); ctx.fill(); }
      } else if (o.k === "heart") {
        ctx.save(); ctx.translate(o.x, o.y); ctx.globalAlpha = 0.75; ctx.fillStyle = o.c; this.heart(o.s); ctx.restore(); ctx.globalAlpha = 1;
      } else if (o.k === "conf") {
        o.rot += o.vr * dt; o.fl += o.vf * dt;
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.scale(1, Math.cos(o.fl)); ctx.fillStyle = o.c; ctx.fillRect(-o.w / 2, -o.h / 2, o.w, o.h); ctx.restore();
      }
    }
    this.splash = this.splash.filter((s) => {
      s.t += dt; if (s.t > 0.5) return false;
      const a = (1 - s.t * 2) * 0.5;
      ctx.strokeStyle = light ? `rgba(60,80,110,${a})` : `rgba(220,235,255,${a})`; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 2 + s.t * 16, 0.8 + s.t * 4, 0, 0, 7); ctx.stroke();
      return true;
    });
  }

  private leaf(s: number) {
    const { ctx } = this;
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.bezierCurveTo(s * 0.95, -s * 0.5, s * 0.7, s * 0.6, 0, s); ctx.bezierCurveTo(-s * 0.7, s * 0.6, -s * 0.95, -s * 0.5, 0, -s); ctx.fill();
    ctx.strokeStyle = "rgba(60,25,10,.45)"; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(0, -s * 0.9); ctx.lineTo(0, s); ctx.stroke();
  }
  private heart(s: number) {
    const { ctx } = this;
    ctx.beginPath(); ctx.moveTo(0, s * 0.35); ctx.bezierCurveTo(-s, -s * 0.35, -s * 0.55, -s, 0, -s * 0.45); ctx.bezierCurveTo(s * 0.55, -s, s, -s * 0.35, 0, s * 0.35); ctx.fill();
  }

  private fireworks(dt: number) {
    if (this.c!.event !== "anio" || this.c!.phase === "day") return;
    const { ctx, W, H } = this;
    this.nextBurst -= dt;
    if (this.nextBurst <= 0) {
      this.nextBurst = R(1.3, 2.4);
      this.bursts.push({ x: R(W * 0.15, W * 0.85), y: R(H * 0.08, H * 0.34), age: 0, c: pick(["#FFD27A", "#FF7A9A", "#8CE6FF", "#B6FF9A", "#FFFFFF"]), pts: Array.from({ length: 44 }, (_, i) => ({ a: (i * Math.PI * 2) / 44 + R(-0.05, 0.05), v: R(60, 120) })) });
    }
    this.bursts = this.bursts.filter((b) => {
      b.age += dt; if (b.age > 1.7) return false;
      const al = 1 - b.age / 1.7;
      for (const p of b.pts) {
        const px = b.x + Math.cos(p.a) * p.v * b.age, py = b.y + Math.sin(p.a) * p.v * b.age + 60 * b.age * b.age;
        ctx.strokeStyle = rgba(b.c, al); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - Math.cos(p.a) * 5, py - Math.sin(p.a) * 5); ctx.stroke();
      }
      return true;
    });
  }

  // ---------- guirnalda ----------
  private wire(u: number) {
    const j = this.W * 0.5, segs = [[-10, 0, j, 5, 40], [j, 5, this.W + 10, 0, 34]] as const;
    const i = u < 0.5 ? 0 : 1, t = i ? (u - 0.5) * 2 : u * 2, s = segs[i];
    return { x: s[0] + (s[2] - s[0]) * t, y: s[1] + (s[3] - s[1]) * t + s[4] * 4 * t * (1 - t) };
  }
  private wireAtX(x: number) {
    const j = this.W * 0.5, u = x < j ? ((x + 10) / (j + 10)) * 0.5 : 0.5 + ((x - j) / (this.W + 10 - j)) * 0.5;
    return this.wire(Math.max(0, Math.min(1, u)));
  }
  private trace() {
    const { ctx } = this; ctx.beginPath();
    for (let i = 0; i <= 90; i++) { const p = this.wire(i / 90); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
  }

  private drawGarland() {
    const { ctx, time } = this;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    this.trace(); ctx.strokeStyle = "#14301F"; ctx.lineWidth = 15; ctx.stroke();
    this.trace(); ctx.strokeStyle = "#235A3C"; ctx.lineWidth = 11; ctx.stroke();
    this.trace(); ctx.strokeStyle = "rgba(120,190,140,.35)"; ctx.lineWidth = 4; ctx.stroke();
    for (const n of this.needles) {
      const p = this.wire(n.u), x = p.x + n.o, y = p.y + n.o * 0.6;
      ctx.strokeStyle = n.c; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(n.a) * n.l, y - Math.sin(n.a) * n.l); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(n.a + Math.PI) * n.l * 0.9, y + Math.sin(n.a) * n.l * 0.9); ctx.stroke();
    }
    for (const b of this.berries) {
      const p = this.wire(b.u);
      ctx.fillStyle = "#B3242F"; ctx.beginPath(); ctx.arc(p.x + b.o, p.y + b.o, 2.6, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.arc(p.x + b.o - 0.8, p.y + b.o - 0.8, 0.8, 0, 7); ctx.fill();
    }
    // moño
    const q = this.wire(0.5);
    ctx.save(); ctx.translate(q.x, q.y + 2);
    ctx.fillStyle = "#B3242F"; ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 0.8;
    for (const d of [-1, 1]) {
      ctx.save(); ctx.scale(d, 1); ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.bezierCurveTo(10, -16, 28, -12, 24, 2); ctx.bezierCurveTo(26, 14, 10, 10, 0, 0); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = "#D44654";
    ctx.beginPath(); ctx.moveTo(-4, 4); ctx.lineTo(-12, 26); ctx.lineTo(-5, 22); ctx.lineTo(0, 28); ctx.lineTo(2, 5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(12, 24); ctx.lineTo(5, 20); ctx.lineTo(0, 28); ctx.lineTo(-2, 5); ctx.fill();
    const kg = ctx.createRadialGradient(-1, -2, 1, 0, 0, 6); kg.addColorStop(0, "#F7E3A0"); kg.addColorStop(1, "#B8913A");
    ctx.fillStyle = kg; ctx.beginPath(); ctx.arc(0, 0, 5.4, 0, 7); ctx.fill(); ctx.restore();
    for (const l of this.lights) {
      const p = this.wire(l.u), y = p.y + 8, tw = 0.55 + 0.45 * Math.sin(time * l.s + l.p);
      ctx.strokeStyle = "rgba(20,40,28,.9)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y + 2); ctx.lineTo(p.x, y - 2); ctx.stroke();
      const g = ctx.createRadialGradient(p.x, y, 0, p.x, y, 20);
      g.addColorStop(0, rgba(l.c, 0.75 * tw)); g.addColorStop(0.35, rgba(l.c, 0.26 * tw)); g.addColorStop(1, rgba(l.c, 0));
      ctx.fillStyle = g; ctx.fillRect(p.x - 22, y - 22, 44, 44);
      ctx.fillStyle = mix(l.c, "#FFFFFF", 0.35 + 0.3 * tw); ctx.beginPath(); ctx.ellipse(p.x, y + 1, 2.6, 3.6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#2B2A28"; ctx.fillRect(p.x - 1.6, y - 4.2, 3.2, 2.4);
    }
  }

  private updBaubles(dt: number) {
    for (const b of this.baubles) {
      const a = this.wireAtX(b.fx * this.W); b.ax = a.x; b.ay = a.y + 3;
      const acc = -(420 / b.L) * Math.sin(b.th) - 0.38 * b.om + Math.sin(this.time * 0.55 + b.ph) * (0.9 / (b.L / 38));
      b.om += acc * dt; b.th += b.om * dt;
      b.bx = b.ax + b.L * Math.sin(b.th); b.by = b.ay + b.L * Math.cos(b.th) + b.r + 4;
    }
  }

  private drawBaubles() {
    const { ctx } = this;
    for (const b of this.baubles) {
      const r = b.r, x = b.bx, y = b.by;
      ctx.strokeStyle = "rgba(232,205,130,.9)"; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(b.ax, b.ay); ctx.lineTo(x, y - r - 4); ctx.stroke();
      ctx.fillStyle = "#D9B65E"; ctx.fillRect(x - 3.2, y - r - 5, 6.4, 5);
      ctx.strokeStyle = "#D9B65E"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y - r - 6.5, 2.2, 0, 7); ctx.stroke();
      const g = ctx.createRadialGradient(x - r * 0.36, y - r * 0.4, r * 0.06, x, y, r * 1.02);
      g.addColorStop(0, mix(b.c, "#FFFFFF", 0.6)); g.addColorStop(0.48, b.c); g.addColorStop(1, mix(b.c, "#000000", 0.5));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      if (b.band) {
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
        ctx.strokeStyle = "rgba(240,214,140,.9)"; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.ellipse(x, y + r * 0.12, r * 1.05, r * 0.34, 0, 0, Math.PI); ctx.stroke(); ctx.restore();
      }
      ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r - 1.2, Math.PI * 0.12, Math.PI * 0.62); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.ellipse(x - r * 0.4, y - r * 0.44, r * 0.24, r * 0.13, -0.7, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(x + r * 0.38, y + r * 0.4, r * 0.08, 0, 7); ctx.fill();
    }
  }

  // Papel picado (Muertos, Patrias) y cempasúchil.
  private drawFlags() {
    const { ctx, W, time } = this, ev = this.c!.event;
    const cols = ev === "patrias" ? ["#1E7A46", "#F6F1E4", "#C8102E"] : ["#E5367F", "#F28C28", "#8E44AD", "#F7C948", "#2EB8A6", "#3B82C4"];
    ctx.strokeStyle = "rgba(40,30,30,.55)"; ctx.lineWidth = 1; this.trace(); ctx.stroke();
    const n = 9;
    for (let i = 0; i < n; i++) {
      const u = 0.045 + i * (0.91 / (n - 1)), p = this.wire(u), w = (W / n) * 0.9, h = 46, sw = Math.sin(time * 1.25 + i * 1.3) * 0.07;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(sw);
      ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.lineTo(w / 2, h - 6);
      for (let k = 0; k < 7; k++) { ctx.lineTo(w / 2 - ((k + 0.5) * w) / 7, k % 2 ? h - 6 : h); ctx.lineTo(w / 2 - ((k + 1) * w) / 7, h - 6); }
      ctx.closePath();
      const cy = h * 0.46;
      ctx.moveTo(0, cy - 10); ctx.lineTo(8, cy); ctx.lineTo(0, cy + 10); ctx.lineTo(-8, cy); ctx.closePath();
      for (const [cx, cyy] of [[-w * 0.28, h * 0.2], [w * 0.28, h * 0.2], [-w * 0.22, h * 0.74], [w * 0.22, h * 0.74], [0, h * 0.2]] as const) { ctx.moveTo(cx + 3, cyy); ctx.arc(cx, cyy, 3, 0, 7); }
      ctx.fillStyle = cols[i % cols.length]!; ctx.globalAlpha = 0.94; ctx.fill("evenodd"); ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(0,0,0,.12)"; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.restore();
    }
    if (ev === "muertos") {
      for (let j = 0; j < 22; j++) {
        const q = this.wire(0.02 + j * 0.0445), fx = q.x, fy = q.y + 64 + Math.sin(j * 1.7) * 2;
        for (let m = 0; m < 9; m++) {
          const a = (m * Math.PI * 2) / 9 + j;
          ctx.fillStyle = m % 2 ? "#F5A623" : "#F28A1A"; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 4.6, fy + Math.sin(a) * 4.6, 3.4, 0, 7); ctx.fill();
        }
        ctx.fillStyle = "#C9540C"; ctx.beginPath(); ctx.arc(fx, fy, 2.8, 0, 7); ctx.fill();
      }
    }
  }

  // Tocar una esfera la hace columpiarse.
  private onTap = (e: PointerEvent) => {
    if (!this.baubles.length) return;
    const r = this.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (const b of this.baubles) {
      const dx = x - b.bx, dy = y - b.by;
      if (dx * dx + dy * dy < (b.r + 14) * (b.r + 14)) b.om += (dx >= 0 ? -1 : 1) * 5.5 + (dx === 0 ? 3 : 0);
    }
    if (this.reduced) { this.updBaubles(0.016); this.draw(0); }
  };
}
