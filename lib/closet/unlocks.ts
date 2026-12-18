import type { Category, Item, Season } from "@/lib/types";

interface Like { category: Category; formality: number; seasons: Season[] }

const fits = (a: Like, b: Like) =>
  Math.abs(a.formality - b.formality) <= 1 &&
  (a.seasons.length === 0 || b.seasons.length === 0 || a.seasons.some((s) => b.seasons.includes(s)));
const all = (...xs: Like[]) => xs.every((a, i) => xs.slice(i + 1).every((b) => fits(a, b)));

/**
 * Cuántos looks nuevos se podrían armar con esta pieza y lo que ya hay en el clóset.
 * Un look es: arriba + abajo + zapatos, o vestido + zapatos. Abrigos, bolsos y accesorios se suman a arriba + abajo.
 * Dos piezas combinan si su formalidad difiere a lo más en 1 y comparten temporada.
 */
export function countUnlocks(w: Like, items: Item[]): number {
  const by = (c: Category) => items.filter((i) => i.category === c);
  const tops = by("top"), bottoms = by("bottom"), shoes = by("shoes"), dresses = by("dress");
  let n = 0;
  switch (w.category) {
    case "top":
      for (const b of bottoms) for (const s of shoes) if (all(w, b, s)) n++;
      break;
    case "bottom":
      for (const t of tops) for (const s of shoes) if (all(w, t, s)) n++;
      break;
    case "dress":
      for (const s of shoes) if (all(w, s)) n++;
      break;
    case "shoes":
      for (const t of tops) for (const b of bottoms) if (all(w, t, b)) n++;
      for (const d of dresses) if (all(w, d)) n++;
      break;
    default:
      for (const t of tops) for (const b of bottoms) if (all(w, t, b)) n++;
      for (const d of dresses) if (all(w, d)) n++;
  }
  return n;
}
