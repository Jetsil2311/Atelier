// Utilidades de color para combinar prendas. Sin dependencias: corre en el teléfono y en el servidor.

export interface Hsl { h: number; s: number; l: number }

export function hexToHsl(hex: string): Hsl {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}

export function hslToHex({ h, s, l }: Hsl): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return "#" + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}

/** Neutro: grises, cremas, negros, camel apagado, mezclilla muy lavada. Combinan con todo. */
export function isNeutral(hex: string): boolean {
  const { s, l } = hexToHsl(hex);
  return s < 0.2 || l < 0.16 || l > 0.9 || (s < 0.32 && (l < 0.3 || l > 0.78));
}

export const hueGap = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

/** Distancia perceptual aproximada (0 iguales, ~1 opuestos). */
export function colorDistance(a: string, b: string): number {
  const x = hexToHsl(a), y = hexToHsl(b);
  const chroma = Math.min(x.s, y.s);
  return Math.min(1, (hueGap(x.h, y.h) / 180) * chroma * 1.2 + Math.abs(x.l - y.l) * 0.9 + Math.abs(x.s - y.s) * 0.5);
}

/** Qué tan bien conviven dos colores en un mismo look: 1 muy bien, 0 chocan. */
export function pairHarmony(a: string, b: string): number {
  if (isNeutral(a) || isNeutral(b)) return 1;
  const x = hexToHsl(a), y = hexToHsl(b), gap = hueGap(x.h, y.h);
  if (gap <= 35) return 0.95; // análogos
  if (gap >= 150) return Math.min(x.s, y.s) < 0.4 ? 0.85 : 0.45; // complementarios: mejor si uno es apagado
  if (gap <= 60) return 0.75;
  return Math.min(x.s, y.s) < 0.3 ? 0.65 : 0.35;
}

/** Cálido o frío, para el "porque". */
export function temperature(hex: string): "cálido" | "frío" | "neutro" {
  const { h, s } = hexToHsl(hex);
  if (s < 0.12) return "neutro";
  return h < 75 || h >= 330 ? "cálido" : h >= 160 && h < 290 ? "frío" : "neutro";
}

/** Nombre del color en español a partir del hex, para paletas que se generan solas. */
export function nameColor(hex: string): string {
  const { h, s, l } = hexToHsl(hex);
  if (l < 0.14) return "negro";
  if (s < 0.1) return l > 0.88 ? "blanco" : l > 0.7 ? "gris perla" : l > 0.4 ? "gris" : "carbón";
  if (s < 0.28 && l > 0.78) return h < 60 ? "crema" : "marfil";
  if (h < 15 || h >= 345) return l > 0.75 ? "rosa palo" : l < 0.35 ? "vino" : "rojo";
  if (h < 40) return l > 0.72 ? "durazno" : l < 0.32 ? "café" : s < 0.45 ? "camel" : "terracota";
  if (h < 60) return l > 0.75 ? "mantequilla" : l < 0.35 ? "café" : s < 0.4 ? "arena" : "mostaza";
  if (h < 90) return s < 0.35 ? "oliva" : "verde limón";
  if (h < 160) return l < 0.3 ? "verde bosque" : s < 0.3 ? "salvia" : "verde";
  if (h < 200) return s < 0.3 ? "verde agua" : "turquesa";
  if (h < 230) return l < 0.3 ? "azul marino" : s < 0.35 ? "pizarra" : l > 0.7 ? "cielo" : "azul";
  if (h < 275) return l < 0.3 ? "azul marino" : l > 0.72 ? "lavanda" : "índigo";
  if (h < 320) return l > 0.7 ? "lila" : "ciruela";
  return l > 0.72 ? "rosa" : "frambuesa";
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Familias de color para filtrar el clóset: pocas y fáciles de reconocer. */
export const COLOR_FAMILIES = [
  { key: "neutros", label: "Neutros", hex: "#BDB7AF" },
  { key: "tierra", label: "Tierra", hex: "#9A6B48" },
  { key: "rojos", label: "Rojos", hex: "#A8424A" },
  { key: "rosas", label: "Rosas", hex: "#DDA9B2" },
  { key: "amarillos", label: "Amarillos", hex: "#E3C66A" },
  { key: "verdes", label: "Verdes", hex: "#7D8F68" },
  { key: "azules", label: "Azules", hex: "#5F7FA6" },
  { key: "morados", label: "Morados", hex: "#8B6A9A" },
] as const;
export type ColorFamily = (typeof COLOR_FAMILIES)[number]["key"];

export function colorFamily(hex: string): ColorFamily {
  const n = nameColor(hex);
  if (["negro", "blanco", "gris perla", "gris", "carbón", "crema", "marfil"].includes(n)) return "neutros";
  if (["café", "camel", "terracota", "arena", "oliva"].includes(n)) return "tierra";
  if (["rojo", "vino", "frambuesa"].includes(n)) return "rojos";
  if (["rosa", "rosa palo", "durazno"].includes(n)) return "rosas";
  if (["mantequilla", "mostaza", "verde limón"].includes(n)) return "amarillos";
  if (["verde", "verde bosque", "salvia", "verde agua"].includes(n)) return "verdes";
  if (["azul", "azul marino", "pizarra", "cielo", "turquesa", "índigo"].includes(n)) return "azules";
  return "morados";
}
