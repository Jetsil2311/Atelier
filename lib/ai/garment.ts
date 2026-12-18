import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { CATEGORIES, FABRICS, SEASONS, type GarmentDraft } from "@/lib/types";

// Modelo por defecto: Flash-Lite (rápido, con nivel gratuito). Se puede cambiar con GEMINI_MODEL.
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// Esquema que se le pide a Gemini (JSON Schema simple, sin extras que la API no acepte).
const SCHEMA = {
  type: "object",
  properties: {
    is_garment: { type: "boolean", description: "false si la foto no muestra una prenda, zapato, bolso o accesorio" },
    category: { type: "string", enum: CATEGORIES },
    name: { type: "string", description: "Nombre corto en español de México, como 'Suéter de punto crema' o 'Pantalón ancho de mezclilla'" },
    color_name: { type: "string", description: "Color principal en español, en minúsculas: 'crema', 'oliva', 'azul marino'" },
    color_hex: { type: "string", description: "Color principal como #RRGGBB, tomado de la tela, no de la luz ni del fondo" },
    fabric: { type: "string", enum: FABRICS },
    seasons: { type: "array", items: { type: "string", enum: SEASONS } },
    warmth: { type: "integer", description: "1 muy fresca a 5 muy abrigadora" },
    formality: { type: "integer", description: "1 muy casual a 5 de gala" },
  },
  required: ["is_garment", "category", "name", "color_name", "color_hex", "fabric", "seasons", "warmth", "formality"],
};

// Lo que devuelve el modelo se valida igual: nunca se confía en la forma de la respuesta.
const Reading = z.object({
  is_garment: z.boolean(),
  category: z.enum(CATEGORIES as [string, ...string[]]),
  name: z.string().min(1),
  color_name: z.string().min(1),
  color_hex: z.string(),
  fabric: z.enum(FABRICS as [string, ...string[]]),
  seasons: z.array(z.enum(SEASONS as [string, ...string[]])),
  warmth: z.number(),
  formality: z.number(),
});

const PROMPT = `Eres la asistente de un guardarropa personal en México. Mira la foto y describe la prenda principal para guardarla en el clóset.

Categorías: outer (chamarras, abrigos, sacos, chalecos), top (blusas, playeras, suéteres, camisas), dress (vestidos y enterizos), bottom (pantalones, faldas, shorts), shoes, bag, accessory (bufandas, cinturones, joyería, sombreros).
Telas: denim = mezclilla, knit = tejido de punto, nylon = sintéticos lisos, wool = lana o paño, leather = piel, cotton = algodón, linen = lino, silk = seda, suede = gamuza, satin = satín, corduroy = pana. Si no estás segura, elige la más parecida.
Temporadas (spring, summer, autumn, winter): en las que se usaría en el centro de México, donde las mañanas son frías y las tardes templadas.
El nombre debe sonar natural, como lo diría ella: tipo de prenda + rasgo + color. Sin marcas.
Responde solo con el JSON.`;

export type GarmentResult =
  | { ok: true; draft: GarmentDraft }
  | { ok: false; reason: "not_garment" | "failed" };

let ai: GoogleGenAI | null = null;

export async function readGarment(base64: string, mediaType: "image/jpeg" | "image/png" | "image/webp"): Promise<GarmentResult> {
  ai ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const res = await ai.interactions.create({
    model: MODEL,
    store: false, // que Google no guarde la conversación en su servidor
    input: [
      { type: "image", data: base64, mime_type: mediaType },
      { type: "text", text: PROMPT },
    ],
    generation_config: { max_output_tokens: 1024, thinking_level: "low" },
    response_format: { type: "text", mime_type: "application/json", schema: SCHEMA },
  });
  let raw: unknown;
  try { raw = JSON.parse(res.output_text ?? ""); } catch { return { ok: false, reason: "failed" }; }
  const p = Reading.safeParse(raw);
  if (!p.success) return { ok: false, reason: "failed" };
  const r = p.data;
  if (!r.is_garment) return { ok: false, reason: "not_garment" };
  const clamp = (n: number) => Math.min(5, Math.max(1, Math.round(n)));
  return {
    ok: true,
    draft: {
      category: r.category as GarmentDraft["category"],
      name: r.name.trim().slice(0, 80),
      colorName: r.color_name.trim().toLowerCase().slice(0, 40),
      colorHex: /^#[0-9a-f]{6}$/i.test(r.color_hex) ? r.color_hex.toUpperCase() : "#9A948C",
      fabric: r.fabric as GarmentDraft["fabric"],
      seasons: [...new Set(r.seasons)] as GarmentDraft["seasons"],
      warmth: clamp(r.warmth),
      formality: clamp(r.formality),
    },
  };
}
