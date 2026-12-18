import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { DEMO } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";
import { readGarment } from "@/lib/ai/garment";

export const maxDuration = 60;

const DAILY_LIMIT = 40;
const Body = z.object({
  image: z.string().min(100).max(3_000_000).regex(/^[A-Za-z0-9+/=]+$/),
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req: NextRequest) {
  if (!process.env.GEMINI_API_KEY) return fail(503, "La lectura con IA aún no está configurada. Llena los datos a mano.");

  if (!DEMO) {
    const supabase = await supabaseServer();
    const { data } = await supabase.auth.getClaims();
    if (!data?.claims?.sub) return fail(401, "Sin sesión");
    const { data: allowed, error } = await supabase.rpc("bump_ai_usage", { p_kind: "garment", p_limit: DAILY_LIMIT });
    if (error) return fail(500, "No se pudo verificar el límite de uso");
    if (!allowed) return fail(429, "Por hoy ya se leyeron muchas prendas. Mañana se reinicia, o llena los datos a mano.");
  }

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 3_200_000) return fail(413, "La foto es demasiado grande");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "Foto inválida");

  try {
    const r = await readGarment(parsed.data.image, parsed.data.mediaType);
    if (r.ok) return NextResponse.json(r);
    const msg = r.reason === "not_garment" ? "No encontré una prenda en la foto. Prueba con la prenda sola, extendida." : "No pude leer esta foto. Llena los datos a mano.";
    return fail(422, msg);
  } catch (e) {
    console.error("[ai/garment]", e instanceof Error ? e.message : e);
    return fail(502, "La IA no respondió. Llena los datos a mano o intenta de nuevo.");
  }
}
