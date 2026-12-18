"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { DEMO } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";
import { countUnlocks } from "@/lib/closet/unlocks";
import { rowToItem, ITEM_COLS, type ItemRow } from "@/lib/data/rows";
import { CATEGORIES, FABRICS, SEASONS, type Category, type Fabric, type Season } from "@/lib/types";

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

async function session() {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: prof } = await supabase.from("profiles").select("closet_id").eq("user_id", userId).single();
  return prof ? { supabase, closetId: prof.closet_id as string } : null;
}

const Draft = z.object({
  category: z.enum(CATEGORIES as [Category, ...Category[]]),
  name: z.string().trim().min(1).max(80),
  colorName: z.string().trim().min(1).max(40),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  fabric: z.enum(FABRICS as [Fabric, ...Fabric[]]),
  seasons: z.array(z.enum(SEASONS as [Season, ...Season[]])).max(4),
  warmth: z.number().int().min(1).max(5),
  formality: z.number().int().min(1).max(5),
});
const draftRow = (d: z.infer<typeof Draft>) => ({
  category: d.category, name: d.name, color_name: d.colorName, color_hex: d.colorHex.toUpperCase(), fabric: d.fabric,
  seasons: [...new Set(d.seasons)], warmth: d.warmth, formality: d.formality,
});

const NewItem = z.object({
  draft: Draft,
  originalPath: z.string().max(200).nullable(),
  studioPath: z.string().max(200).nullable(),
  ai: z.boolean(),
});

export async function createItem(input: unknown): Promise<Result<{ id: string }>> {
  const p = NewItem.safeParse(input);
  if (!p.success) return fail("Revisa los datos de la prenda");
  if (DEMO) return { ok: true, data: { id: crypto.randomUUID() } };
  const s = await session();
  if (!s) return fail("Sin sesión");
  // Las fotos solo pueden venir de la carpeta del propio clóset.
  const own = (path: string | null) => path === null || path.startsWith(`${s.closetId}/items/`);
  if (!own(p.data.originalPath) || !own(p.data.studioPath)) return fail("Ruta de foto inválida");
  const { data, error } = await s.supabase
    .from("items")
    .insert({
      closet_id: s.closetId, ...draftRow(p.data.draft),
      photo_original_path: p.data.originalPath, photo_studio_path: p.data.studioPath,
      ai_raw: p.data.ai ? { read: true } : null,
    })
    .select("id").single();
  if (error) return fail(error.message);
  revalidatePath("/", "layout");
  return { ok: true, data: { id: data.id as string } };
}

