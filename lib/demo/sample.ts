// Datos de ejemplo: fuente única para el seed de Supabase (scripts/gen-seed.ts) y el modo demo.
// Sin sintaxis exclusiva de TS para que Node lo pueda ejecutar directo.
import type { Category, Fabric, Season } from "../types.ts";

export const CLOSET_ID = "c1053700-0000-4000-8000-000000000001";

const id = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`;

export interface SampleItem {
  id: string;
  category: Category;
  name: string;
  colorName: string;
  colorHex: string;
  fabric: Fabric;
  seasons: Season[];
  warmth: number;
  formality: number;
  uses: number;
  lastDaysAgo: number;
}

const ALL: Season[] = ["spring", "summer", "autumn", "winter"];
const COOL: Season[] = ["autumn", "winter"];
const MILD: Season[] = ["spring", "autumn", "winter"];

export const SAMPLE_ITEMS: SampleItem[] = [
  { id: id("1a000000", 1), category: "outer", name: "Chamarra de mezclilla pizarra", colorName: "Pizarra", colorHex: "#6E8398", fabric: "denim", seasons: MILD, warmth: 3, formality: 2, uses: 6, lastDaysAgo: 9 },
  { id: id("1a000000", 2), category: "top", name: "Suéter de punto crema", colorName: "Crema", colorHex: "#E9E0CE", fabric: "knit", seasons: COOL, warmth: 4, formality: 3, uses: 11, lastDaysAgo: 4 },
  { id: id("1a000000", 3), category: "bottom", name: "Pantalón ancho de nylon oliva", colorName: "Oliva", colorHex: "#7B7A52", fabric: "nylon", seasons: ALL, warmth: 2, formality: 2, uses: 5, lastDaysAgo: 14 },
  { id: id("1a000000", 4), category: "shoes", name: "Mocasines de piel café", colorName: "Café", colorHex: "#6A4936", fabric: "leather", seasons: ALL, warmth: 3, formality: 3, uses: 14, lastDaysAgo: 6 },
  { id: id("1a000000", 5), category: "outer", name: "Saco de lana camel", colorName: "Camel", colorHex: "#B79A76", fabric: "wool", seasons: COOL, warmth: 4, formality: 5, uses: 8, lastDaysAgo: 21 },
  { id: id("1a000000", 6), category: "top", name: "Suéter de punto rosa palo", colorName: "Rosa palo", colorHex: "#DDBFB9", fabric: "knit", seasons: MILD, warmth: 3, formality: 3, uses: 7, lastDaysAgo: 10 },
  { id: id("1a000000", 7), category: "bottom", name: "Pantalón ancho carbón", colorName: "Carbón", colorHex: "#2F2E30", fabric: "nylon", seasons: ALL, warmth: 2, formality: 4, uses: 9, lastDaysAgo: 5 },
  { id: id("1a000000", 8), category: "shoes", name: "Mocasines de charol negro", colorName: "Negro", colorHex: "#1F1D1E", fabric: "leather", seasons: ALL, warmth: 3, formality: 5, uses: 12, lastDaysAgo: 7 },
  { id: id("1a000000", 9), category: "bag", name: "Bolso de piel marfil", colorName: "Marfil", colorHex: "#E7DFCF", fabric: "leather", seasons: ALL, warmth: 3, formality: 4, uses: 10, lastDaysAgo: 7 },
  { id: id("1a000000", 10), category: "outer", name: "Chamarra de mezclilla clara", colorName: "Azul cielo", colorHex: "#9DB4CB", fabric: "denim", seasons: ["spring", "summer", "autumn"], warmth: 2, formality: 2, uses: 4, lastDaysAgo: 30 },
  { id: id("1a000000", 11), category: "bottom", name: "Pantalón ancho crudo", colorName: "Crudo", colorHex: "#EDE8DD", fabric: "cotton", seasons: ["spring", "summer"], warmth: 2, formality: 3, uses: 6, lastDaysAgo: 14 },
  { id: id("1a000000", 12), category: "shoes", name: "Mocasines de piel arena", colorName: "Arena", colorHex: "#B98B5F", fabric: "leather", seasons: ALL, warmth: 3, formality: 3, uses: 8, lastDaysAgo: 5 },
  { id: id("1a000000", 13), category: "bag", name: "Bolso de piel salvia", colorName: "Salvia", colorHex: "#8CA58D", fabric: "leather", seasons: ["spring", "summer"], warmth: 3, formality: 3, uses: 3, lastDaysAgo: 21 },
  { id: id("1a000000", 14), category: "outer", name: "Chamarra de nylon verde militar", colorName: "Verde militar", colorHex: "#6B7355", fabric: "nylon", seasons: MILD, warmth: 3, formality: 1, uses: 13, lastDaysAgo: 3 },
  { id: id("1a000000", 15), category: "top", name: "Suéter de punto gris jaspe", colorName: "Gris jaspe", colorHex: "#BDB8B1", fabric: "knit", seasons: COOL, warmth: 4, formality: 2, uses: 15, lastDaysAgo: 1 },
  { id: id("1a000000", 16), category: "bottom", name: "Pantalón de mezclilla oscura", colorName: "Índigo", colorHex: "#3F4D66", fabric: "denim", seasons: ALL, warmth: 3, formality: 2, uses: 21, lastDaysAgo: 2 },
  { id: id("1a000000", 17), category: "shoes", name: "Tenis de piel blancos", colorName: "Blanco", colorHex: "#EDEAE4", fabric: "leather", seasons: ALL, warmth: 2, formality: 1, uses: 18, lastDaysAgo: 4 },
  { id: id("1a000000", 18), category: "bag", name: "Bolso cruzado café", colorName: "Café", colorHex: "#5E4636", fabric: "leather", seasons: ALL, warmth: 3, formality: 2, uses: 16, lastDaysAgo: 3 },
];

export interface SampleWish {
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

export const SAMPLE_WISHES: SampleWish[] = [
  { id: id("2b000000", 1), category: "bag", name: "Bolso de piel caramelo", colorName: "Caramelo", colorHex: "#B27B49", fabric: "leather", seasons: ALL, warmth: 3, formality: 3, unlocks: 7, note: "Va con casi todo lo café y la mezclilla." },
  { id: id("2b000000", 2), category: "top", name: "Suéter de punto mantequilla", colorName: "Mantequilla", colorHex: "#EBD58F", fabric: "knit", seasons: ["autumn", "winter", "spring"], warmth: 4, formality: 2, unlocks: 9, note: "Un color de luz para los días grises." },
  { id: id("2b000000", 3), category: "bottom", name: "Pantalón de mezclilla gris", colorName: "Gris", colorHex: "#8C8C8E", fabric: "denim", seasons: ["autumn", "winter", "spring"], warmth: 3, formality: 2, unlocks: 6, note: null },
];

export interface SampleOutfit {
  id: string;
  title: string;
  mood: string;
  occasion: string | null;
  why: string;
  paletteName: string;
  pieces: Partial<Record<Category, { item?: string; wish?: string }>>;
}

const I = (n: number) => ({ item: id("1a000000", n) });
const W = (n: number) => ({ wish: id("2b000000", n) });

export const SAMPLE_OUTFITS: SampleOutfit[] = [
  {
    id: id("3c000000", 1), title: "Capas suaves en mezclilla y oliva", mood: "Serena", occasion: null, paletteName: "Otoño sereno",
    why: "armé capas fáciles de poner y quitar. La mezclilla pizarra y el oliva comparten un fondo frío, y el crema suaviza el contraste.",
    pieces: { outer: I(1), top: I(2), bottom: I(3), shoes: I(4), bag: W(1) },
  },
  {
    id: id("3c000000", 2), title: "Camel y rosa palo, sin prisa", mood: "Elegante", occasion: "Iglesia", paletteName: "Sobria y luminosa",
    why: "el camel da estructura, el rosa palo lo vuelve suave y el negro del pantalón alarga la línea. Todo en tonos que ya combinan entre sí.",
    pieces: { outer: I(5), top: I(6), bottom: I(7), shoes: I(8), bag: I(9) },
  },
  {
    id: id("3c000000", 3), title: "Mezclilla clara y mantequilla", mood: "Alegre", occasion: null, paletteName: "Mañana de sol",
    why: "y aun así el día pide un poco de luz. La mezclilla clara y el amarillo mantequilla son vecinos cálidos, y el pantalón crudo deja que el color respire.",
    pieces: { outer: I(10), top: W(2), bottom: I(11), shoes: I(12), bag: I(13) },
  },
  {
    id: id("3c000000", 4), title: "Utilitario suave, todo fácil", mood: "Cómoda", occasion: null, paletteName: "Día sin esfuerzo",
    why: "así que elegí piezas que se mueven contigo: la chamarra ligera de nylon, un suéter gris que va con todo y mezclilla oscura para sostener el look sin pensar.",
    pieces: { outer: I(14), top: I(15), bottom: I(16), shoes: I(17), bag: I(18) },
  },
  {
    id: id("3c000000", 5), title: "Domingo en camel y crema", mood: "Elegante", occasion: "Cena", paletteName: "Luz de vela",
    why: "el camel y el crema hablan el mismo idioma cálido, y la mezclilla oscura le quita solemnidad sin perder lo arreglado.",
    pieces: { outer: I(5), top: I(2), bottom: I(16), shoes: I(8), bag: I(9) },
  },
  {
    id: id("3c000000", 6), title: "Gris, carbón y un toque de cielo", mood: "Serena", occasion: null, paletteName: "Neblina",
    why: "y para eso nada mejor que grises tranquilos. La mezclilla clara pone un poco de aire sobre el carbón.",
    pieces: { outer: I(10), top: I(15), bottom: I(7), shoes: I(17), bag: I(18) },
  },
];

export const SAMPLE_PLANS: { offset: number; outfitId: string | null; eventTitle: string | null }[] = [
  { offset: 1, outfitId: id("3c000000", 3), eventTitle: null },
  { offset: 2, outfitId: id("3c000000", 5), eventTitle: "Cena" },
  { offset: 3, outfitId: id("3c000000", 2), eventTitle: "Iglesia" },
  { offset: 5, outfitId: id("3c000000", 4), eventTitle: null },
];

export const SAMPLE_PALETTES = [
  { id: id("4d000000", 1), name: "Otoño sereno", colors: [["#6E8398", "Pizarra", "denim"], ["#E9E0CE", "Crema", "knit"], ["#7B7A52", "Oliva", "nylon"], ["#6A4936", "Café", "leather"]] },
  { id: id("4d000000", 2), name: "Sobria y luminosa", colors: [["#B79A76", "Camel", "wool"], ["#DDBFB9", "Rosa palo", "knit"], ["#2F2E30", "Carbón", "nylon"], ["#E7DFCF", "Marfil", "leather"]] },
] as const;
