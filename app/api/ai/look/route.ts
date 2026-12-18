import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { lookPhoto, type Garment } from "@/lib/ai/images";
import { ImageQuotaError } from "@/lib/ai/images";
import { dropPhoto, fail, garmentDescription, imageGate, readPhoto, storePhoto } from "@/lib/ai/photos";
import type { Category, Fabric } from "@/lib/types";

export const maxDuration = 120;

const Body = z.object({ outfitId: z.uuid() });

interface Piece {
  slot: Category;
  item: { id: string; category: Category; name: string; color_name: string; color_hex: string; fabric: Fabric; photo_original_path: string | null; photo_studio_path: string | null; studio_ai: boolean; visual_desc: string | null; visual_desc_src: string | null } | null;
  wish: { id: string; category: Category; name: string; color_name: string; color_hex: string; fabric: Fabric } | null;
}

const COLS = "photo_path,outfit_items(slot,item:items(id,category,name,color_name,color_hex,fabric,photo_original_path,photo_studio_path,studio_ai,visual_desc,visual_desc_src),wish:wishlist(id,category,name,color_name,color_hex,fabric))";
const signature = (ps: Piece[]) => ps.map((p) => `${p.slot}:${p.item?.id ?? p.wish?.id}`).sort().join("|");

/** Crea la foto del look: las prendas puestas en un maniquí invisible, como foto de catálogo. */
export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "Look inválido");
  const gate = await imageGate();
  if (gate instanceof NextResponse) return gate;
  const { supabase, closetId } = gate;
  const id = parsed.data.outfitId;

  const load = () => supabase.from("outfits").select(COLS).eq("id", id).single<{ photo_path: string | null; outfit_items: Piece[] }>();
  const { data: o } = await load();
  if (!o || o.outfit_items.length === 0) return fail(404, "No encontré ese look");

  try {
    const pieces = await Promise.all(o.outfit_items.map(async (p): Promise<Garment & { slot: Category }> => {
      const g = p.item ?? p.wish!;
      // Mejor referencia: la foto de estudio generada (limpia); si no, la original; si no, la del teléfono.
      const ref = p.item
        ? (p.item.studio_ai ? await readPhoto(supabase, p.item.photo_studio_path) : null)
          ?? (await readPhoto(supabase, p.item.photo_original_path))
          ?? (await readPhoto(supabase, p.item.photo_studio_path))
        : null;
      const detail = p.item ? await garmentDescription(supabase, p.item) : null;
      return { slot: p.slot, category: g.category, name: g.name, colorName: g.color_name, colorHex: g.color_hex, fabric: g.fabric, ref, detail };
    }));
    const jpg = await lookPhoto(pieces);

    // Si mientras tanto cambiaron las piezas, esta foto ya no corresponde.
    const { data: now } = await load();
    if (!now || signature(now.outfit_items) !== signature(o.outfit_items)) return fail(409, "El look cambió mientras se creaba la foto. Pídela de nuevo.");

    const saved = await storePhoto(supabase, `${closetId}/looks/${id}-ai-${Date.now()}.jpg`, jpg);
    if (!saved) return fail(500, "No se pudo guardar la foto");
    const { error } = await supabase.from("outfits").update({ photo_path: saved.path }).eq("id", id);
    if (error) return fail(500, "No se pudo guardar la foto");
    await dropPhoto(supabase, now.photo_path);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, photoUrl: saved.url });
  } catch (e) {
    if (e instanceof ImageQuotaError) return fail(429, "Por hoy se acabaron las fotos gratis. Mañana hay más.");
    console.error("[ai/look]", e instanceof Error ? e.message : e);
    return fail(502, "No se pudo crear la foto del look. Intenta de nuevo en un momento.");
  }
}