export async function updateItem(id: unknown, draft: unknown): Promise<Result> {
  const i = z.uuid().safeParse(id), d = Draft.safeParse(draft);
  if (!i.success || !d.success) return fail("Revisa los datos de la prenda");
  if (DEMO) return { ok: true };
  const s = await session();
  if (!s) return fail("Sin sesión");
  const { error } = await s.supabase.from("items").update({ ...draftRow(d.data), updated_at: new Date().toISOString() }).eq("id", i.data);
  if (error) return fail(error.message);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function archiveItem(id: unknown): Promise<Result> {
  const i = z.uuid().safeParse(id);
  if (!i.success) return fail("Prenda inválida");
  if (DEMO) return { ok: true };
  const s = await session();
  if (!s) return fail("Sin sesión");
  const { error } = await s.supabase.from("items").update({ status: "archived", updated_at: new Date().toISOString() }).eq("id", i.data);
  if (error) return fail(error.message);
  revalidatePath("/", "layout");
  return { ok: true };
}

async function activeItems(s: NonNullable<Awaited<ReturnType<typeof session>>>) {
  const { data } = await s.supabase.from("items").select(ITEM_COLS).eq("status", "active").returns<ItemRow[]>();
  return (data ?? []).map((r) => rowToItem(r, new Map(), new Map()));
}

const NewWish = z.object({ draft: Draft, note: z.string().trim().max(240).nullable() });

export async function createWish(input: unknown): Promise<Result<{ id: string; unlocks: number }>> {
  const p = NewWish.safeParse(input);
  if (!p.success) return fail("Revisa los datos del deseo");
  if (DEMO) return { ok: true, data: { id: crypto.randomUUID(), unlocks: 0 } };
  const s = await session();
  if (!s) return fail("Sin sesión");
  const unlocks = Math.min(999, countUnlocks(p.data.draft, await activeItems(s)));
  const { data, error } = await s.supabase
    .from("wishlist")
    .insert({ closet_id: s.closetId, ...draftRow(p.data.draft), note: p.data.note || null, unlocks })
    .select("id").single();
  if (error) return fail(error.message);
  revalidatePath("/closet");
  return { ok: true, data: { id: data.id as string, unlocks } };
}

export async function deleteWish(id: unknown): Promise<Result> {
  const i = z.uuid().safeParse(id);
  if (!i.success) return fail("Deseo inválido");
  if (DEMO) return { ok: true };
  const s = await session();
  if (!s) return fail("Sin sesión");
  // Si el deseo está en un look guardado, no se borra: se pide que primero se quite del look.
  const { count } = await s.supabase.from("outfit_items").select("outfit_id", { count: "exact", head: true }).eq("wish_id", i.data);
  if (count) return fail("Este deseo está en un look. Quítalo del look primero.");
  const { error } = await s.supabase.from("wishlist").delete().eq("id", i.data);
  if (error) return fail(error.message);
  revalidatePath("/closet");
  return { ok: true };
}

/** "Ya la compré": el deseo pasa al clóset como prenda y los looks que lo usaban ahora usan la prenda. */
export async function purchaseWish(id: unknown): Promise<Result<{ itemId: string }>> {
  const i = z.uuid().safeParse(id);
  if (!i.success) return fail("Deseo inválido");
  if (DEMO) return { ok: true, data: { itemId: crypto.randomUUID() } };
  const s = await session();
  if (!s) return fail("Sin sesión");
  const { data: w, error: e1 } = await s.supabase
    .from("wishlist").select("category,name,color_name,color_hex,fabric,seasons,warmth,formality").eq("id", i.data).single();
  if (e1 || !w) return fail("No encontré ese deseo");
  const { data: item, error: e2 } = await s.supabase.from("items").insert({ closet_id: s.closetId, ...w }).select("id").single();
  if (e2 || !item) return fail(e2?.message ?? "No se pudo crear la prenda");
  await s.supabase.from("outfit_items").update({ item_id: item.id, wish_id: null }).eq("wish_id", i.data);
  await s.supabase.from("wishlist").update({ purchased_item_id: item.id }).eq("id", i.data);
  revalidatePath("/", "layout");
  return { ok: true, data: { itemId: item.id as string } };
}

// ---------- looks ----------

const SLOT_POS: Record<Category, number> = { outer: 0, top: 1, dress: 2, bottom: 3, shoes: 4, bag: 5, accessory: 6 };

const OutfitSchema = z.object({
  title: z.string().trim().min(1).max(90),
  mood: z.string().trim().max(20).nullable(),
  occasion: z.string().trim().max(40).nullable(),
  why: z.string().trim().max(500).nullable(),
  paletteName: z.string().trim().max(50).nullable(),
  source: z.enum(["manual", "ai"]),
  saved: z.boolean(),
  pieces: z.array(z.object({
    slot: z.enum(CATEGORIES as [Category, ...Category[]]),
    itemId: z.uuid().optional(),
    wishId: z.uuid().optional(),
  }).refine((p) => !!p.itemId !== !!p.wishId)).min(2).max(7),
}).refine((o) => new Set(o.pieces.map((p) => p.slot)).size === o.pieces.length, "Una pieza por lugar")
  .refine((o) => {
    const has = (c: Category) => o.pieces.some((p) => p.slot === c);
    return has("shoes") && (has("dress") ? !has("top") && !has("bottom") : has("top") && has("bottom"));
  }, "Falta arriba, abajo o zapatos");

type Session = NonNullable<Awaited<ReturnType<typeof session>>>;

/** Revisa que cada prenda y deseo exista en este clóset y esté en el lugar que le toca. */
async function checkPieces(s: Session, pieces: z.infer<typeof OutfitSchema>["pieces"]) {
  const itemIds = pieces.flatMap((p) => (p.itemId ? [p.itemId] : []));
  const wishIds = pieces.flatMap((p) => (p.wishId ? [p.wishId] : []));
  const [it, wi] = await Promise.all([
    itemIds.length ? s.supabase.from("items").select("id,category").eq("closet_id", s.closetId).in("id", itemIds) : { data: [] },
    wishIds.length ? s.supabase.from("wishlist").select("id,category").eq("closet_id", s.closetId).in("id", wishIds) : { data: [] },
  ]);
  const cat = new Map([...(it.data ?? []), ...(wi.data ?? [])].map((r) => [r.id as string, r.category as Category]));
  return pieces.every((p) => cat.get((p.itemId ?? p.wishId)!) === p.slot);
}

const pieceRows = (closetId: string, outfitId: string, pieces: z.infer<typeof OutfitSchema>["pieces"]) =>
  pieces.map((p) => ({ closet_id: closetId, outfit_id: outfitId, slot: p.slot, item_id: p.itemId ?? null, wish_id: p.wishId ?? null, position: SLOT_POS[p.slot] }));

export async function createOutfit(input: unknown): Promise<Result<{ id: string }>> {
  const p = OutfitSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message === "Falta arriba, abajo o zapatos" ? "El look necesita arriba, abajo y zapatos (o vestido y zapatos)" : "Revisa el look");
  if (DEMO) return { ok: true, data: { id: crypto.randomUUID() } };
  const s = await session();
  if (!s) return fail("Sin sesión");
  if (!(await checkPieces(s, p.data.pieces))) return fail("Alguna prenda ya no está en tu clóset");
  const o = p.data;
  const { data, error } = await s.supabase.from("outfits")
    .insert({ closet_id: s.closetId, title: o.title, mood: o.mood, occasion: o.occasion, why: o.why, palette_name: o.paletteName, source: o.source, saved: o.saved })
    .select("id").single();
  if (error || !data) return fail(error?.message ?? "No se pudo guardar el look");
  const { error: e2 } = await s.supabase.from("outfit_items").insert(pieceRows(s.closetId, data.id as string, o.pieces));
  if (e2) { await s.supabase.from("outfits").delete().eq("id", data.id); return fail(e2.message); }
  revalidatePath("/", "layout");
  return { ok: true, data: { id: data.id as string } };
}

