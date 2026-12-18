import type { Outfit } from "@/lib/types";
import type { DayWx } from "@/lib/weather";

export function relativeDay(iso: string | null, today = new Date()): string {
  if (!iso) return "aún no";
  const [y, m, d] = iso.split("-").map(Number);
  const then = new Date(y!, m! - 1, d!);
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const n = Math.round((base.getTime() - then.getTime()) / 864e5);
  if (n <= 0) return "hoy";
  if (n === 1) return "ayer";
  if (n < 14) return `hace ${n} días`;
  if (n < 30) return `hace ${Math.round(n / 7)} semanas`;
  if (n < 60) return "hace un mes";
  return `hace ${Math.round(n / 30)} meses`;
}

export function parseDay(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!, 12);
}

/** Aviso breve si el clima de ese día no le queda al look. null si va bien. */
export function weatherWarning(outfit: Outfit, day: DayWx): string | null {
  const items = outfit.pieces.map((p) => p.item ?? p.wish).filter(Boolean);
  const warmth = outfit.pieces.reduce((s, p) => s + (p.item?.warmth ?? 3), 0) / Math.max(1, items.length);
  const hasOuter = outfit.pieces.some((p) => p.slot === "outer");
  if (day.wx === "snow") return "Con nieve, este look se queda corto";
  if (day.wx === "rain" && outfit.pieces.some((p) => p.slot === "shoes" && p.item?.fabric === "suede")) return "Lluvia: la gamuza sufre";
  if (day.hi <= 14 && (warmth < 3 || !hasOuter)) return "Puede quedarse corto para el frío";
  if (day.hi >= 28 && warmth >= 3.6) return "Quizá haga calor para tanta capa";
  if (day.wx === "rain") return "Lleva paraguas ese día";
  return null;
}
