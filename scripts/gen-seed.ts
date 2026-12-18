// Genera supabase/seed.sql desde lib/demo/sample.ts.  Uso: npm run seed:gen
import { CLOSET_ID, SAMPLE_ITEMS, SAMPLE_OUTFITS, SAMPLE_PALETTES, SAMPLE_PLANS, SAMPLE_WISHES } from "../lib/demo/sample.ts";

const q = (v: string | number | null | undefined): string =>
  v === null || v === undefined ? "null" : typeof v === "number" ? String(v) : `'${v.replace(/'/g, "''")}'`;

const out: string[] = [];
out.push("-- Generado por scripts/gen-seed.ts. No editar a mano.");
out.push("begin;");
out.push(`delete from public.closets where id = ${q(CLOSET_ID)};`);
out.push(`insert into public.closets (id, name) values (${q(CLOSET_ID)}, 'Clóset de Andrea');`);

for (const i of SAMPLE_ITEMS) {
  out.push(
    `insert into public.items (id, closet_id, category, name, color_name, color_hex, fabric, seasons, warmth, formality) values (` +
      [q(i.id), q(CLOSET_ID), q(i.category), q(i.name), q(i.colorName), q(i.colorHex), q(i.fabric),
        `array[${i.seasons.map(q).join(",")}]::public.season[]`, q(i.warmth), q(i.formality)].join(", ") + ");",
  );
  // Historial de uso: 'uses' registros, el más reciente hace 'lastDaysAgo' días.
  out.push(
    `insert into public.wears (closet_id, item_id, worn_on) select ${q(CLOSET_ID)}, ${q(i.id)}, current_date - (${i.lastDaysAgo} + k * 9) from generate_series(0, ${i.uses - 1}) k;`,
  );
}

for (const w of SAMPLE_WISHES) {
  out.push(
    `insert into public.wishlist (id, closet_id, category, name, color_name, color_hex, fabric, seasons, warmth, formality, unlocks, note) values (` +
      [q(w.id), q(CLOSET_ID), q(w.category), q(w.name), q(w.colorName), q(w.colorHex), q(w.fabric),
        `array[${w.seasons.map(q).join(",")}]::public.season[]`, q(w.warmth), q(w.formality), q(w.unlocks), q(w.note)].join(", ") + ");",
  );
}

for (const o of SAMPLE_OUTFITS) {
  out.push(
    `insert into public.outfits (id, closet_id, title, mood, occasion, why, palette_name, source) values (` +
      [q(o.id), q(CLOSET_ID), q(o.title), q(o.mood), q(o.occasion), q(o.why), q(o.paletteName), "'seed'"].join(", ") + ");",
  );
  Object.entries(o.pieces).forEach(([slot, p], pos) => {
    out.push(
      `insert into public.outfit_items (closet_id, outfit_id, slot, item_id, wish_id, position) values (` +
        [q(CLOSET_ID), q(o.id), q(slot), q(p?.item), q(p?.wish), q(pos)].join(", ") + ");",
    );
  });
}

for (const p of SAMPLE_PLANS) {
  out.push(
    `insert into public.plans (closet_id, day, outfit_id, event_title) values (${q(CLOSET_ID)}, current_date + ${p.offset}, ${q(p.outfitId)}, ${q(p.eventTitle)});`,
  );
}

for (const p of SAMPLE_PALETTES) {
  out.push(`insert into public.palettes (id, closet_id, name) values (${q(p.id)}, ${q(CLOSET_ID)}, ${q(p.name)});`);
  p.colors.forEach(([hex, name, fabric], pos) => {
    out.push(
      `insert into public.palette_colors (closet_id, palette_id, position, hex, name, fabric) values (${q(CLOSET_ID)}, ${q(p.id)}, ${pos}, ${q(hex)}, ${q(name)}, ${q(fabric)});`,
    );
  });
}

out.push(`-- Correos con acceso (edita y descomenta; en minúsculas):
-- insert into public.allowed_emails (email, closet_id, role, display_name) values
--   ('andrea@ejemplo.com', ${q(CLOSET_ID)}, 'owner', 'Andrea'),
--   ('tu@ejemplo.com',     ${q(CLOSET_ID)}, 'editor', 'Tu nombre');`);
out.push("commit;");
console.log(out.join("\n"));
