import type { Item, Wish } from "@/lib/types";
import { addDays, isoDay } from "@/lib/context";
import { SAMPLE_ITEMS, SAMPLE_WISHES } from "./sample";

export function demoItems(today = new Date()): Item[] {
  return SAMPLE_ITEMS.map((i) => ({
    id: i.id, category: i.category, name: i.name, colorName: i.colorName, colorHex: i.colorHex, fabric: i.fabric,
    seasons: i.seasons, warmth: i.warmth, formality: i.formality, photoUrl: null, uses: i.uses,
    lastWorn: isoDay(addDays(today, -i.lastDaysAgo)),
  }));
}

export function demoWishes(): Wish[] {
  return SAMPLE_WISHES.map((w) => ({ ...w }));
}
