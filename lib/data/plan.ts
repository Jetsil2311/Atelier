import "server-only";
import { DEMO } from "@/lib/env";
import type { ClosetData, Plan } from "@/lib/types";
import { addDays, isoDay } from "@/lib/context";
import { loadCloset } from "./closet";
import { loadSession } from "./today";
import { demoToday } from "@/lib/demo/today";

/** Meses que se pueden ver en el Plan: el anterior, este y los tres que siguen. */
export function planRange(today = new Date()): { from: string; to: string } {
  const from = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const to = new Date(today.getFullYear(), today.getMonth() + 4, 0);
  return { from: isoDay(from), to: isoDay(to) };
}

export async function loadPlan(): Promise<{ closet: ClosetData; plans: Plan[]; range: { from: string; to: string } } | null> {
  const range = planRange();
  const closet = await loadCloset();
  if (!closet) return null;
  if (DEMO) {
    // En demo, además de los días de muestra, unos cuantos más adelante para ver el mes con vida.
    const base = demoToday().plans;
    const ids = closet.outfits.map((o) => o.id);
    const extra: Plan[] = [9, 12, 16, 20].map((n, i) => ({
      day: isoDay(addDays(new Date(), n)), outfitId: ids[i % ids.length] ?? null,
      eventTitle: n === 12 ? "Cumpleaños de mamá" : null, eventKind: n === 12 ? "Cena" : null,
    }));
    return { closet, plans: [...base, ...extra], range };
  }
  const s = await loadSession();
  if (!s) return null;
  const { data, error } = await s.supabase
    .from("plans").select("day,outfit_id,event_title,event_kind")
    .gte("day", range.from).lte("day", range.to);
  if (error) console.error("[plan]", error);
  const plans: Plan[] = (data ?? []).map((p) => ({ day: p.day, outfitId: p.outfit_id, eventTitle: p.event_title, eventKind: p.event_kind }));
  return { closet, plans, range };
}
