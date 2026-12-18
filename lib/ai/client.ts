import type { Category, GarmentDraft, Item, Outfit, PaletteColor, WxBrief } from "@/lib/types";

export type ReadResult = { ok: true; draft: GarmentDraft } | { ok: false; error: string };

/** Pide al servidor que lea la prenda. La clave de la IA nunca llega al teléfono. */
export async function requestGarmentReading(base64: string): Promise<ReadResult> {
  try {
    const res = await fetch("/api/ai/garment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: base64, mediaType: "image/jpeg" }),
    });
    const json = (await res.json().catch(() => null)) as ReadResult | { ok: false; error?: string } | null;
    if (json && json.ok) return json;
    return { ok: false, error: (json && "error" in json && json.error) || "No se pudo leer la prenda. Llena los datos a mano." };
  } catch {
    return { ok: false, error: "Sin conexión. Llena los datos a mano." };
  }
}

export interface SuggestionDTO {
  pieces: Partial<Record<Category, string>>;
  title: string;
  why: string;
  paletteName: string;
  mood: string | null;
  items: Item[];
}
export type OutfitResult = { ok: true; source: "ai" | "local"; suggestion: SuggestionDTO } | { ok: false; error: string };

export interface OutfitAskInput {
  mood: string | null;
  occasion: string | null;
  palette: PaletteColor[] | null;
  weather: WxBrief;
  avoid: string[][];
  mustInclude: string | null;
}

/** Pide un look al servidor (Gemini si hay clave; si no, el sugeridor local). */
export async function requestOutfit(ask: OutfitAskInput): Promise<OutfitResult> {
  try {
    const res = await fetch("/api/ai/outfit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...ask, seed: Math.floor(Math.random() * 2 ** 31) }),
    });
    const json = (await res.json().catch(() => null)) as OutfitResult | null;
    if (json && json.ok) return json;
    return { ok: false, error: (json && !json.ok && json.error) || "No pude armar un look ahora. Intenta de nuevo." };
  } catch {
    return { ok: false, error: "Sin conexión para pedir un look." };
  }
}

/** Convierte la sugerencia en un look para mostrar (aún sin guardar). */
export function toOutfit(s: SuggestionDTO): Outfit | null {
  const byId = new Map(s.items.map((i) => [i.id, i]));
  const pieces = Object.entries(s.pieces).map(([slot, id]) => ({ slot: slot as Category, item: id ? byId.get(id) : undefined }));
  if (pieces.some((p) => !p.item)) return null;
  return {
    id: `tmp-${Math.random().toString(36).slice(2, 10)}`,
    title: s.title, mood: s.mood, occasion: null, why: s.why, paletteName: s.paletteName, saved: false, pieces,
  };
}

/** Las prendas de un look, para no volver a sugerirlo. */
export const lookIds = (o: Outfit) => o.pieces.filter((p) => p.slot === "top" || p.slot === "bottom" || p.slot === "dress" || p.slot === "shoes").map((p) => p.item?.id).filter((x): x is string => !!x);
