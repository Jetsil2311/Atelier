// Sugerencia de looks sin IA: puntúa combinaciones del clóset por clima, ánimo, ocasión, paleta y color.
// Sirve como respaldo cuando no hay clave de IA o la IA falla, y como lista de candidatos para la IA.
import type { Category, Item, PaletteColor, Season, WxBrief } from "@/lib/types";
import { seasonOf } from "@/lib/context";
import { cap, colorDistance, isNeutral, pairHarmony, temperature } from "./color";

export interface SuggestInput {
  items: Item[];
  weather: WxBrief;
  season: Season;
  mood: string | null;
  occasion: string | null;
  palette: PaletteColor[] | null;
  /** Firmas de looks que no se deben repetir (ver `signature`). */
  exclude: string[];
  /** Prenda que debe ir en el look. */
  mustInclude: string | null;
  seed: number;
}

export interface Suggestion {
  pieces: Partial<Record<Category, string>>; // lugar → id de prenda
  title: string;
  why: string;
  paletteName: string;
  mood: string | null;
  score: number;
}

/** Identifica un look por sus prendas principales, para no sugerir dos veces lo mismo. */
export const signature = (ids: (string | undefined)[]) => ids.filter(Boolean).sort().join("+");

const FORMAL_OCCASION: Record<string, number> = { Iglesia: 4, Cena: 4, Trabajo: 3.5, Paseo: 2.2, Casa: 1.6, Diario: 2.6 };
const MOOD_FORMALITY: Record<string, number> = { Elegante: 4, Serena: 3, Alegre: 2.6, "Cómoda": 1.8 };

function rng(seed: number) {
  let t = seed >>> 0;
  return () => { t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}

/** Cuánto abrigo pide el día, de 1 a 5. */
export function warmthTarget(w: WxBrief): number {
  const t = (w.now + w.hi) / 2 - (w.wx === "rain" ? 2 : 0);
  if (t <= 8) return 4.8;
  if (t <= 13) return 4.1;
  if (t <= 17) return 3.4;
  if (t <= 21) return 2.8;
  if (t <= 25) return 2.2;
  return 1.6;
}
export const needsOuter = (w: WxBrief) => w.now <= 17 || w.lo <= 9 || w.wx === "rain" || w.wx === "snow" || w.wx === "cold";

function moodScore(mood: string | null, pieces: Item[]): number {
  if (!mood) return 0;
  const colors = pieces.map((p) => p.colorHex);
  const chromatic = colors.filter((c) => !isNeutral(c)).length;
  switch (mood) {
    case "Alegre": return chromatic >= 1 ? 0.6 + 0.2 * Math.min(chromatic, 2) : -0.4;
    case "Serena": return chromatic <= 1 ? 0.6 : -0.3 * (chromatic - 1);
    case "Cómoda": return pieces.filter((p) => ["knit", "nylon", "cotton", "denim"].includes(p.fabric)).length * 0.25;
    case "Elegante": return pieces.filter((p) => ["wool", "leather", "silk", "satin"].includes(p.fabric)).length * 0.25;
    default: return 0;
  }
}

function lookScore(core: Item[], extras: Item[], inp: SuggestInput, r: () => number): number {
  const all = [...core, ...extras];
  const target = warmthTarget(inp.weather);
  const clothes = all.filter((p) => p.category !== "shoes" && p.category !== "bag" && p.category !== "accessory");
  const outer = all.find((p) => p.category === "outer");
  const warmth = clothes.filter((p) => p !== outer).reduce((s, p) => s + p.warmth, 0) / Math.max(1, clothes.length - (outer ? 1 : 0)) + (outer ? (outer.warmth - 2) * 0.35 : 0);
  let score = -Math.abs(warmth - target) * 1.1;

  const formTarget = inp.occasion && FORMAL_OCCASION[inp.occasion] !== undefined
    ? FORMAL_OCCASION[inp.occasion]! * 0.7 + (MOOD_FORMALITY[inp.mood ?? ""] ?? 3) * 0.3
    : MOOD_FORMALITY[inp.mood ?? ""] ?? 3;
  const forms = all.map((p) => p.formality);
  const avgForm = forms.reduce((a, b) => a + b, 0) / forms.length;
  score -= Math.abs(avgForm - formTarget) * 0.8;
  score -= Math.max(0, Math.max(...forms) - Math.min(...forms) - 1) * 0.7;

  score -= all.filter((p) => p.seasons.length > 0 && !p.seasons.includes(inp.season)).length * 0.6;

  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) score += (pairHarmony(all[i]!.colorHex, all[j]!.colorHex) - 0.8) * 1.2;
  const chromatic = all.filter((p) => !isNeutral(p.colorHex)).length;
  if (chromatic > 2) score -= (chromatic - 2) * 0.6;

  score += moodScore(inp.mood, all);

  if (inp.palette?.length) {
    const near = all.map((p) => Math.min(...inp.palette!.map((c) => colorDistance(p.colorHex, c.hex))));
    score += near.reduce((s, d) => s + (0.35 - d), 0) * 2;
  }

  if (inp.weather.wx === "rain" || inp.weather.wx === "snow") {
    score -= all.filter((p) => (p.category === "shoes" && ["suede", "satin", "silk"].includes(p.fabric)) || ["silk", "satin"].includes(p.fabric)).length * 0.8;
  }

  // Un poco de preferencia por lo que no se ha usado en días, y algo de azar para variar.
  const today = Date.now();
  for (const p of core) {
    const days = p.lastWorn ? (today - new Date(p.lastWorn).getTime()) / 864e5 : 30;
    if (days < 2) score -= 0.5; else if (days > 10) score += 0.15;
  }
  return score + r() * 0.9;
}

