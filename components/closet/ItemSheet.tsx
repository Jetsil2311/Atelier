"use client";
import { useState } from "react";
import { useApp } from "@/components/app/AppProvider";
import { relativeDay } from "@/lib/format";
import { FABRIC_LABEL, SEASON_LABEL, CATEGORY_SHORT, type GarmentDraft, type Item, type Outfit } from "@/lib/types";
import { archiveItem, updateItem } from "@/app/(app)/closet/actions";
import { GarmentForm, isComplete } from "./GarmentForm";
import { GarmentThumb } from "./Thumb";
import { startPhoto, usePhotoJobs } from "@/lib/ai/photoJobs";

export function ItemSheet({ item, outfits, onChange, onRemove, onPalette, onLook, onOpenLook }: {
  item: Item;
  outfits: Outfit[];
  onChange: (i: Item) => void;
  onRemove: (id: string) => void;
  onPalette: (i: Item) => void;
  onLook: (i: Item) => void;
  onOpenLook: (o: Outfit) => void;
}) {
  const inLooks = outfits.filter((o) => o.pieces.some((p) => p.item?.id === item.id));
  const { toast, closeSheet, aiImages } = useApp();
  const jobs = usePhotoJobs();
  const making = jobs.busy("item", item.id);
  function makePhoto() {
    toast("Creando la foto de estudio; tarda cerca de un minuto");
    startPhoto("item", item.id, (err) => toast(err ?? "La foto de estudio está lista"));
  }
  const [mode, setMode] = useState<"view" | "edit" | "confirm">("view");
  const [draft, setDraft] = useState<GarmentDraft>(item);
  const [busy, setBusy] = useState(false);
  const [cur, setCur] = useState(item);
  const hasAi = cur.studioAi || jobs.fresh("item", item.id);

  async function save() {
    if (!isComplete(draft)) { toast("Falta el nombre o el color"); return; }
    setBusy(true);
    const r = await updateItem(item.id, {
      category: draft.category, name: draft.name, colorName: draft.colorName, colorHex: draft.colorHex,
      fabric: draft.fabric, seasons: draft.seasons, warmth: draft.warmth, formality: draft.formality,
    });
    setBusy(false);
    if (!r.ok) { toast(r.error); return; }
    const next = { ...cur, ...draft };
    setCur(next); onChange(next); setMode("view"); toast("Cambios guardados");
  }

  async function remove() {
    setBusy(true);
    const r = await archiveItem(item.id);
    setBusy(false);
    if (!r.ok) { toast(r.error); return; }
    onRemove(item.id); closeSheet(); toast("Prenda quitada del clóset");
  }

  return (
    <>
      <p className="eyebrow">{CATEGORY_SHORT[cur.category]}</p>
      <h3>{cur.name}</h3>
      <div className="studio">
        <GarmentThumb id={item.id} category={cur.category} colorHex={cur.colorHex} fabric={cur.fabric} photoUrl={cur.photoUrl} label={cur.name} />
      </div>
      {mode === "edit" ? (
        <>
          <GarmentForm value={draft} onChange={setDraft} idPrefix={`e-${item.id.slice(0, 6)}`} />
          <div className="actions">
            <button className="link" onClick={save} disabled={busy}>{busy ? "Guardando…" : "Guardar cambios"}</button>
            <button className="link" onClick={() => { setDraft(cur); setMode("view"); }} disabled={busy}>Cancelar</button>
          </div>
        </>
      ) : (
        <>
          <dl className="facts">
            <div><dt>Tela</dt><dd>{FABRIC_LABEL[cur.fabric]}</dd></div>
            <div><dt>Tono</dt><dd><span className="dot-inline" style={{ background: cur.colorHex }} />{cur.colorName}</dd></div>
            <div><dt>Temporadas</dt><dd>{cur.seasons.length === 4 ? "Todo el año" : cur.seasons.map((s) => SEASON_LABEL[s]).join(", ") || "—"}</dd></div>
            <div><dt>Usada</dt><dd>{cur.uses === 1 ? "1 vez" : `${cur.uses} veces`}</dd></div>
            <div><dt>Última vez</dt><dd>{relativeDay(cur.lastWorn)}</dd></div>
          </dl>
          <div className="in-looks">
            <p className="eyebrow">{inLooks.length ? `En ${inLooks.length === 1 ? "1 look" : `${inLooks.length} looks`}` : "Aún no está en ningún look"}</p>
            {inLooks.length > 0 && (
              <ul>
                {inLooks.map((o) => <li key={o.id}><button className="look-row" onClick={() => onOpenLook(o)}>{o.title}</button></li>)}
              </ul>
            )}
          </div>
          {mode === "confirm" ? (
            <>
              <p className="lead">¿La quito de tus prendas? Los looks que ya la usan la conservan, y su foto no se borra.</p>
              <div className="actions">
                <button className="link" onClick={remove} disabled={busy}>Sí, quitarla</button>
                <button className="link" onClick={() => setMode("view")} disabled={busy}>No</button>
              </div>
            </>
          ) : (
            <div className="actions">
              <button className="link" onClick={() => onLook(cur)}>Pedir un look con ella</button>
              <button className="link" onClick={() => onPalette(cur)}>Sugerir paleta</button>
              {aiImages && <button className="link" onClick={makePhoto} disabled={making}>{making ? "Creando foto…" : hasAi ? "Otra foto de estudio" : "Foto de estudio"}</button>}
              <button className="link" onClick={() => setMode("edit")}>Editar</button>
              <button className="link" onClick={() => setMode("confirm")}>Quitar del clóset</button>
            </div>
          )}
        </>
      )}
    </>
  );
}
