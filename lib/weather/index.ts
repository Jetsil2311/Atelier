// Clima real con Open-Meteo (sin API key) + lectura en lenguaje natural.
import type { Wx } from "@/lib/context";

export type WxIcon = "sun" | "cloud" | "rain" | "snow" | "flake" | "storm";

export interface DayWx { date: string; wx: Wx; icon: WxIcon; hi: number; lo: number; rainProb: number }
export interface Weather {
  source: "live" | "sample";
  now: number;
  wx: Wx;
  icon: WxIcon;
  cond: string;
  hi: number;
  lo: number;
  rainProb: number;
  wind: number;
  /** Temperatura de 6:00 a 22:00, una por hora. */
  curve: number[];
  nowIndex: number;
  advice: string;
  /** Frase corta sin números para el "porque" del look (termina en coma). */
  why: string;
  note: string;
  days: DayWx[];
  /** Pronóstico largo (hasta 16 días) para el Plan. */
  forecast: DayWx[];
}

const SNOW = [71, 73, 75, 77, 85, 86];
const STORM = [95, 96, 99];
const RAIN = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, ...STORM];
const CLOUD = [2, 3, 45, 48];

function baseWx(code: number): Wx {
  if (SNOW.includes(code)) return "snow";
  if (RAIN.includes(code)) return "rain";
  if (CLOUD.includes(code)) return "cloud";
  return "clear";
}
function iconOf(code: number, cold: boolean): WxIcon {
  if (SNOW.includes(code)) return "snow";
  if (STORM.includes(code)) return "storm";
  if (RAIN.includes(code)) return "rain";
  if (CLOUD.includes(code)) return "cloud";
  return cold ? "flake" : "sun";
}

function condition(code: number, wx: Wx, now: number, hi: number): string {
  if (STORM.includes(code)) return "Tormenta";
  if ([51, 53, 55, 56, 57].includes(code)) return "Llovizna";
  if (wx === "rain") return [65, 67, 82].includes(code) ? "Lluvia fuerte" : "Lluvia ligera";
  if (wx === "snow") return "Nieve ligera";
  if (wx === "cold") return "Frío de invierno";
  if ([45, 48].includes(code)) return "Neblina";
  const feel = hi >= 29 ? "caluroso" : now <= 12 ? "fresco" : hi >= 24 ? "templado" : "agradable";
  return wx === "cloud" ? `Nublado y ${feel}` : code === 0 ? `Despejado y ${feel}` : `Soleado y ${feel}`;
}

function advise(w: { curve: number[]; hi: number; lo: number; rainProb: number; wind: number; rainFrom: number | null; wx: Wx }): string {
  const out: string[] = [];
  const morning = w.curve[1] ?? w.lo;
  if (w.wx === "snow") out.push("Nieve todo el día. Calzado con suela firme, guantes y todo lo que abrigue.");
  else if (w.rainProb >= 50) {
    const when = w.rainFrom === null ? "" : w.rainFrom < 12 ? " desde la mañana" : w.rainFrom < 15 ? " desde el mediodía" : w.rainFrom < 19 ? " por la tarde" : " por la noche";
    out.push(`Lluvia probable${when}. Lleva paraguas y calzado cerrado.`);
  }
  if (w.hi - morning >= 9) out.push("Amanece frío y la tarde se calienta. Lleva una capa que puedas quitar.");
  else if (w.hi <= 15) out.push("Frío de principio a fin. Abrígate en capas y guarda una bufanda en el bolso.");
  else if (w.hi >= 29) out.push("Tarde calurosa: telas ligeras y colores claros.");
  else if (out.length === 0) out.push("Un día amable. Una capa ligera basta.");
  if (w.wind >= 25 && out.length < 2) out.push("Hay viento: mejor algo que no se vuele.");
  return out.slice(0, 2).join(" ");
}

