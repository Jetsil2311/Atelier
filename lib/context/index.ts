// Contexto del día: estación, fiesta, hora del día, saludo y cuenta regresiva.
import type { Season } from "@/lib/types";

export type Phase = "dawn" | "day" | "dusk" | "night";
export type EventKey = "navidad" | "nochebuena" | "anio" | "valentin" | "patrias" | "muertos";
export type Wx = "clear" | "cold" | "cloud" | "rain" | "snow";

export interface DayContext {
  date: Date;
  hour: number;
  season: Season;
  event: EventKey | null;
  phase: Phase;
}

export const MONTHS = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
export const WEEKDAYS = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
export const WEEKDAYS_SHORT = ["dom","lun","mar","mié","jue","vie","sáb"];

// Fechas de muestra para la vista previa de Ajustes.
export const PREVIEW_DATES: Record<string, { label: string; md: [number, number] }> = {
  navidad: { label: "Navidad", md: [11, 17] },
  nochebuena: { label: "Nochebuena", md: [11, 24] },
  anio: { label: "Año nuevo", md: [11, 31] },
  otono: { label: "Otoño", md: [9, 12] },
  muertos: { label: "Muertos", md: [9, 30] },
  patrias: { label: "Patrias", md: [8, 14] },
  valentin: { label: "San Valentín", md: [1, 13] },
  primavera: { label: "Primavera", md: [3, 10] },
  verano: { label: "Verano", md: [6, 15] },
};
export const PREVIEW_HOURS: Record<Phase, { label: string; h: number }> = {
  dawn: { label: "Mañana", h: 7 },
  day: { label: "Tarde", h: 13 },
  dusk: { label: "Atardecer", h: 18.5 },
  night: { label: "Noche", h: 22 },
};

export function seasonOf(month: number): Season {
  return month === 11 || month <= 1 ? "winter" : month <= 4 ? "spring" : month <= 7 ? "summer" : "autumn";
}

export function eventOf(d: Date): EventKey | null {
  const m = d.getMonth(), n = d.getDate();
  if (m === 11 && (n === 24 || n === 25)) return "nochebuena";
  if ((m === 11 && n >= 30) || (m === 0 && n <= 1)) return "anio";
  if (m === 11 || (m === 0 && n <= 6)) return "navidad";
  if (m === 1 && n >= 10 && n <= 14) return "valentin";
  if (m === 8 && n >= 10 && n <= 16) return "patrias";
  if ((m === 9 && n >= 25) || (m === 10 && n <= 2)) return "muertos";
  return null;
}

export function phaseOf(h: number): Phase {
  return h >= 5 && h < 8 ? "dawn" : h >= 8 && h < 17 ? "day" : h >= 17 && h < 20 ? "dusk" : "night";
}

export function greeting(h: number): string {
  return h >= 5 && h < 12 ? "Buenos días" : h >= 12 && h < 19 ? "Buenas tardes" : "Buenas noches";
}

export function dateLine(d: Date): string {
  return `${WEEKDAYS[d.getDay()]} · ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}

function daysTo(d: Date, m: number, n: number): number {
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const g = new Date(d.getFullYear(), m, n);
  return Math.round((g.getTime() - t.getTime()) / 864e5);
}

const plural = (k: number, one: string, many: string) => (k === 1 ? one : many.replace("#", String(k)));

export function eventLine(d: Date, ev: EventKey | null, season: Season): string {
  const m = d.getMonth(), n = d.getDate();
  let k: number;
  switch (ev) {
    case "nochebuena":
      return n === 24 ? "Hoy es Nochebuena" : "Feliz Navidad";
    case "anio":
      return m === 0 ? "Feliz año nuevo" : n === 31 ? "Último día del año" : "Mañana cerramos el año";
    case "navidad":
      if (m === 0) {
        k = daysTo(d, 0, 6);
        return k === 0 ? "Hoy es Día de Reyes" : plural(k, "Mañana es Día de Reyes", "Faltan # días para Reyes");
      }
      if (n >= 26) return "Seguimos en Navidad";
      k = daysTo(d, 11, 25);
      return (n >= 16 ? "Posadas · " : "") + plural(k, "mañana es Navidad", "faltan # días para Navidad");
    case "muertos":
      k = daysTo(d, 10, 2);
      return k === 0 ? "Hoy es Día de Muertos" : plural(k, "Mañana es Día de Muertos", "Faltan # días para el Día de Muertos");
    case "patrias":
      k = daysTo(d, 8, 15);
      return k === 0 ? "Esta noche es el Grito" : k < 0 ? "¡Viva México!" : plural(k, "Mañana es el Grito", "Faltan # días para el 15 de septiembre");
    case "valentin":
      k = daysTo(d, 1, 14);
      return k === 0 ? "Feliz Día del Amor y la Amistad" : plural(k, "Mañana es 14 de febrero", "Faltan # días para el 14 de febrero");
  }
  // Sin fiesta en curso: cuenta regresiva a la próxima si está cerca (≤ 21 días).
  const upcoming: [number, number, string][] = [
    [1, 14, "el 14 de febrero"], [8, 15, "el 15 de septiembre"], [10, 2, "el Día de Muertos"], [11, 25, "Navidad"],
  ];
  for (const [um, un, name] of upcoming) {
    k = daysTo(d, um, un);
    if (k > 0 && k <= 21) return plural(k, `Mañana es ${name}`, `Faltan # días para ${name}`);
  }
  return {
    autumn: "Otoño: hojas y chocolate caliente",
    winter: "Invierno: capas y cosas suaves",
    spring: "Primavera: flores y colores claros",
    summer: "Verano: luz y telas ligeras",
  }[season];
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Fecha local YYYY-MM-DD (sin desfase UTC). */
export function isoDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
