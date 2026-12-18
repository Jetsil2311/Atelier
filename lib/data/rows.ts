import type { Category, Fabric, Item, Season, Wish } from "@/lib/types";

export const ITEM_COLS = "id,category,name,color_name,color_hex,fabric,seasons,warmth,formality,photo_studio_path,studio_ai";
export const WISH_COLS = "id,category,name,color_name,color_hex,fabric,seasons,warmth,formality,unlocks,note";

export interface ItemRow { id: string; category: Category; name: string; color_name: string; color_hex: string; fabric: Fabric; seasons: Season[]; warmth: number; formality: number; photo_studio_path: string | null; studio_ai?: boolean }
export interface WishRow { id: string; category: Category; name: string; color_name: string; color_hex: string; fabric: Fabric; seasons: Season[]; warmth: number; formality: number; unlocks: number; note: string | null }
export interface StatRow { item_id: string; uses: number; last_worn: string | null }

export function rowToItem(r: ItemRow, stats: Map<string, StatRow>, urls: Map<string | null, string | null>): Item {
  return {
    id: r.id, category: r.category, name: r.name, colorName: r.color_name, colorHex: r.color_hex, fabric: r.fabric,
    seasons: r.seasons, warmth: r.warmth, formality: r.formality,
    photoUrl: r.photo_studio_path ? urls.get(r.photo_studio_path) ?? null : null,
    studioAi: !!r.studio_ai,
    uses: stats.get(r.id)?.uses ?? 0, lastWorn: stats.get(r.id)?.last_worn ?? null,
  };
}

export function rowToWish(r: WishRow): Wish {
  return {
    id: r.id, category: r.category, name: r.name, colorName: r.color_name, colorHex: r.color_hex, fabric: r.fabric,
    seasons: r.seasons, warmth: r.warmth, formality: r.formality, unlocks: r.unlocks, note: r.note,
  };
}
