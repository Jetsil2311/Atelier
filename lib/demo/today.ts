import { DEFAULT_PREFS, type Outfit, type TodayData } from "@/lib/types";
import { addDays, isoDay } from "@/lib/context";
import { SAMPLE_OUTFITS, SAMPLE_PLANS } from "./sample";
import { demoItems, demoWishes } from "./base";

export function demoToday(): TodayData {
  const today = new Date();
  const items = new Map(demoItems(today).map((i) => [i.id, i]));
  const wishes = new Map(demoWishes().map((w) => [w.id, w]));
  const outfits: Outfit[] = SAMPLE_OUTFITS.map((o) => ({
    id: o.id, title: o.title, mood: o.mood, occasion: o.occasion, why: o.why, paletteName: o.paletteName, saved: false,
    pieces: Object.entries(o.pieces).map(([slot, p]) => ({
      slot: slot as Outfit["pieces"][number]["slot"],
      item: p?.item ? items.get(p.item) : undefined,
      wish: p?.wish ? wishes.get(p.wish) : undefined,
    })),
  }));
  return {
    demo: true,
    displayName: "Andrea",
    prefs: DEFAULT_PREFS,
    outfits,
    plans: SAMPLE_PLANS.map((p) => ({ day: isoDay(addDays(today, p.offset)), outfitId: p.outfitId, eventTitle: p.eventTitle, eventKind: p.eventTitle })),
    savedVerseRefs: [],
  };
}
