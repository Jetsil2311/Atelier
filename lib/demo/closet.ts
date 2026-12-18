import type { ClosetData } from "@/lib/types";
import { CLOSET_ID, SAMPLE_PALETTES } from "./sample";
import { demoItems, demoWishes } from "./base";
import { demoToday } from "./today";

export function demoCloset(): ClosetData {
  return {
    demo: true, closetId: CLOSET_ID, items: demoItems(), wishes: demoWishes(), outfits: demoToday().outfits,
    palettes: SAMPLE_PALETTES.map((p) => ({ id: p.id, name: p.name, sourceItemId: null, colors: p.colors.map(([hex, name, fabric]) => ({ hex, name, fabric })) })),
  };
}
