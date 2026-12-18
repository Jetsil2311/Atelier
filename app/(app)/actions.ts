"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { DEMO } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";
import { ACCENTS } from "@/lib/context/theme";

type Result = { ok: true } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });

async function session() {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: prof } = await supabase.from("profiles").select("closet_id").eq("user_id", userId).single();
  if (!prof) return null;
  return { supabase, userId, closetId: prof.closet_id as string };
}

const PrefsSchema = z.object({
  accent: z.string().refine((a) => a === "auto" || a in ACCENTS),
  neutral: z.boolean(),
  theme: z.enum(["auto", "light", "dark"]),
  locationName: z.string().trim().min(1).max(80),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  bibleVersion: z.enum(["rvr1909"]),
}).partial();

export async function updatePrefs(input: unknown): Promise<Result> {
  if (DEMO) return { ok: true };
  const p = PrefsSchema.safeParse(input);
  if (!p.success) return fail("Ajuste inválido");
  const s = await session();
  if (!s) return fail("Sin sesión");
  const v = p.data;
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (v.accent !== undefined) row.accent = v.accent;
  if (v.neutral !== undefined) row.neutral = v.neutral;
  if (v.theme !== undefined) row.theme = v.theme;
  if (v.locationName !== undefined) row.location_name = v.locationName;
  if (v.latitude !== undefined) row.latitude = v.latitude;
  if (v.longitude !== undefined) row.longitude = v.longitude;
  if (v.bibleVersion !== undefined) row.bible_version = v.bibleVersion;
  const { error } = await s.supabase.from("profiles").update(row).eq("user_id", s.userId);
  return error ? fail(error.message) : { ok: true };
}

const VerseSchema = z.object({ ref: z.string().min(1).max(60), version: z.string().min(1).max(20), text: z.string().min(1).max(1000), save: z.boolean() });

export async function toggleVerse(input: unknown): Promise<Result> {
  if (DEMO) return { ok: true };
  const p = VerseSchema.safeParse(input);
  if (!p.success) return fail("Datos inválidos");
  const s = await session();
  if (!s) return fail("Sin sesión");
  const { ref, version, text, save } = p.data;
  const { error } = save
    ? await s.supabase.from("saved_verses").upsert({ closet_id: s.closetId, user_id: s.userId, ref, version, text }, { onConflict: "user_id,ref,version" })
    : await s.supabase.from("saved_verses").delete().match({ user_id: s.userId, ref, version });
  return error ? fail(error.message) : { ok: true };
}

const Uuid = z.uuid();

export async function setOutfitSaved(outfitId: unknown, saved: unknown): Promise<Result> {
  if (DEMO) return { ok: true };
  const id = Uuid.safeParse(outfitId), sv = z.boolean().safeParse(saved);
  if (!id.success || !sv.success) return fail("Datos inválidos");
  const s = await session();
  if (!s) return fail("Sin sesión");
  const { error } = await s.supabase.from("outfits").update({ saved: sv.data }).eq("id", id.data);
  return error ? fail(error.message) : { ok: true };
}

const PlanSchema = z.object({ day: z.iso.date(), outfitId: z.uuid() });

export async function planOutfit(input: unknown): Promise<Result> {
  if (DEMO) return { ok: true };
  const p = PlanSchema.safeParse(input);
  if (!p.success) return fail("Datos inválidos");
  const s = await session();
  if (!s) return fail("Sin sesión");
  const { error } = await s.supabase
    .from("plans")
    .upsert({ closet_id: s.closetId, day: p.data.day, outfit_id: p.data.outfitId }, { onConflict: "closet_id,day" });
  return error ? fail(error.message) : { ok: true };
}

const DaySchema = z.object({
  day: z.iso.date(),
  outfitId: z.uuid().nullable().optional(),
  eventTitle: z.string().trim().max(60).nullable().optional(),
  eventKind: z.string().trim().max(20).nullable().optional(),
});

/** Guarda lo que cambió de un día del plan (look, evento o ambos). Si el día queda vacío, se borra. */
export async function savePlanDay(input: unknown): Promise<Result> {
  if (DEMO) return { ok: true };
  const p = DaySchema.safeParse(input);
  if (!p.success) return fail("Datos inválidos");
  const s = await session();
  if (!s) return fail("Sin sesión");
  const { day, outfitId, eventTitle, eventKind } = p.data;
  const row: Record<string, unknown> = { closet_id: s.closetId, day };
  if (outfitId !== undefined) row.outfit_id = outfitId;
  if (eventTitle !== undefined) row.event_title = eventTitle || null;
  if (eventKind !== undefined) row.event_kind = eventKind || null;
  const { data, error } = await s.supabase
    .from("plans").upsert(row, { onConflict: "closet_id,day" })
    .select("id,outfit_id,event_title,note").single();
  if (error) return fail(error.message);
  if (!data.outfit_id && !data.event_title && !data.note) {
    const { error: e2 } = await s.supabase.from("plans").delete().eq("id", data.id);
    if (e2) return fail(e2.message);
  }
  return { ok: true };
}

export async function signOut() {
  if (!DEMO) {
    const supabase = await supabaseServer();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
