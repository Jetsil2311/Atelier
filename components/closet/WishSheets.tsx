"use client";
import { useRef, useState, type ChangeEvent } from "react";
import { useApp } from "@/components/app/AppProvider";
import { countUnlocks } from "@/lib/closet/unlocks";
import { prepare } from "@/lib/studio";
import { requestGarmentReading } from "@/lib/ai/client";
import { FABRIC_LABEL, type GarmentDraft, type Item, type Wish } from "@/lib/types";
import { createWish, deleteWish, purchaseWish } from "@/app/(app)/closet/actions";
import { EMPTY_DRAFT, GarmentForm, isComplete } from "./GarmentForm";
import { GarmentThumb } from "./Thumb";

export const looksLabel = (n: number) => (n === 0 ? "Aún no abre looks nuevos" : n === 1 ? "Abre 1 look nuevo" : `Abre ${n > 30 ? "más de 30" : n} looks nuevos`);

export function AddWishSheet({ items, onSaved }: { items: Item[]; onSaved: (w: Wish) => void }) {
  const { toast, closeSheet } = useApp();
  const [draft, setDraft] = useState<GarmentDraft>(EMPTY_DRAFT);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"" | "reading" | "saving">("");
  const file = useRef<HTMLInputElement>(null);
  const n = countUnlocks(draft, items);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy("reading");
    try {
      const p = await prepare(f);
      URL.revokeObjectURL(p.previewUrl);
      const r = await requestGarmentReading(p.aiBase64);
      if (r.ok) setDraft(r.draft); else toast(r.error);
    } catch { toast("No pude abrir esa foto"); }
    setBusy("");
  }

  async function save() {
    if (!isComplete(draft)) { toast("Falta el nombre o el color"); return; }
    setBusy("saving");
    const r = await createWish({ draft, note: note.trim() || null });
    setBusy("");
    if (!r.ok || !r.data) { toast(r.ok ? "No se pudo guardar" : r.error); return; }
    onSaved({ id: r.data.id, ...draft, unlocks: n, note: note.trim() || null });
    toast("Agregado a tus deseos");
    closeSheet();
  }

  return (
    <>
      <input ref={file} type="file" accept="image/*" hidden onChange={onFile} />
      <p className="eyebrow">Nuevo deseo</p>
      <h3>{draft.name || "¿Qué te gustaría tener?"}</h3>
      <p className="lead">Antes de comprar, mira cuántos looks nuevos te daría con lo que ya tienes.</p>
      <div className="studio small-studio">
        <GarmentThumb category={draft.category} colorHex={draft.colorHex} fabric={draft.fabric} label="Dibujo del deseo" />
      </div>
      <p className="unlocks" aria-live="polite">{looksLabel(n)}</p>
      <div className="actions">
        <button className="link" onClick={() => file.current?.click()} disabled={!!busy}>{busy === "reading" ? "Leyendo…" : "Leer de una foto de la tienda"}</button>
      </div>
      <GarmentForm value={draft} onChange={setDraft} idPrefix="wish" />
      <div className="set">
        <label className="eyebrow" htmlFor="wish-note">Nota</label>
        <input id="wish-note" className="field" value={note} maxLength={240} placeholder="Dónde la viste, precio, con qué la usarías…" onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="actions stack">
        <button className="btn" onClick={save} disabled={!!busy}>{busy === "saving" ? "Guardando…" : "Guardar deseo"}</button>
      </div>
    </>
  );
}

export function WishSheet({ wish, items, onBought, onRemove }: { wish: Wish; items: Item[]; onBought: (w: Wish, itemId: string) => void; onRemove: (id: string) => void }) {
  const { toast, closeSheet } = useApp();
  const [busy, setBusy] = useState(false);
  const n = countUnlocks(wish, items);

  async function bought() {
    setBusy(true);
    const r = await purchaseWish(wish.id);
    setBusy(false);
    if (!r.ok || !r.data) { toast(r.ok ? "No se pudo" : r.error); return; }
    onBought(wish, r.data.itemId); closeSheet(); toast("¡Qué bien! Ya está en tu clóset");
  }
  async function remove() {
    setBusy(true);
    const r = await deleteWish(wish.id);
    setBusy(false);
    if (!r.ok) { toast(r.error); return; }
    onRemove(wish.id); closeSheet(); toast("Quitado de tus deseos");
  }

  return (
    <>
      <p className="eyebrow">Lista de deseos</p>
      <h3>{wish.name}</h3>
      <div className="studio small-studio">
        <GarmentThumb category={wish.category} colorHex={wish.colorHex} fabric={wish.fabric} label={wish.name} faded />
      </div>
      <p className="unlocks">{looksLabel(n)}</p>
      <dl className="facts">
        <div><dt>Tela</dt><dd>{FABRIC_LABEL[wish.fabric]}</dd></div>
        <div><dt>Tono</dt><dd><span className="dot-inline" style={{ background: wish.colorHex }} />{wish.colorName}</dd></div>
      </dl>
      {wish.note && <p className="lead">{wish.note}</p>}
      <div className="actions">
        <button className="link" onClick={bought} disabled={busy}>Ya la compré</button>
        <button className="link" onClick={remove} disabled={busy}>Quitar de deseos</button>
      </div>
      <p className="small">Al marcarla como comprada pasa a tus prendas, y los looks que la usaban quedan completos.</p>
    </>
  );
}
