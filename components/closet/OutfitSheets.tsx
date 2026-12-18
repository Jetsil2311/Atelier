"use client";
import { useState } from "react";
import { useApp } from "@/components/app/AppProvider";
import { Flatlay, orderedPieces, pieceColor, pieceFabric, pieceName } from "@/components/garments/Flatlay";
import { LookImage, LookPhotoButton } from "@/components/garments/LookImage";
import { TEX } from "@/components/garments/texture";
import { requestOutfit, toOutfit, lookIds } from "@/lib/ai/client";
import { fullWhy, outfitToInput } from "@/lib/closet/outfit";
import { FABRIC_LABEL, MOODS, OCCASIONS, type Item, type Outfit, type Palette, type Wish, type WxBrief } from "@/lib/types";
import { createOutfit, deleteOutfit } from "@/app/(app)/closet/actions";
import { setOutfitSaved } from "@/app/(app)/actions";
import { OutfitBuilder } from "./OutfitBuilder";

export interface LookCtx {
  items: Item[];
  wishes: Wish[];
  palettes: Palette[];
  outfits: Outfit[];
  weather: WxBrief;
  weatherWhy: string;
  /** Un look nuevo o cambiado. `replacedId` es el id temporal o anterior que reemplaza. */
  onSaved: (o: Outfit, replacedId?: string) => void;
  onRemoved: (id: string) => void;
}

export function PaletteStrip({ outfit }: { outfit: Outfit }) {
  return (
    <div className="strip" aria-hidden="true">
      {orderedPieces(outfit).map((p) => <i key={p.slot} style={{ background: pieceColor(p), ["--tex" as string]: TEX[pieceFabric(p)] }} />)}
    </div>
  );
}

function LookBody({ outfit, weatherWhy }: { outfit: Outfit; weatherWhy: string }) {
  const why = fullWhy(outfit.why, weatherWhy);
  const fabrics = [...new Set(outfit.pieces.map((p) => FABRIC_LABEL[pieceFabric(p)]))];
  return (
    <>
      <div className="look-preview"><LookImage outfit={outfit} /></div>
      {why && <p className="lead">{why}</p>}
      <ol className="legend in-sheet">
        {orderedPieces(outfit).map((p, i) => (
          <li key={p.slot}><span className="n">0{i + 1}</span><span className="t">{pieceName(p)}{p.wish && <span className="w"> · deseo</span>}</span></li>
        ))}
      </ol>
      <div className="palette tight">
        <PaletteStrip outfit={outfit} />
        <p className="pal-cap"><span>{outfit.paletteName ?? ""}</span><span>{fabrics.join(" · ")}</span></p>
      </div>
    </>
  );
}

/** Ver un look guardado: guardar como favorito, editar o borrar. */
export function OutfitSheet({ outfit, ctx }: { outfit: Outfit; ctx: LookCtx }) {
  const { toast, closeSheet, openSheet } = useApp();
  const [cur, setCur] = useState(outfit);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  async function toggleSaved() {
    const next = { ...cur, saved: !cur.saved };
    setCur(next); ctx.onSaved(next, cur.id);
    const r = await setOutfitSaved(cur.id, next.saved);
    if (!r.ok) { setCur(cur); ctx.onSaved(cur, cur.id); toast(r.error); return; }
    toast(next.saved ? "Look guardado" : "Look quitado de guardados");
  }

  async function remove() {
    setBusy(true);
    const r = await deleteOutfit(cur.id);
    setBusy(false);
    if (!r.ok) { toast(r.error); return; }
    ctx.onRemoved(cur.id); closeSheet(); toast("Look borrado");
  }

  const edit = () => openSheet(<OutfitBuilder items={ctx.items} wishes={ctx.wishes} initial={cur} weather={ctx.weather} onSaved={ctx.onSaved} />, "Editar look");

  return (
    <>
      <p className="eyebrow">{[cur.mood, cur.occasion].filter(Boolean).join(" · ") || "Look"}</p>
      <h3>{cur.title}</h3>
      <LookBody outfit={cur} weatherWhy={ctx.weatherWhy} />
      {confirm ? (
        <>
          <p className="lead">¿Borro este look? Las prendas se quedan en tu clóset; solo se pierde la combinación y los días en que estaba planeado.</p>
          <div className="actions">
            <button className="link" onClick={remove} disabled={busy}>Sí, borrarlo</button>
            <button className="link" onClick={() => setConfirm(false)} disabled={busy}>No</button>
          </div>
        </>
      ) : (
        <div className="actions">
          <button className="link" aria-pressed={cur.saved} onClick={toggleSaved}>{cur.saved ? "Guardado" : "Guardar"}</button>
          <LookPhotoButton outfit={cur} />
          <button className="link" onClick={edit}>Editar</button>
          <button className="link" onClick={() => setConfirm(true)}>Borrar</button>
        </div>
      )}
    </>
  );
}

export interface SuggestPreset { mood?: string | null; occasion?: string | null; palette?: Palette | null; mustInclude?: Item | null }

