// Versículo del día según el contexto. La versión es intercambiable:
// agrega un proveedor a VERSIONS cuando haya licencia (NTV, RVR 1960).
import type { DayContext, Wx } from "@/lib/context";
import { RVR1909, type VerseEntry, type VerseTag } from "./rvr1909";

export interface Verse { ref: string; text: string; version: string; versionLabel: string; why: string }

export interface BibleVersion { id: string; label: string; available: boolean; note?: string; entries?: VerseEntry[] }

export const VERSIONS: BibleVersion[] = [
  { id: "rvr1909", label: "RVR 1909", available: true, entries: RVR1909 },
  { id: "rvr1960", label: "RVR 1960", available: false, note: "Requiere licencia de las Sociedades Bíblicas Unidas." },
  { id: "ntv", label: "NTV", available: false, note: "Requiere licencia de Tyndale." },
];

const WHY: Partial<Record<VerseTag, string>> = {
  navidad: "Elegido para estos días de Navidad.",
  anio: "Elegido para cerrar y empezar el año.",
  valentin: "Elegido para el Día del Amor y la Amistad.",
  patrias: "Elegido para las fiestas patrias.",
  muertos: "Elegido para estos días de recordar.",
  rain: "Elegido para un día de lluvia.",
  snow: "Elegido para un día de nieve.",
  cold: "Elegido para un día frío: abrigada por dentro y por fuera.",
  cloud: "Elegido para un día gris.",
  sun: "Elegido para un día de sol.",
  autumn: "Elegido para el otoño: todo tiene su sazón.",
  winter: "Elegido para el invierno.",
  spring: "Elegido para la primavera.",
  summer: "Elegido para el verano.",
  morning: "Elegido para empezar la mañana.",
  night: "Elegido para cerrar el día en paz.",
  vestir: "Elegido para hoy: un día para vestirte con calma.",
};

function dayNumber(d: Date): number {
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5);
}

export function verseOfDay(ctx: DayContext, wx: Wx, versionId = "rvr1909"): Verse {
  const version = VERSIONS.find((v) => v.id === versionId && v.available) ?? VERSIONS[0]!;
  const entries = version.entries!;
  const ev = ctx.event === "nochebuena" ? "navidad" : ctx.event;
  // Orden de prioridad: fiesta → clima notable → hora → estación → vestir.
  const order: VerseTag[] = [];
  if (ev) order.push(ev);
  if (wx === "rain" || wx === "snow" || wx === "cold" || wx === "cloud") order.push(wx);
  if (ctx.phase === "night") order.push("night");
  if (wx === "clear" && ctx.phase !== "night") order.push("sun");
  order.push(ctx.season, "vestir");
  const seed = dayNumber(ctx.date);
  for (const tag of order) {
    const pool = entries.filter((e) => e.tags.includes(tag));
    if (pool.length) {
      const e = pool[seed % pool.length]!;
      return { ref: e.ref, text: e.text, version: version.id, versionLabel: version.label, why: WHY[tag] ?? WHY.vestir! };
    }
  }
  const e = entries[0]!;
  return { ref: e.ref, text: e.text, version: version.id, versionLabel: version.label, why: WHY.vestir! };
}
