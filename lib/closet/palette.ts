// Paleta sugerida a partir de una prenda: el color de la prenda, tonos del clóset que le van y, si faltan, tonos que los completan.
import type { Category, Fabric, Item, PaletteColor } from "@/lib/types";
import { cap, colorDistance, hexToHsl, hslToHex, hueGap, isNeutral, nameColor, pairHarmony } from "./color";

const SUGGESTED_FABRIC: Record<Category, Fabric> = {
  outer: "wool", top: "knit", dress: "cotton", bottom: "denim", shoes: "leather", bag: "leather", accessory: "silk",
};

export interface PaletteDraft { name: string; colors: PaletteColor[] }

/** Cuatro colores con su tela: la prenda, dos o tres del clóset que combinan, y un neutro si hace falta. */
export function paletteFromItem(base: Item, items: Item[]): PaletteDraft {
  const b = hexToHsl(base.colorHex);
  const picked: PaletteColor[] = [{ hex: base.colorHex.toUpperCase(), name: base.colorName.toLowerCase(), fabric: base.fabric }];
  const usedCats = new Set<Category>([base.category]);

  const scored = items
    .filter((i) => i.id !== base.id)
    .map((i) => {
      let s = pairHarmony(base.colorHex, i.colorHex);
      const h = hexToHsl(i.colorHex);
      if (!isNeutral(base.colorHex) && !isNeutral(i.colorHex) && hueGap(b.h, h.h) <= 40) s += 0.15; // análogo: se ve pensado
      if (usedCats.has(i.category)) s -= 0.2;
      return { i, s };
    })
    .sort((x, y) => y.s - x.s);

  for (const { i } of scored) {
    if (picked.length >= 4) break;
    if (picked.some((p) => colorDistance(p.hex, i.colorHex) < 0.12)) continue; // nada de dos tonos casi iguales
    if (usedCats.has(i.category) && scored.some(({ i: o }) => !usedCats.has(o.category) && !picked.some((p) => colorDistance(p.hex, o.colorHex) < 0.12))) continue;
    picked.push({ hex: i.colorHex.toUpperCase(), name: i.colorName.toLowerCase(), fabric: i.fabric });
    usedCats.add(i.category);
  }

  // Si el clóset no alcanza, se completa con un neutro claro y un tono profundo de la misma familia.
  const fill: [string, Category][] = [
    [hslToHex({ h: b.h, s: Math.min(0.25, b.s), l: 0.88 }), "top"],
    [hslToHex({ h: b.h, s: Math.min(0.35, b.s * 0.8), l: 0.22 }), "bottom"],
    [hslToHex({ h: (b.h + 30) % 360, s: Math.min(0.45, b.s), l: 0.55 }), "accessory"],
  ];
  for (const [hex, cat] of fill) {
    if (picked.length >= 4) break;
    if (picked.some((p) => colorDistance(p.hex, hex) < 0.12)) continue;
    picked.push({ hex, name: nameColor(hex), fabric: SUGGESTED_FABRIC[cat] });
  }

  const second = picked.find((p, i) => i > 0 && p.name !== picked[0]!.name);
  const name = second ? `${cap(picked[0]!.name)} y ${second.name}` : cap(picked[0]!.name);
  return { name, colors: picked };
}

/** Nombre corto para la paleta de un look armado a mano. */
export function paletteNameFor(colors: { colorName: string }[]): string {
  const names = [...new Set(colors.map((c) => c.colorName.toLowerCase()))];
  return names.length > 1 ? `${cap(names[0]!)} y ${names[1]}` : cap(names[0] ?? "Sin nombre");
}
