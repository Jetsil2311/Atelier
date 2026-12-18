import "server-only";
import { NextResponse } from "next/server";
import { DEMO } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";
import { imagesConfigured } from "@/lib/ai/images";
import { describeGarment } from "@/lib/ai/describe";

/** Imágenes generadas al día por persona (prendas y looks juntos). Cloudflare da ~60–90 gratis al día para todos. */
export const IMAGE_DAILY_LIMIT = Number(process.env.IMAGE_DAILY_LIMIT || 30);

export const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

type Sb = Awaited<ReturnType<typeof supabaseServer>>;

/** Revisa clave, sesión y límite diario. Devuelve el cliente con la sesión de quien pide, o la respuesta de error. */
export async function imageGate(): Promise<{ supabase: Sb; closetId: string } | NextResponse> {
  if (!imagesConfigured()) return fail(503, "Las fotos con IA aún no están configuradas.");
  if (DEMO) return fail(503, "En el modo demo no se generan fotos.");
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return fail(401, "Sin sesión");
  const { data: prof } = await supabase.from("profiles").select("closet_id").eq("user_id", userId).single();
  if (!prof) return fail(401, "Sin sesión");
  const { data: allowed, error } = await supabase.rpc("bump_ai_usage", { p_kind: "image", p_limit: IMAGE_DAILY_LIMIT });
  if (error) return fail(500, "No se pudo verificar el límite de uso");
  if (!allowed) return fail(429, "Por hoy ya se crearon muchas fotos. Mañana se reinicia.");
  return { supabase, closetId: prof.closet_id as string };
}

const MIME: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Baja una foto del bucket privado (con la sesión de quien pide) como base64 para la IA. */
export async function readPhoto(supabase: Sb, path: string | null): Promise<{ data: string; mime: string } | null> {
  if (!path) return null;
  const { data, error } = await supabase.storage.from("wardrobe").download(path);
  if (error || !data) return null;
  const mime = MIME[path.split(".").pop()?.toLowerCase() ?? ""] ?? data.type ?? "image/jpeg";
  return { data: Buffer.from(await data.arrayBuffer()).toString("base64"), mime };
}

/** Sube la foto generada y devuelve su ruta y un enlace firmado por una hora. */
export async function storePhoto(supabase: Sb, path: string, jpg: Buffer): Promise<{ path: string; url: string } | null> {
  const up = await supabase.storage.from("wardrobe").upload(path, jpg, { contentType: "image/jpeg", upsert: true });
  if (up.error) { console.error("[fotos] subir", up.error.message); return null; }
  const { data } = await supabase.storage.from("wardrobe").createSignedUrl(path, 3600);
  return data ? { path, url: data.signedUrl } : null;
}

/** Borra una foto generada anterior; si falla no importa. */
export async function dropPhoto(supabase: Sb, path: string | null) {
  if (path && path.includes("-ai-")) await supabase.storage.from("wardrobe").remove([path]).catch(() => undefined);
}

export interface DescItem {
  id: string;
  name: string;
  photo_original_path: string | null;
  photo_studio_path: string | null;
  studio_ai: boolean;
  visual_desc: string | null;
  visual_desc_src: string | null;
}

/**
 * La descripción visual de la prenda, hecha por Gemini a partir de su foto real (nunca de una generada,
 * para que no se vaya alejando del original). Se guarda y solo se rehace si cambia la foto.
 */
export async function garmentDescription(supabase: Sb, it: DescItem): Promise<string | null> {
  const src = it.photo_original_path ?? (it.studio_ai ? null : it.photo_studio_path);
  if (!src) return null;
  if (it.visual_desc && it.visual_desc_src === src) return it.visual_desc;
  const photo = await readPhoto(supabase, src);
  if (!photo) return it.visual_desc;
  const desc = await describeGarment(photo, it.name);
  if (!desc) return it.visual_desc;
  await supabase.from("items").update({ visual_desc: desc, visual_desc_src: src }).eq("id", it.id);
  return desc;
}
