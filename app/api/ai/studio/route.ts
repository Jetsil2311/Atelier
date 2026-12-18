import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { studioPhoto } from "@/lib/ai/images";
import { ImageQuotaError } from "@/lib/ai/images";
import { dropPhoto, fail, garmentDescription, imageGate, readPhoto, storePhoto } from "@/lib/ai/photos";
import type { Category, Fabric } from "@/lib/types";

// Generar una imagen tarda de 10 a 60 segundos.
export const maxDuration = 120;

const Body = z.object({ itemId: z.uuid() });

/** Crea la foto de estudio de una prenda a partir de su foto original (o de su descripción si no tiene). */
export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "Prenda inválida");
  const gate = await imageGate();
  if (gate instanceof NextResponse) return gate;
  const { supabase, closetId } = gate;

  // RLS asegura que la prenda sea de este clóset.
  const { data: it } = await supabase.from("items")
    .select("id,category,name,color_name,color_hex,fabric,photo_original_path,photo_studio_path,studio_ai,visual_desc,visual_desc_src")
    .eq("id", parsed.data.itemId).single();
  if (!it) return fail(404, "No encontré esa prenda");

  try {
    // La foto original es la mejor referencia; si no hay, la de estudio del teléfono.
    const ref = (await readPhoto(supabase, it.photo_original_path)) ?? (await readPhoto(supabase, it.photo_studio_path));
    // Gemini describe la prenda real; esa descripción va en el prompt junto a las reglas fijas.
    const detail = await garmentDescription(supabase, it);
    const jpg = await studioPhoto({
      category: it.category as Category, name: it.name, colorName: it.color_name, colorHex: it.color_hex, fabric: it.fabric as Fabric, ref, detail,
    });
    const saved = await storePhoto(supabase, `${closetId}/items/${it.id}-studio-ai-${Date.now()}.jpg`, jpg);
    if (!saved) return fail(500, "No se pudo guardar la foto");
    const { error } = await supabase.from("items").update({ photo_studio_path: saved.path, studio_ai: true }).eq("id", it.id);
    if (error) return fail(500, "No se pudo guardar la foto");
    await dropPhoto(supabase, it.studio_ai ? it.photo_studio_path : null);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, photoUrl: saved.url });
  } catch (e) {
    if (e instanceof ImageQuotaError) return fail(429, "Por hoy se acabaron las fotos gratis. Mañana hay más.");
    console.error("[ai/studio]", e instanceof Error ? e.message : e);
    return fail(502, "No se pudo crear la foto. Intenta de nuevo en un momento.");
  }
}