function whyClause(w: { wx: Wx; hi: number; lo: number; curve: number[] }): string {
  const morning = w.curve[1] ?? w.lo;
  if (w.wx === "snow") return "está nevando,";
  if (w.wx === "rain") return "va a llover,";
  if (w.wx === "cold" || w.hi <= 15) return "hace frío de verdad,";
  if (w.hi - morning >= 9) return "amanece fresco y la tarde se calienta,";
  if (w.wx === "cloud") return "el cielo está gris,";
  if (w.hi >= 29) return "hace calor,";
  return "el día viene templado,";
}

const NOTES: Record<Wx, string> = {
  clear: "",
  cold: "Con este frío, una bufanda suave y calcetas gruesas hacen la diferencia.",
  cloud: "Con el cielo cubierto, una bufanda ligera completa el look.",
  rain: "Hoy conviene calzado cerrado y un paraguas en el bolso.",
  snow: "Con nieve, mejor botas y una capa exterior que aguante la humedad.",
};

function classify(code: number, hi: number): Wx {
  const b = baseWx(code);
  if (b === "clear" && hi <= 18) return "cold";
  return b;
}

interface OpenMeteo {
  current: { time: string; temperature_2m: number; weather_code: number; wind_speed_10m: number };
  hourly: { time: string[]; temperature_2m: number[]; precipitation_probability: number[] };
  daily: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: number[] };
}

