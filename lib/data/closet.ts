import "server-only";
import { DEMO } from "@/lib/env";
import type { ClosetData, Fabric, Item, Palette } from "@/lib/types";
import { demoItems } from "@/lib/demo/base";
import { demoCloset } from "@/lib/demo/closet";
import { loadSession, loadToday } from "./today";
import { ITEM_COLS, WISH_COLS, rowToItem, rowToWish, type ItemRow, type StatRow, type WishRow } from "./rows";

export async function loadCloset(): Promise<ClosetData | null> {
  if (DEMO) return demoCloset();
  const s = await loadSession();
  if (!s) return null;
  const { supabase, closetId } = s;
  const [itemsRes, wishRes, statsRes, palRes, today] = await Promise.all([
    supabase.from("items").select(ITEM_COLS).eq("status", "active").order("created_at", { ascending: false }).returns<ItemRow[]>(),
    supabase.from("wishlist").select(WISH_COLS).is("purchased_item_id", null).order("created_at", { ascending: false }).returns<WishRow[]>(),
    supabase.from("item_stats").select("item_id,uses,last_worn").returns<StatRow[]>(),
    supabase.from("palettes").select("id,name,source_item_id,palette_colors(position,hex,name,fabric)").order("created_at", { ascending: false })
      .returns<{ id: string; name: string; source_item_id: string | null; palette_colors: { position: number; hex: string; name: string | null; fabric: Fabric | null }[] }[]>(),
    loadToday(),
  ]);
  if (itemsRes.error) console.error("[closet] items", itemsRes.error);
  const rows = itemsRes.data ?? [];
  const paths = rows.map((r) => r.photo_studio_path).filter((p): p is string => !!p);
  const signed = paths.length ? await supabase.storage.from("wardrobe").createSignedUrls(paths, 3600) : { data: [] };
  const urls = new Map((signed.data ?? []).map((r) => [r.path, r.signedUrl]));
  const stats = new Map((statsRes.data ?? []).map((r) => [r.item_id, r]));
  return {
    demo: false,
    closetId,
    items: rows.map((r) => rowToItem(r, stats, urls)),
    wishes: (wishRes.data ?? []).map(rowToWish),
    outfits: today.outfits,
    palettes: (palRes.data ?? []).map((p): Palette => ({
      id: p.id, name: p.name, sourceItemId: p.source_item_id,
      colors: [...p.palette_colors].sort((a, b) => a.position - b.position).map((c) => ({ hex: c.hex, name: c.name ?? "", fabric: c.fabric ?? "cotton" })),
    })),
  };
}

/** Prendas activas con su uso, para sugerir looks en el servidor. Las fotos se firman después, solo las del look elegido. */
export async function loadActiveItems(): Promise<{ items: Item[]; sign: (ids: string[]) => Promise<Map<string, string>> } | null> {
  if (DEMO) return { items: demoItems(), sign: async () => new Map() };
  const s = await loadSession();
  if (!s) return null;
  const [itemsRes, statsRes] = await Promise.all([
    s.supabase.from("items").select(ITEM_COLS).eq("status", "active").returns<ItemRow[]>(),
    s.supabase.from("item_stats").select("item_id,uses,last_worn").returns<StatRow[]>(),
  ]);
  const stats = new Map((statsRes.data ?? []).map((r) => [r.item_id, r]));
  const rows = itemsRes.data ?? [];
  const pathOf = new Map(rows.map((r) => [r.id, r.photo_studio_path]));
  return {
    items: rows.map((r) => rowToItem(r, stats, new Map())),
    sign: async (ids) => {
      const paths = ids.map((id) => pathOf.get(id)).filter((p): p is string => !!p);
      if (!paths.length) return new Map();
      const { data } = await s.supabase.storage.from("wardrobe").createSignedUrls(paths, 3600);
      const byPath = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
      return new Map(ids.flatMap((id) => { const u = byPath.get(pathOf.get(id) ?? null); return u ? [[id, u] as const] : []; }));
    },
  };
}
