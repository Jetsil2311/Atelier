import "server-only";
import { cache } from "react";
import { DEMO } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";
import { DEFAULT_PREFS, type Category, type Fabric, type Item, type Outfit, type Plan, type Prefs, type Season, type TodayData, type Wish } from "@/lib/types";
import { demoToday } from "@/lib/demo/today";
import { ITEM_COLS, WISH_COLS, rowToItem, rowToWish, type ItemRow, type WishRow } from "./rows";

interface OutfitRow {
  id: string; title: string; mood: string | null; occasion: string | null; why: string | null; palette_name: string | null; saved: boolean; photo_path: string | null;
  outfit_items: { slot: Category; position: number; item: ItemRow | null; wish: WishRow | null }[];
}

export const loadSession = cache(async () => {
  if (DEMO) return null;
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: p } = await supabase.from("profiles").select("*").eq("user_id", userId).single();
  if (!p) return null;
  const prefs: Prefs = {
    accent: p.accent, neutral: p.neutral, theme: p.theme, locationName: p.location_name,
    latitude: p.latitude, longitude: p.longitude, bibleVersion: p.bible_version,
  };
  return { supabase, userId, closetId: p.closet_id as string, displayName: (p.display_name as string | null) ?? "", prefs };
});

export async function loadPrefs(): Promise<{ prefs: Prefs; displayName: string }> {
  if (DEMO) return { prefs: DEFAULT_PREFS, displayName: "Andrea" };
  const s = await loadSession();
  return s ? { prefs: s.prefs, displayName: s.displayName } : { prefs: DEFAULT_PREFS, displayName: "" };
}

export async function loadToday(): Promise<TodayData> {
  if (DEMO) return demoToday();
  const s = await loadSession();
  if (!s) return { ...demoToday(), demo: false, outfits: [], plans: [], displayName: "" };
  const { supabase } = s;

  const from = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
  const to = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);

  const [outfitsRes, plansRes, versesRes] = await Promise.all([
    supabase
      .from("outfits")
      .select(`id,title,mood,occasion,why,palette_name,saved,photo_path,outfit_items(slot,position,item:items(${ITEM_COLS}),wish:wishlist(${WISH_COLS}))`)
      .order("created_at", { ascending: true })
      .returns<OutfitRow[]>(),
    supabase.from("plans").select("day,outfit_id,event_title,event_kind").gte("day", from).lte("day", to),
    supabase.from("saved_verses").select("ref,version").eq("user_id", s.userId),
  ]);
  if (outfitsRes.error) console.error("[hoy] outfits", outfitsRes.error);

  const rows = outfitsRes.data ?? [];
  const itemIds = [...new Set(rows.flatMap((o) => o.outfit_items.map((oi) => oi.item?.id).filter((x): x is string => !!x)))];
  const paths = [...new Set([
    ...rows.flatMap((o) => o.outfit_items.map((oi) => oi.item?.photo_studio_path)),
    ...rows.map((o) => o.photo_path),
  ].filter((x): x is string => !!x))];

  const [statsRes, signed] = await Promise.all([
    itemIds.length ? supabase.from("item_stats").select("item_id,uses,last_worn").in("item_id", itemIds) : Promise.resolve({ data: [] as { item_id: string; uses: number; last_worn: string | null }[] }),
    paths.length ? supabase.storage.from("wardrobe").createSignedUrls(paths, 3600) : Promise.resolve({ data: [] as { path: string | null; signedUrl: string }[] }),
  ]);
  const stats = new Map((statsRes.data ?? []).map((r) => [r.item_id, r]));
  const urls = new Map((signed.data ?? []).map((r) => [r.path, r.signedUrl]));

  const toItem = (r: ItemRow): Item => rowToItem(r, stats, urls);
  const toWish = rowToWish;

  const outfits: Outfit[] = rows.map((o) => ({
    id: o.id, title: o.title, mood: o.mood, occasion: o.occasion, why: o.why, paletteName: o.palette_name, saved: o.saved,
    photoUrl: o.photo_path ? urls.get(o.photo_path) ?? null : null,
    pieces: [...o.outfit_items].sort((a, b) => a.position - b.position).map((oi) => ({
      slot: oi.slot, item: oi.item ? toItem(oi.item) : undefined, wish: oi.wish ? toWish(oi.wish) : undefined,
    })),
  }));
  const plans: Plan[] = (plansRes.data ?? []).map((p) => ({ day: p.day, outfitId: p.outfit_id, eventTitle: p.event_title, eventKind: p.event_kind }));
  return {
    demo: false,
    displayName: s.displayName,
    prefs: s.prefs,
    outfits,
    plans,
    savedVerseRefs: (versesRes.data ?? []).map((v) => `${v.ref}|${v.version}`),
  };
}
