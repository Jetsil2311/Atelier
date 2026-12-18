import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { DEMO } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";
import { loadActiveItems } from "@/lib/data/closet";
import { suggestWithAI } from "@/lib/ai/outfit";
import { seasonNow, signature, suggestLocal } from "@/lib/closet/suggest";
import { FABRICS, type Fabric } from "@/lib/types";

export const maxDuration = 60;

const DAILY_LIMIT = 60;
const Hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
const Body = z.object({
  mood: z.string().max(20).nullable(),
  occasion: z.string().trim().max(40).nullable(),
  palette: z.array(z.object({ hex: Hex, name: z.string().max(40), fabric: z.enum(FABRICS as [Fabric, ...Fabric[]]) })).max(8).nullable(),
  weather: z.object({
    now: z.number().min(-30).max(50), hi: z.number().min(-30).max(50), lo: z.number().min(-30).max(50),
    wx: z.enum(["clear", "cold", "cloud", "rain", "snow"]), rainProb: z.number().min(0).max(100),
  }),
  avoid: z.array(z.array(z.uuid()).max(7)).max(40),
  mustInclude: z.uuid().nullable(),
  seed: z.number().int(),
});

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "Petición inválida");
  const b = parsed.data;

  // Las prendas se leen en el servidor con la sesión: nunca se confía en una lista que mande el teléfono.
  const closet = await loadActiveItems();
  if (!closet) return fail(401, "Sin sesión");
  const { items } = closet;

  const season = seasonNow();
  const local = () => suggestLocal({
    items, weather: b.weather, season, mood: b.mood, occasion: b.occasion, palette: b.palette,
    exclude: b.avoid.map(signature), mustInclude: b.mustInclude, seed: b.seed,
  });

  let source: "ai" | "local" = "local";
  let s = null as ReturnType<typeof local> | Awaited<ReturnType<typeof suggestWithAI>>;

  if (process.env.GEMINI_API_KEY && items.length >= 3) {
    let allowed = true;
    if (!DEMO) {
      const supabase = await supabaseServer();
      const { data, error } = await supabase.rpc("bump_ai_usage", { p_kind: "outfit", p_limit: DAILY_LIMIT });
      allowed = !error && !!data;
    }
    if (allowed) {
      try {
        s = await suggestWithAI({ items, weather: b.weather, season, mood: b.mood, occasion: b.occasion, palette: b.palette, mustInclude: b.mustInclude, avoid: b.avoid });
        if (s) source = "ai";
      } catch (e) {
        console.error("[ai/outfit]", e instanceof Error ? e.message : e);
      }
    }
  }
  s ??= local();
  if (!s) return fail(422, "Todavía faltan prendas para armar un look: se necesita algo de arriba, de abajo y zapatos, o un vestido y zapatos.");
  const ids = Object.values(s.pieces).filter((x): x is string => !!x);
  const urls = await closet.sign(ids);
  const chosen = items.filter((i) => ids.includes(i.id)).map((i) => ({ ...i, photoUrl: urls.get(i.id) ?? null }));
  return NextResponse.json({ ok: true, source, suggestion: { pieces: s.pieces, title: s.title, why: s.why, paletteName: s.paletteName, mood: s.mood, items: chosen } });
}
