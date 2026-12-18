import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { CATEGORIES, CATEGORY_SHORT, FABRIC_LABEL, SEASON_LABEL, type Category, type Item, type PaletteColor, type Season, type WxBrief } from "@/lib/types";
import type { Suggestion } from "@/lib/closet/suggest";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "Título corto del look, de 3 a 7 palabras, como 'Camel y rosa palo, sin prisa'" },
    why: { type: "string", description: "El porqué, en minúsculas al inicio, continuando una frase sobre el clima" },
    palette_name: { type: "string", description: "Nombre poético y breve de la paleta, como 'Luz de vela'" },
    pieces: {
      type: "array",
      items: {
        type: "object",
        properties: { slot: { type: "string", enum: CATEGORIES }, id: { type: "string" } },
        required: ["slot", "id"],
      },
    },
  },
  required: ["title", "why", "palette_name", "pieces"],
};

const Answer = z.object({
  title: z.string().min(2).max(90),
  why: z.string().min(10).max(500),
  palette_name: z.string().min(2).max(50),
  pieces: z.array(z.object({ slot: z.enum(CATEGORIES as [Category, ...Category[]]), id: z.string() })).min(2).max(7),
});

const WX_LABEL: Record<WxBrief["wx"], string> = { clear: "despejado", cold: "frío y despejado", cloud: "nublado", rain: "con lluvia", snow: "con nieve" };

export interface OutfitAsk {
  items: Item[];
  weather: WxBrief;
  season: Season;
  mood: string | null;
  occasion: string | null;
  palette: PaletteColor[] | null;
  mustInclude: string | null;
  /** Looks ya vistos, como listas de ids de prenda. */
  avoid: string[][];
}

let ai: GoogleGenAI | null = null;

/** Pide a Gemini un look con las prendas del clóset. Devuelve null si la respuesta no sirve (se usa el respaldo local). */
export async function suggestWithAI(ask: OutfitAsk): Promise<Omit<Suggestion, "score"> | null> {
  // Ids cortos para el modelo: menos texto y nada de inventar ids largos.
  const short = new Map<string, Item>(), back = new Map<string, string>();
  ask.items.forEach((it, n) => { short.set(`p${n + 1}`, it); back.set(it.id, `p${n + 1}`); });
  const today = Date.now();
  const lines = ask.items.map((it) => {
    const days = it.lastWorn ? Math.round((today - new Date(it.lastWorn).getTime()) / 864e5) : null;
    return [
      back.get(it.id), CATEGORY_SHORT[it.category], it.name, it.colorName, FABRIC_LABEL[it.fabric],
      `abrigo ${it.warmth}/5`, `formalidad ${it.formality}/5`,
      it.seasons.length === 4 || it.seasons.length === 0 ? "todo el año" : it.seasons.map((s) => SEASON_LABEL[s]).join("/"),
      days === null ? "sin usar" : days === 0 ? "usada hoy" : `usada hace ${days} días`,
    ].join(" | ");
  });
  const avoid = ask.avoid.slice(0, 20).map((ids) => ids.map((id) => back.get(id)).filter(Boolean).join(", ")).filter(Boolean);
  const must = ask.mustInclude ? back.get(ask.mustInclude) : undefined;

  const prompt = `Eres la estilista personal de Andrea, en Tequixquiac (centro de México). Arma UN look solo con prendas de su clóset.

Clima: ${WX_LABEL[ask.weather.wx]}, ahora ${ask.weather.now}°, máxima ${ask.weather.hi}°, mínima ${ask.weather.lo}°, lluvia ${ask.weather.rainProb}%.
Temporada: ${SEASON_LABEL[ask.season]}.
Ánimo: ${ask.mood ?? "sin preferencia"}.${ask.occasion ? `\nOcasión: ${ask.occasion}.` : ""}${ask.palette?.length ? `\nPaleta que quiere usar: ${ask.palette.map((c) => `${c.name} ${c.hex} en ${FABRIC_LABEL[c.fabric]}`).join(", ")}. Elige prendas cercanas a esos tonos.` : ""}${must ? `\nEl look debe incluir ${must}.` : ""}

Reglas:
- Un look es parte de arriba (top) + parte de abajo (bottom) + zapatos (shoes), o vestido (dress) + zapatos. Nunca vestido con top o bottom.
- Agrega abrigo (outer) si hace fresco, llueve o la mañana es fría. Agrega bolso (bag) si hay uno que combine. Accesorio (accessory) solo si suma.
- Una pieza por lugar. Usa el lugar que corresponde a la categoría de cada prenda.
- Colores en armonía (neutros con todo, análogos, o un contraste suave), mismo nivel de formalidad, abrigo adecuado para el clima.
- Prefiere prendas que no se usaron en los últimos días.${avoid.length ? `\n- No repitas estas combinaciones: ${avoid.join(" ; ")}.` : ""}

"why": una o dos oraciones cálidas y naturales, de tú, en español de México. Empieza en minúsculas porque continúa una frase sobre el clima que la app ya muestra (por ejemplo "va a llover," o "amanece fresco y la tarde se calienta,"). Ejemplo: "así que armé capas fáciles de quitar. La mezclilla y el oliva comparten un fondo frío, y el crema suaviza el contraste." Sin números ni temperaturas. Sin mencionar ids.

Prendas (id | tipo | nombre | color | tela | abrigo | formalidad | temporadas | último uso):
${lines.join("\n")}

Responde solo con el JSON.`;

  ai ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const res = await ai.interactions.create({
    model: MODEL,
    store: false,
    input: [{ type: "text", text: prompt }],
    generation_config: { max_output_tokens: 1024, thinking_level: "low" },
    response_format: { type: "text", mime_type: "application/json", schema: SCHEMA },
  });
  let raw: unknown;
  try { raw = JSON.parse(res.output_text ?? ""); } catch { return null; }
  const p = Answer.safeParse(raw);
  if (!p.success) return null;

  // Se revisa que el look sea válido con las prendas reales; si no, se descarta.
  const pieces: Partial<Record<Category, string>> = {};
  for (const { slot, id } of p.data.pieces) {
    const it = short.get(id.trim());
    if (!it || it.category !== slot || pieces[slot]) return null;
    pieces[slot] = it.id;
  }
  const hasCore = (pieces.top && pieces.bottom && !pieces.dress) || (pieces.dress && !pieces.top && !pieces.bottom);
  if (!hasCore || !pieces.shoes) return null;
  if (ask.mustInclude && !Object.values(pieces).includes(ask.mustInclude)) return null;

  return {
    pieces,
    title: p.data.title.trim(),
    why: p.data.why.trim().replace(/^[A-ZÁÉÍÓÚÑ](?=[a-záéíóúñ])/, (c) => c.toLowerCase()),
    paletteName: p.data.palette_name.trim(),
    mood: ask.mood,
  };
}