function bestExtra(cat: Category, core: Item[], inp: SuggestInput, pool: Item[]): Item | undefined {
  let best: Item | undefined, bestS = -Infinity;
  for (const it of pool) {
    if (it.category !== cat) continue;
    let s = core.reduce((a, c) => a + pairHarmony(it.colorHex, c.colorHex), 0) / core.length;
    const forms = core.map((c) => c.formality);
    s -= Math.abs(it.formality - forms.reduce((a, b) => a + b, 0) / forms.length) * 0.3;
    if (it.seasons.length && !it.seasons.includes(inp.season)) s -= 0.5;
    if (cat === "outer") s -= Math.abs(it.warmth - (warmthTarget(inp.weather) + 0.5)) * 0.25;
    if (inp.palette?.length) s += 0.35 - Math.min(...inp.palette.map((c) => colorDistance(it.colorHex, c.hex)));
    if (it.id === inp.mustInclude) s += 10;
    if (s > bestS) { bestS = s; best = it; }
  }
  return best;
}

const MOOD_TAIL: Record<string, string> = { Serena: "en calma", Elegante: "con estructura", Alegre: "con luz", "Cómoda": "sin esfuerzo" };

function words(pieces: Item[]) {
  // Los dos colores que más se ven: abrigo o parte de arriba, y parte de abajo o vestido.
  const by = (c: Category) => pieces.find((p) => p.category === c);
  const main = by("dress") ?? by("outer") ?? by("top");
  const second = by("dress") ? by("outer") ?? by("shoes") ?? by("bag") : by("outer") ? by("top") ?? by("bottom") : by("bottom");
  return { main, second: second && second.colorName.toLowerCase() !== main?.colorName.toLowerCase() ? second : by("bottom") ?? by("shoes") };
}