export async function getWeather(lat: number, lon: number): Promise<Weather> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&current=temperature_2m,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,precipitation_probability` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
    `&timezone=auto&forecast_days=16&wind_speed_unit=kmh`;
  try {
    const res = await fetch(url, { next: { revalidate: 900 }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    return fromOpenMeteo((await res.json()) as OpenMeteo);
  } catch (e) {
    console.error("[clima]", e);
    return sampleWeather("cold");
  }
}

function fromOpenMeteo(d: OpenMeteo): Weather {
  const today = d.current.time.slice(0, 10);
  const curve: number[] = [];
  const rainByHour: number[] = [];
  for (let h = 6; h <= 22; h++) {
    const i = d.hourly.time.indexOf(`${today}T${String(h).padStart(2, "0")}:00`);
    curve.push(Math.round(i >= 0 ? d.hourly.temperature_2m[i]! : d.current.temperature_2m));
    rainByHour.push(i >= 0 ? d.hourly.precipitation_probability[i] ?? 0 : 0);
  }
  const nowHour = Number(d.current.time.slice(11, 13));
  const nowIndex = Math.max(0, Math.min(16, nowHour - 6));
  const firstRain = rainByHour.findIndex((p, i) => i >= nowIndex && p >= 50);
  const hi = Math.round(d.daily.temperature_2m_max[0]!);
  const lo = Math.round(d.daily.temperature_2m_min[0]!);
  const code = d.current.weather_code;
  const dayCode = d.daily.weather_code[0] ?? code;
  // El día manda sobre el instante: si el pronóstico trae lluvia o nieve, se nota en todo el día.
  const wx = classify(RAIN.includes(dayCode) || SNOW.includes(dayCode) ? dayCode : code, hi);
  const rainProb = d.daily.precipitation_probability_max[0] ?? 0;
  const wind = Math.round(d.current.wind_speed_10m);
  const now = Math.round(d.current.temperature_2m);
  const forecast: DayWx[] = d.daily.time.map((date, i) => {
    const c = d.daily.weather_code[i]!, dhi = Math.round(d.daily.temperature_2m_max[i]!);
    return { date, wx: classify(c, dhi), icon: iconOf(c, dhi <= 18), hi: dhi, lo: Math.round(d.daily.temperature_2m_min[i]!), rainProb: d.daily.precipitation_probability_max[i] ?? 0 };
  });
  const days = forecast.slice(0, 7);
  const base = { curve, hi, lo, rainProb, wind, wx, rainFrom: firstRain >= 0 ? firstRain + 6 : null };
  return {
    source: "live", now, wx, icon: iconOf(code, wx === "cold"), cond: condition(code, wx, now, hi),
    hi, lo, rainProb, wind, curve, nowIndex,
    advice: advise(base), why: whyClause(base), note: NOTES[wx], days, forecast,
  };
}

// Climas de muestra: respaldo sin conexión y vista previa de Ajustes.
const SAMPLE: Record<Wx, { now: number; code: number; hi: number; lo: number; rain: number; wind: number; curve: number[] }> = {
  clear: { now: 12, code: 0, hi: 24, lo: 8, rain: 5, wind: 12, curve: [8, 8, 9, 12, 16, 20, 23, 24, 24, 22, 19, 16, 14, 12, 11, 10, 9] },
  cold: { now: 7, code: 0, hi: 17, lo: 4, rain: 5, wind: 10, curve: [4, 4, 5, 7, 10, 13, 16, 17, 17, 15, 12, 10, 8, 7, 6, 5, 4] },
  cloud: { now: 10, code: 3, hi: 19, lo: 9, rain: 20, wind: 15, curve: [9, 9, 10, 11, 13, 15, 17, 18, 19, 18, 17, 15, 14, 13, 12, 11, 10] },
  rain: { now: 11, code: 61, hi: 17, lo: 10, rain: 80, wind: 18, curve: [10, 10, 11, 12, 13, 14, 15, 16, 17, 16, 15, 14, 13, 12, 12, 11, 11] },
  snow: { now: -1, code: 73, hi: 2, lo: -4, rain: 60, wind: 14, curve: [-4, -4, -3, -2, -1, 0, 1, 2, 2, 1, 0, -1, -2, -3, -3, -4, -4] },
};

export function sampleWeather(wx: Wx, days?: DayWx[], forecast?: DayWx[]): Weather {
  const s = SAMPLE[wx];
  const base = { curve: s.curve, hi: s.hi, lo: s.lo, rainProb: s.rain, wind: s.wind, wx, rainFrom: wx === "rain" ? 12 : null };
  return {
    source: "sample", now: s.now, wx, icon: iconOf(s.code, wx === "cold"), cond: condition(s.code, wx, s.now, s.hi),
    hi: s.hi, lo: s.lo, rainProb: s.rain, wind: s.wind, curve: s.curve, nowIndex: 1,
    advice: advise(base), why: whyClause(base), note: NOTES[wx],
    days: days ?? sampleDays(7),
    forecast: forecast ?? sampleDays(16),
  };
}

function sampleDays(n: number): DayWx[] {
  const pattern: [Wx, WxIcon, number, number][] = [
    ["clear", "sun", 24, 8], ["clear", "sun", 25, 9], ["cloud", "cloud", 21, 9], ["clear", "sun", 23, 7],
    ["cloud", "cloud", 19, 8], ["clear", "sun", 24, 8], ["rain", "rain", 17, 10],
  ];
  const t = new Date();
  return Array.from({ length: n }, (_, i) => {
    const [wx, icon, hi, lo] = pattern[i % pattern.length]!;
    const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + i);
    const p = (n: number) => String(n).padStart(2, "0");
    return { date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, wx, icon, hi, lo, rainProb: wx === "rain" ? 70 : 10 };
  });
}

/** Frase corta para el "porque" de un look planeado (en futuro, termina en coma). */
export function dayWhy(d: DayWx): string {
  if (d.wx === "snow") return "va a nevar,";
  if (d.wx === "rain") return "va a llover,";
  if (d.wx === "cold" || d.hi <= 15) return "hará frío de verdad,";
  if (d.hi - d.lo >= 14) return "amanecerá fresco y la tarde se calienta,";
  if (d.wx === "cloud") return "el cielo estará gris,";
  if (d.hi >= 29) return "hará calor,";
  return "el día vendrá templado,";
}

/** Un nombre corto para el clima del día. */
export function dayCond(d: DayWx): string {
  if (d.icon === "storm") return "Tormenta";
  if (d.wx === "snow") return "Nieve";
  if (d.wx === "rain") return "Lluvia";
  if (d.wx === "cloud") return "Nublado";
  if (d.wx === "cold") return "Frío";
  return d.hi >= 29 ? "Caluroso" : "Despejado";
}