export async function updateOutfit(id: unknown, input: unknown): Promise<Result> {
  const i = z.uuid().safeParse(id), p = OutfitSchema.safeParse(input);
  if (!i.success || !p.success) return fail("Revisa el look");
  if (DEMO) return { ok: true };
  const s = await session();
  if (!s) return fail("Sin sesión");
  if (!(await checkPieces(s, p.data.pieces))) return fail("Alguna prenda ya no está en tu clóset");
  const o = p.data;
  const { data: before } = await s.supabase.from("outfits").select("photo_path,outfit_items(slot,item_id,wish_id)").eq("id", i.data).single();
  const sig = (ps: { slot: string; item_id?: string | null; wish_id?: string | null; itemId?: string; wishId?: string }[]) =>
    ps.map((x) => `${x.slot}:${x.item_id ?? x.itemId ?? x.wish_id ?? x.wishId}`).sort().join("|");
  // Si cambian las piezas, la foto del look ya no corresponde: se quita.
  const piecesChanged = !before || sig(before.outfit_items ?? []) !== sig(o.pieces);
  const { error } = await s.supabase.from("outfits")
    .update({ title: o.title, mood: o.mood, occasion: o.occasion, why: o.why, palette_name: o.paletteName, saved: o.saved, ...(piecesChanged ? { photo_path: null } : {}) })
    .eq("id", i.data);
  if (error) return fail(error.message);
  if (piecesChanged && before?.photo_path) await s.supabase.storage.from("wardrobe").remove([before.photo_path]).catch(() => undefined);
  // Las piezas se reemplazan completas: es más simple que comparar una por una.
  const { error: e1 } = await s.supabase.from("outfit_items").delete().eq("outfit_id", i.data);
  if (e1) return fail(e1.message);
  const { error: e2 } = await s.supabase.from("outfit_items").insert(pieceRows(s.closetId, i.data, o.pieces));
  if (e2) return fail(e2.message);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteOutfit(id: unknown): Promise<Result> {
  const i = z.uuid().safeParse(id);
  if (!i.success) return fail("Look inválido");
  if (DEMO) return { ok: true };
  const s = await session();
  if (!s) return fail("Sin sesión");
  // Los días planeados con este look quedan libres (outfit_id pasa a null).
  const { error } = await s.supabase.from("outfits").delete().eq("id", i.data);
  if (error) return fail(error.message);
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------- paletas ----------

const PaletteSchema = z.object({
  name: z.string().trim().min(1).max(50),
  sourceItemId: z.uuid().nullable(),
  colors: z.array(z.object({
    hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    name: z.string().trim().min(1).max(40),
    fabric: z.enum(FABRICS as [Fabric, ...Fabric[]]),
  })).min(2).max(8),
});

export async function createPalette(input: unknown): Promise<Result<{ id: string }>> {
  const p = PaletteSchema.safeParse(input);
  if (!p.success) return fail("Revisa la paleta");
  if (DEMO) return { ok: true, data: { id: crypto.randomUUID() } };
  const s = await session();
  if (!s) return fail("Sin sesión");
  const { data, error } = await s.supabase.from("palettes")
    .insert({ closet_id: s.closetId, name: p.data.name, source_item_id: p.data.sourceItemId })
    .select("id").single();
  if (error || !data) return fail(error?.message ?? "No se pudo guardar la paleta");
  const { error: e2 } = await s.supabase.from("palette_colors").insert(
    p.data.colors.map((c, position) => ({ closet_id: s.closetId, palette_id: data.id, position, hex: c.hex.toUpperCase(), name: c.name, fabric: c.fabric })),
  );
  if (e2) { await s.supabase.from("palettes").delete().eq("id", data.id); return fail(e2.message); }
  revalidatePath("/closet");
  return { ok: true, data: { id: data.id as string } };
}

export async function deletePalette(id: unknown): Promise<Result> {
  const i = z.uuid().safeParse(id);
  if (!i.success) return fail("Paleta inválida");
  if (DEMO) return { ok: true };
  const s = await session();
  if (!s) return fail("Sin sesión");
  const { error } = await s.supabase.from("palettes").delete().eq("id", i.data);
  if (error) return fail(error.message);
  revalidatePath("/closet");
  return { ok: true };
}