/** Para pedir un look para un día del plan: en vez de solo guardarlo, se pone en ese día. */
export interface SuggestUse { heading: string; label: string; run: (o: Outfit) => void }

/** Pedir un look: ánimo, ocasión y paleta opcionales. Usa la IA si está configurada; si no, arma uno con reglas de color y clima. */
export function SuggestSheet({ ctx, preset = {}, use }: { ctx: LookCtx; preset?: SuggestPreset; use?: SuggestUse }) {
  const { toast, closeSheet, openSheet } = useApp();
  const [mood, setMood] = useState<string | null>(preset.mood ?? null);
  const [occasion, setOccasion] = useState<string | null>(preset.occasion ?? null);
  const [palette, setPalette] = useState<Palette | null>(preset.palette ?? null);
  const [must, setMust] = useState<Item | null>(preset.mustInclude ?? null);
  const [step, setStep] = useState<"ask" | "loading" | "result">("ask");
  const [look, setLook] = useState<Outfit | null>(null);
  const [source, setSource] = useState<"ai" | "local">("local");
  const [seen, setSeen] = useState<string[][]>(() => ctx.outfits.map(lookIds));
  const [busy, setBusy] = useState(false);

  async function ask(avoid = seen) {
    setStep("loading");
    const r = await requestOutfit({ mood, occasion, palette: palette?.colors ?? null, weather: ctx.weather, avoid, mustInclude: must?.id ?? null });
    if (!r.ok) { toast(r.error); setStep(look ? "result" : "ask"); return; }
    const o = toOutfit(r.suggestion);
    if (!o) { toast("No pude armar ese look. Intenta otra vez."); setStep("ask"); return; }
    setLook({ ...o, occasion });
    setSource(r.source);
    setSeen([...avoid, lookIds(o)]);
    setStep("result");
  }

  async function save(saved = true) {
    if (!look) return;
    setBusy(true);
    const r = await createOutfit(outfitToInput(look, { saved, source: "ai" }));
    setBusy(false);
    if (!r.ok || !r.data) { toast(r.ok ? "No se pudo guardar" : r.error); return; }
    const o = { ...look, id: r.data.id, saved };
    ctx.onSaved(o);
    closeSheet();
    if (use) use.run(o); else toast("Look guardado en tu clóset");
  }

  const adjust = () => look && openSheet(<OutfitBuilder items={ctx.items} wishes={ctx.wishes} initial={look} weather={ctx.weather} onSaved={ctx.onSaved} />, "Ajustar look");

  if (step === "loading") {
    return (
      <>
        <p className="eyebrow">Un momento</p>
        <h3>Armando tu look…</h3>
        <div className="look-preview working" aria-hidden="true">{look && <Flatlay outfit={look} compact />}</div>
        <p className="lead" role="status">Reviso el clima, tus colores y lo que no te has puesto últimamente.</p>
      </>
    );
  }

  if (step === "result" && look) {
    return (
      <>
        <p className="eyebrow">{source === "ai" ? "Idea de tu estilista" : "Idea armada con tu clóset"}{look.mood ? ` · ${look.mood}` : ""}</p>
        <h3>{look.title}</h3>
        <LookBody outfit={look} weatherWhy={ctx.weatherWhy} />
        <div className="actions">
          <button className="link" onClick={() => save(!use)} disabled={busy}>{busy ? "Guardando…" : use ? use.label : "Guardar look"}</button>
          <button className="link" onClick={() => ask()} disabled={busy}>Otra idea</button>
          <button className="link" onClick={adjust} disabled={busy}>Ajustar</button>
          <button className="link" onClick={() => setStep("ask")} disabled={busy}>Cambiar pedido</button>
        </div>
      </>
    );
  }

  return (
    <>
      <p className="eyebrow">Sugerir un look</p>
      <h3>{use?.heading ?? "¿Qué se te antoja hoy?"}</h3>
      <p className="lead">Elige lo que quieras; lo demás lo decido con el clima y tu clóset.</p>
      <div className="gform">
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
        {ctx.palettes.length > 0 && (
          <div className="set">
            <h4>Paleta</h4>
            <div className="chips" role="group" aria-label="Paleta">
              <button aria-pressed={!palette} onClick={() => setPalette(null)}>La que salga</button>
              {ctx.palettes.map((p) => (
                <button key={p.id} aria-pressed={palette?.id === p.id} onClick={() => setPalette(p)}>
                  <span className="mini-strip" aria-hidden="true">{p.colors.slice(0, 4).map((c, i) => <i key={i} style={{ background: c.hex }} />)}</span>{p.name}
                </button>
              ))}
            </div>
          </div>
        )}
        {must && (
          <div className="set">
            <h4>Con esta prenda</h4>
            <div className="chips"><button aria-pressed onClick={() => setMust(null)}>{must.name} ✕</button></div>
          </div>
        )}
      </div>
      <div className="actions">
        <button className="link" onClick={() => ask()}>Pedir look</button>
        <button className="link" onClick={closeSheet}>Cancelar</button>
      </div>
    </>
  );
}

