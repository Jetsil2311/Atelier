// Ayudas para looks que corren en el teléfono.
import type { Outfit, OutfitInput, WxBrief } from "@/lib/types";
import type { DayWx, Weather } from "@/lib/weather";

export const isTemp = (o: Outfit) => o.id.startsWith("tmp-");

/** Lo que se manda al servidor para guardar un look que se está viendo. */
export function outfitToInput(o: Outfit, opts: { saved: boolean; source?: "manual" | "ai" }): OutfitInput {
  return {
    title: o.title, mood: o.mood, occasion: o.occasion, why: o.why, paletteName: o.paletteName,
    source: opts.source ?? (isTemp(o) ? "ai" : "manual"), saved: opts.saved,
    pieces: o.pieces.map((p) => ({ slot: p.slot, itemId: p.item?.id, wishId: p.item ? undefined : p.wish?.id })),
  };
}

export const brief = (w: Weather): WxBrief => ({ now: w.now, hi: w.hi, lo: w.lo, wx: w.wx, rainProb: w.rainProb });
/** El clima de un día del pronóstico, para pedir un look para ese día. */
export const dayBrief = (d: DayWx): WxBrief => ({ now: Math.round((d.hi + d.lo) / 2), hi: d.hi, lo: d.lo, wx: d.wx, rainProb: d.rainProb });

/** El "porque" de un look, como frase completa. Los que empiezan en minúscula continúan la frase del clima. */
export function fullWhy(why: string | null, weatherWhy?: string): string {
  if (!why) return "";
  if (!/^[a-záéíóúñ]/.test(why)) return why;
  const s = weatherWhy ? `${weatherWhy} ${why}` : why.replace(/^así que /, "");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
