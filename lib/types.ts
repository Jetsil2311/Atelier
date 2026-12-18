export type Category = "outer" | "top" | "bottom" | "dress" | "shoes" | "bag" | "accessory";
export type Fabric =
  | "denim" | "knit" | "nylon" | "wool" | "leather" | "cotton"
  | "linen" | "silk" | "suede" | "satin" | "corduroy";
export type Season = "spring" | "summer" | "autumn" | "winter";

export interface Item {
  id: string;
  category: Category;
  name: string;
  colorName: string;
  colorHex: string;
  fabric: Fabric;
  seasons: Season[];
  warmth: number;
  formality: number;
  photoUrl: string | null;
  /** La foto de estudio fue generada con IA (no solo recortada). */
  studioAi?: boolean;
  uses: number;
  lastWorn: string | null; // YYYY-MM-DD
}

export interface Wish {
  id: string;
  category: Category;
  name: string;
  colorName: string;
  colorHex: string;
  fabric: Fabric;
  seasons: Season[];
  warmth: number;
  formality: number;
  unlocks: number;
  note: string | null;
}

export interface Piece {
  slot: Category;
  item?: Item;
  wish?: Wish;
}

export interface Outfit {
  id: string;
  title: string;
  mood: string | null;
  occasion: string | null;
  why: string | null;
  paletteName: string | null;
  saved: boolean;
  pieces: Piece[];
  /** Foto del look en maniquí invisible, si ya se creó. */
  photoUrl?: string | null;
}

export interface Plan {
  day: string; // YYYY-MM-DD
  outfitId: string | null;
  eventTitle: string | null;
  /** Una de OCCASIONS, para sugerir el look del día. */
  eventKind: string | null;
}

export interface Prefs {
  accent: string; // 'auto' | key of ACCENTS
  neutral: boolean;
  theme: "auto" | "light" | "dark";
  locationName: string;
  latitude: number;
  longitude: number;
  bibleVersion: string;
}

export interface TodayData {
  demo: boolean;
  displayName: string;
  prefs: Prefs;
  outfits: Outfit[];
  plans: Plan[];
  savedVerseRefs: string[];
}

export const MOODS = ["Serena", "Elegante", "Alegre", "Cómoda"] as const;
export type Mood = (typeof MOODS)[number];

export const FABRIC_LABEL: Record<Fabric, string> = {
  denim: "Mezclilla", knit: "Punto", nylon: "Nylon", wool: "Lana", leather: "Piel",
  cotton: "Algodón", linen: "Lino", silk: "Seda", suede: "Gamuza", satin: "Satín", corduroy: "Pana",
};

export const DEFAULT_PREFS: Prefs = {
  accent: "auto",
  neutral: false,
  theme: "auto",
  locationName: "Tequixquiac",
  latitude: 19.9097,
  longitude: -99.1417,
  bibleVersion: "rvr1909",
};

export const CATEGORIES: Category[] = ["outer", "top", "dress", "bottom", "shoes", "bag", "accessory"];
export const FABRICS = Object.keys(FABRIC_LABEL) as Fabric[];
export const SEASONS: Season[] = ["spring", "summer", "autumn", "winter"];

export const CATEGORY_LABEL: Record<Category, string> = {
  outer: "Abrigos y chamarras", top: "Blusas y suéteres", dress: "Vestidos", bottom: "Pantalones y faldas",
  shoes: "Zapatos", bag: "Bolsos", accessory: "Accesorios",
};
export const CATEGORY_SHORT: Record<Category, string> = {
  outer: "Abrigo", top: "Parte de arriba", dress: "Vestido", bottom: "Parte de abajo",
  shoes: "Zapatos", bag: "Bolso", accessory: "Accesorio",
};
export const SEASON_LABEL: Record<Season, string> = {
  spring: "Primavera", summer: "Verano", autumn: "Otoño", winter: "Invierno",
};

/** Lo que la IA (o Andrea a mano) propone antes de guardar una prenda o deseo. */
export interface GarmentDraft {
  category: Category;
  name: string;
  colorName: string;
  colorHex: string;
  fabric: Fabric;
  seasons: Season[];
  warmth: number;
  formality: number;
}

export interface ClosetData {
  demo: boolean;
  closetId: string;
  items: Item[];
  wishes: Wish[];
  outfits: Outfit[];
  palettes: Palette[];
}

export interface PaletteColor { hex: string; name: string; fabric: Fabric }
export interface Palette {
  id: string;
  name: string;
  sourceItemId: string | null;
  colors: PaletteColor[];
}

export const OCCASIONS = ["Diario", "Trabajo", "Iglesia", "Cena", "Paseo", "Casa"] as const;

/** Un look por armar: una prenda (o deseo) por lugar. */
export interface OutfitInput {
  title: string;
  mood: string | null;
  occasion: string | null;
  why: string | null;
  paletteName: string | null;
  source: "manual" | "ai";
  saved: boolean;
  pieces: { slot: Category; itemId?: string; wishId?: string }[];
}

/** El clima resumido que acompaña una petición de sugerencia. */
export interface WxBrief { now: number; hi: number; lo: number; wx: "clear" | "cold" | "cloud" | "rain" | "snow"; rainProb: number }