export function describe(pieces: Item[], mood: string | null, weather: WxBrief): { title: string; why: string; paletteName: string } {
  const { main, second } = words(pieces);
  const a = main?.colorName.toLowerCase() ?? "", b = second?.colorName.toLowerCase() ?? "";
  const pair = b && b !== a ? `${cap(a)} y ${b}` : cap(a);
  const title = mood && MOOD_TAIL[mood] ? `${pair}, ${MOOD_TAIL[mood]}` : pair;

  const outer = pieces.find((p) => p.category === "outer");
  const parts: string[] = [];
  if (outer && needsOuter(weather)) parts.push(`así que empecé por ${article(outer.name)} ${outer.name.toLowerCase()}, fácil de quitar si el día cambia`);
  else if (warmthTarget(weather) <= 2.2) parts.push("así que elegí piezas ligeras que dejan respirar");
  else parts.push("así que armé algo cómodo de llevar todo el día");

  if (main && second) {
    const ta = temperature(main.colorHex), tb = temperature(second.colorHex);
    if (isNeutral(main.colorHex) && isNeutral(second.colorHex)) parts.push(`El ${a} y el ${b} son neutros que se entienden solos, sin competir`);
    else if (isNeutral(main.colorHex) || isNeutral(second.colorHex)) {
      const [n, c] = isNeutral(main.colorHex) ? [a, b] : [b, a];
      parts.push(`El ${n} deja que el ${c} sea el protagonista`);
    } else if (ta === tb && ta !== "neutro") parts.push(`El ${a} y el ${b} comparten un fondo ${ta}, por eso se ven en paz`);
    else parts.push(`El ${a} y el ${b} hacen un contraste suave que da vida sin gritar`);
  }
  if (mood === "Elegante") parts.push("Todo en un mismo nivel de arreglo, para que nada se sienta fuera de lugar");
  if (mood === "Cómoda") parts.push("Telas que se mueven contigo");
  const why = parts.join(". ") + ".";
  const paletteName = b && b !== a ? `${cap(a)} con ${b}` : cap(a);
  return { title, why, paletteName };
}

function article(name: string) {
  const w = name.trim().split(/\s+/)[0]!.toLowerCase();
  return /a$|ón$|ión$|dad$/.test(w) && !["suéter", "abrigo", "saco", "chaleco"].includes(w) ? "la" : "el";
}

/** Las mejores combinaciones del clóset, de mejor a peor. */
export function rankLooks(inp: SuggestInput, limit = 12): Suggestion[] {
  const r = rng(inp.seed);
  const pool = inp.items;
  const by = (c: Category) => pool.filter((i) => i.category === c);
  const tops = by("top"), bottoms = by("bottom"), shoes = by("shoes"), dresses = by("dress");
  const exclude = new Set(inp.exclude);
  const out: Suggestion[] = [];
  const cores: Item[][] = [];
  for (const t of tops) for (const b of bottoms) for (const s of shoes) cores.push([t, b, s]);
  for (const d of dresses) for (const s of shoes) cores.push([d, s]);
  // Para clósets grandes, se recorta al azar sin perder la prenda obligatoria.
  let list = inp.mustInclude ? cores.filter((c) => c.some((p) => p.id === inp.mustInclude)) : cores;
  const must = inp.mustInclude ? pool.find((p) => p.id === inp.mustInclude) : undefined;
  if (must && list.length === 0 && ["outer", "bag", "accessory"].includes(must.category)) list = cores;
  if (list.length > 1500) list = list.map((c) => [r(), c] as const).sort((x, y) => x[0] - y[0]).slice(0, 1500).map(([, c]) => c);

  for (const core of list) {
    if (exclude.has(signature(core.map((p) => p.id)))) continue;
    const extras: Item[] = [];
    if (needsOuter(inp.weather) || (must?.category === "outer")) { const o = bestExtra("outer", core, inp, pool); if (o) extras.push(o); }
    const bag = bestExtra("bag", core, inp, pool); if (bag) extras.push(bag);
    if (must?.category === "accessory") extras.push(must);
    const score = lookScore(core, extras, inp, r);
    const pieces: Partial<Record<Category, string>> = {};
    for (const p of [...core, ...extras]) pieces[p.category] = p.id;
    out.push({ pieces, score, mood: inp.mood, title: "", why: "", paletteName: "" });
  }
  out.sort((a, b) => b.score - a.score);
  const byId = new Map(pool.map((i) => [i.id, i]));
  return out.slice(0, limit).map((s) => {
    const items = Object.values(s.pieces).map((id) => byId.get(id!)!).filter(Boolean);
    return { ...s, ...describe(items, inp.mood, inp.weather) };
  });
}

/** Un look sugerido, o null si el clóset aún no alcanza (falta arriba, abajo o zapatos). */
export function suggestLocal(inp: SuggestInput): Suggestion | null {
  const top = rankLooks(inp, 4);
  if (!top.length) return null;
  // Entre los mejores, uno al azar para que "otra idea" no repita siempre el primero.
  return top[Math.floor(rng(inp.seed ^ 0x9e3779b9)() * Math.min(top.length, 3))]!;
}

export const seasonNow = (d = new Date()): Season => seasonOf(d.getMonth());
