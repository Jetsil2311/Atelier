"use client";
import { useState } from "react";
import { useApp } from "@/components/app/AppProvider";
import { TEX } from "@/components/garments/texture";
import { paletteFromItem } from "@/lib/closet/palette";
import { FABRIC_LABEL, type Item, type Palette, type PaletteColor } from "@/lib/types";
import { createPalette, deletePalette } from "@/app/(app)/closet/actions";
import { GarmentThumb } from "./Thumb";

/** Muestras grandes: color con la textura de su tela, y abajo nombre y tela. */
export function Swatches({ colors }: { colors: PaletteColor[] }) {
  return (
    <ul className="swatches">
      {colors.map((c, i) => (
        <li key={`${c.hex}-${i}`}>
          <span className="sw" style={{ background: c.hex, ["--tex" as string]: TEX[c.fabric] }} aria-hidden="true" />
          <span className="sw-name">{c.name}</span>
          <span className="sw-fab">{FABRIC_LABEL[c.fabric]}</span>
        </li>
      ))}
    </ul>
  );
}

export function PaletteSheet({ palette, saved, onAsk, onRemoved }: {
  palette: Palette;
  saved: boolean;
  onAsk: (p: Palette) => void;
  onRemoved?: (id: string) => void;
}) {
  const { toast, closeSheet } = useApp();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  async function remove() {
    setBusy(true);
    const r = await deletePalette(palette.id);
    setBusy(false);
    if (!r.ok) { toast(r.error); return; }
    onRemoved?.(palette.id); closeSheet(); toast("Paleta borrada");
  }

  return (
    <>
      <p className="eyebrow">{saved ? "Paleta guardada" : "Paleta de un look"}</p>
      <h3>{palette.name}</h3>
      <Swatches colors={palette.colors} />
      {confirm ? (
        <>
          <p className="lead">¿Borro esta paleta? Tus prendas y looks no cambian.</p>
          <div className="actions">
            <button className="link" onClick={remove} disabled={busy}>Sí, borrarla</button>
            <button className="link" onClick={() => setConfirm(false)} disabled={busy}>No</button>
          </div>
        </>
      ) : (
        <div className="actions">
          <button className="link" onClick={() => onAsk(palette)}>Pedir un look con esta paleta</button>
          {saved && <button className="link" onClick={() => setConfirm(true)}>Borrar</button>}
        </div>
      )}
    </>
  );
}

/** Sugerir una paleta a partir de una prenda. */
export function PaletteFromItemSheet({ items, initial, onSaved }: { items: Item[]; initial?: Item; onSaved: (p: Palette) => void }) {
  const { toast, closeSheet } = useApp();
  const [base, setBase] = useState<Item | null>(initial ?? null);
  const [draft, setDraft] = useState(() => (initial ? paletteFromItem(initial, items) : null));
  const [name, setName] = useState(draft?.name ?? "");
  const [busy, setBusy] = useState(false);

  const pick = (it: Item) => {
    const d = paletteFromItem(it, items);
    setBase(it); setDraft(d); setName(d.name);
  };

  async function save() {
    if (!draft || !base) return;
    setBusy(true);
    const p = { name: name.trim() || draft.name, sourceItemId: base.id, colors: draft.colors };
    const r = await createPalette(p);
    setBusy(false);
    if (!r.ok || !r.data) { toast(r.ok ? "No se pudo guardar" : r.error); return; }
    onSaved({ id: r.data.id, ...p });
    toast("Paleta guardada");
    closeSheet();
  }

  if (!base || !draft) {
    return (
      <>
        <p className="eyebrow">Paleta nueva</p>
        <h3>¿De qué prenda partimos?</h3>
        <p className="lead">Elige una prenda y te propongo los colores y telas que mejor le van, primero con lo que ya tienes.</p>
        <ul className="grid small">
          {items.map((it) => (
            <li key={it.id}>
              <button className="cell" onClick={() => pick(it)}>
                <span className="cell-img"><GarmentThumb id={it.id} category={it.category} colorHex={it.colorHex} fabric={it.fabric} photoUrl={it.photoUrl} label="" /></span>
                <span className="cell-meta">{it.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <>
      <p className="eyebrow">A partir de · {base.name}</p>
      <h3>{name || draft.name}</h3>
      <Swatches colors={draft.colors} />
      <p className="lead">Los primeros tonos salen de tu clóset; si faltaba alguno, agregué un tono que los completa.</p>
      <div className="gform">
        <div className="set">
          <label className="eyebrow" htmlFor="pal-name">Nombre</label>
          <input id="pal-name" className="field" value={name} maxLength={50} onChange={(e) => setName(e.target.value)} />
        </div>
      </div>
      <div className="actions">
        <button className="link" onClick={save} disabled={busy}>{busy ? "Guardando…" : "Guardar paleta"}</button>
        <button className="link" onClick={() => { setBase(null); setDraft(null); }} disabled={busy}>Otra prenda</button>
      </div>
    </>
  );
}
