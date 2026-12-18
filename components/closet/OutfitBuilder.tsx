"use client";
import { useState } from "react";
import { useApp } from "@/components/app/AppProvider";
import { Flatlay } from "@/components/garments/Flatlay";
import { paletteNameFor } from "@/lib/closet/palette";
import { describe } from "@/lib/closet/suggest";
import { isTemp, outfitToInput } from "@/lib/closet/outfit";
import { CATEGORY_SHORT, MOODS, OCCASIONS, type Category, type Item, type Outfit, type Piece, type Wish, type WxBrief } from "@/lib/types";
import { createOutfit, updateOutfit } from "@/app/(app)/closet/actions";
import { useAutoLookPhoto } from "@/components/garments/LookImage";
import { forgetPhoto } from "@/lib/ai/photoJobs";
import { GarmentThumb } from "./Thumb";

type Pick = { item?: Item; wish?: Wish };
const OPTIONAL: Category[] = ["outer", "bag", "accessory"];
const LABEL: Partial<Record<Category, string>> = { outer: "Abrigo · opcional", bag: "Bolso · opcional", accessory: "Accesorio · opcional" };

/** Armar un look a mano (o ajustar uno sugerido): una prenda por lugar, con vista previa en vivo. */
export function OutfitBuilder({ items, wishes, initial, weather, onSaved }: {
  items: Item[];
  wishes: Wish[];
  initial?: Outfit;
  weather: WxBrief;
  onSaved: (o: Outfit, replacedId?: string) => void;
}) {
  const { toast, closeSheet } = useApp();
  const autoLook = useAutoLookPhoto();
  const editing = initial && !isTemp(initial) ? initial : undefined;
  const [picks, setPicks] = useState<Partial<Record<Category, Pick>>>(() =>
    Object.fromEntries((initial?.pieces ?? []).map((p) => [p.slot, { item: p.item, wish: p.wish }])));
  const [mode, setMode] = useState<"separates" | "dress">(initial?.pieces.some((p) => p.slot === "dress") ? "dress" : "separates");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [mood, setMood] = useState<string | null>(initial?.mood ?? null);
  const [occasion, setOccasion] = useState<string | null>(initial?.occasion ?? null);
  const [busy, setBusy] = useState(false);

  const hasDresses = items.some((i) => i.category === "dress") || wishes.some((w) => w.category === "dress");
  const slots: Category[] = mode === "dress" ? ["outer", "dress", "shoes", "bag", "accessory"] : ["outer", "top", "bottom", "shoes", "bag", "accessory"];

  const pieces: Piece[] = slots.flatMap((slot) => {
    const p = picks[slot];
    return p && (p.item || p.wish) ? [{ slot, item: p.item, wish: p.wish }] : [];
  });
  const chosen = pieces.map((p) => p.item ?? p.wish!).filter(Boolean);
  const complete = pieces.some((p) => p.slot === "shoes") && (mode === "dress" ? !!picks.dress : !!picks.top && !!picks.bottom);
  const auto = chosen.length ? describe(chosen.map((c) => ({ photoUrl: null, uses: 0, lastWorn: null, ...c }) as Item), mood, weather).title : "";
  const preview: Outfit = { id: "preview", title: title || auto || "Vista previa", mood, occasion, why: null, paletteName: null, saved: false, pieces };

  const choose = (slot: Category, p: Pick | null) => setPicks((cur) => ({ ...cur, [slot]: p ?? undefined }));

  async function save() {
    if (!complete) { toast(mode === "dress" ? "Elige un vestido y zapatos" : "Elige arriba, abajo y zapatos"); return; }
    const o: Outfit = {
      ...preview,
      id: editing?.id ?? initial?.id ?? "tmp-new",
      title: (title || auto).trim() || "Mi look",
      why: initial?.why ?? null,
      paletteName: paletteNameFor(chosen),
      saved: editing?.saved ?? true,
    };
    setBusy(true);
    const input = outfitToInput(o, { saved: o.saved, source: initial && isTemp(initial) ? "ai" : "manual" });
    const r = editing ? await updateOutfit(editing.id, input) : await createOutfit(input);
    setBusy(false);
    if (!r.ok) { toast(r.error); return; }
    const id = editing ? editing.id : (r.data as { id: string } | undefined)?.id ?? crypto.randomUUID();
    const sig = (x: Outfit) => x.pieces.map((p) => `${p.slot}:${p.item?.id ?? p.wish?.id}`).sort().join("|");
    const samePieces = !!editing && sig(editing) === sig(o);
    if (editing && !samePieces) forgetPhoto("look", id);
    onSaved({ ...o, id, photoUrl: samePieces ? editing.photoUrl : null }, initial?.id);
    if (!samePieces) autoLook(id);
    toast(editing ? "Look actualizado" : "Look guardado en tu clóset");
    closeSheet();
  }

  return (
    <>
      <p className="eyebrow">{editing ? "Editar look" : "Armar un look"}</p>
      <h3>{title || auto || "Elige tus piezas"}</h3>
      <div className="look-preview"><Flatlay outfit={preview} compact /></div>

      {hasDresses && (
        <div className="seg mt-s" role="group" aria-label="Tipo de look">
          <button aria-pressed={mode === "separates"} onClick={() => setMode("separates")}>Arriba y abajo</button>
          <button aria-pressed={mode === "dress"} onClick={() => setMode("dress")}>Vestido</button>
        </div>
      )}

      <div className="gform">
        {slots.map((slot) => {
          const own = items.filter((i) => i.category === slot);
          const dream = wishes.filter((w) => w.category === slot);
          const cur = picks[slot];
          if (!own.length && !dream.length && OPTIONAL.includes(slot)) return null;
          return (
            <div className="set" key={slot}>
              <h4>{LABEL[slot] ?? CATEGORY_SHORT[slot]}{cur && (cur.item ?? cur.wish) ? <> · <span className="lc">{(cur.item ?? cur.wish)!.name}</span></> : null}</h4>
              {!own.length && !dream.length ? (
                <p className="lead">Aún no tienes {CATEGORY_SHORT[slot].toLowerCase()} en el clóset.</p>
              ) : (
                <div className="picker" role="group" aria-label={CATEGORY_SHORT[slot]}>
                  {OPTIONAL.includes(slot) && (
                    <button className="pick-opt none" aria-pressed={!cur} onClick={() => choose(slot, null)}><span>Ninguno</span></button>
                  )}
                  {own.map((it) => (
                    <button key={it.id} className="pick-opt" aria-pressed={cur?.item?.id === it.id} aria-label={it.name} onClick={() => choose(slot, { item: it })}>
                      <GarmentThumb id={it.id} category={it.category} colorHex={it.colorHex} fabric={it.fabric} photoUrl={it.photoUrl} label="" />
                    </button>
                  ))}
                  {dream.map((w) => (
                    <button key={w.id} className="pick-opt dream" aria-pressed={cur?.wish?.id === w.id} aria-label={`${w.name} (deseo)`} onClick={() => choose(slot, { wish: w })}>
                      <GarmentThumb category={w.category} colorHex={w.colorHex} fabric={w.fabric} label="" faded />
                      <i>deseo</i>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <div className="set">
          <label className="eyebrow" htmlFor="ob-title">Nombre del look</label>
          <input id="ob-title" className="field" value={title} maxLength={90} placeholder={auto || "Camel y crema, con estructura"} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="set">
          <h4>Ánimo</h4>
          <div className="chips" role="group" aria-label="Ánimo">
            {MOODS.map((m) => <button key={m} aria-pressed={mood === m} onClick={() => setMood(mood === m ? null : m)}>{m}</button>)}
          </div>
        </div>
        <div className="set">
          <h4>Ocasión</h4>
          <div className="chips" role="group" aria-label="Ocasión">
            {OCCASIONS.map((o) => <button key={o} aria-pressed={occasion === o} onClick={() => setOccasion(occasion === o ? null : o)}>{o}</button>)}
          </div>
        </div>
      </div>

      <div className="actions">
        <button className="link" onClick={save} disabled={busy || !complete}>{busy ? "Guardando…" : editing ? "Guardar cambios" : "Guardar look"}</button>
        <button className="link" onClick={closeSheet} disabled={busy}>Cancelar</button>
      </div>
    </>
  );
}
