"use client";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useApp } from "@/components/app/AppProvider";
import { supabaseBrowser } from "@/lib/supabase/client";
import { averageColor, compose, localEngine, prepare, type Prepared } from "@/lib/studio";
import { requestGarmentReading } from "@/lib/ai/client";
import { createItem } from "@/app/(app)/closet/actions";
import type { GarmentDraft, Item } from "@/lib/types";
import { EMPTY_DRAFT, GarmentForm, isComplete } from "./GarmentForm";
import { GarmentThumb } from "./Thumb";
import { useAutoStudioPhoto } from "@/components/garments/LookImage";

type Step = "pick" | "working" | "review" | "saving";
type Task = "wait" | "run" | "done" | "fail";

export function AddItemSheet({ closetId, demo, onSaved }: { closetId: string; demo: boolean; onSaved: (item: Item) => void }) {
  const { toast, closeSheet, aiImages } = useApp();
  const autoStudio = useAutoStudioPhoto();
  const [step, setStep] = useState<Step>("pick");
  const [prep, setPrep] = useState<Prepared | null>(null);
  const [studio, setStudio] = useState<{ blob: Blob; url: string } | null>(null);
  const [draft, setDraft] = useState<GarmentDraft>(EMPTY_DRAFT);
  const [aiRead, setAiRead] = useState(false);
  const [ai, setAi] = useState<Task>("wait");
  const [bg, setBg] = useState<Task>("wait");
  const [dl, setDl] = useState(0);
  const [note, setNote] = useState("");
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (prep) URL.revokeObjectURL(prep.previewUrl); }, [prep]);
  useEffect(() => () => { if (studio) URL.revokeObjectURL(studio.url); }, [studio]);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setStep("working"); setAi("run"); setBg("run"); setNote("");
    let p: Prepared;
    try { p = await prepare(file); } catch { toast("No pude abrir esa foto"); setStep("pick"); return; }
    setPrep(p);

    const reading = requestGarmentReading(p.aiBase64).then((r) => {
      setAi(r.ok ? "done" : "fail");
      if (r.ok) { setDraft(r.draft); setAiRead(true); } else setNote(r.error);
      return r.ok;
    });
    const cut = localEngine.removeBackground(p.original, setDl)
      .then(async (png) => {
        const out = await compose(png);
        setStudio({ blob: out, url: URL.createObjectURL(out) });
        setBg("done");
        return png;
      })
      .catch((err) => { console.warn("[estudio]", err); setBg("fail"); return null; });

    const [readOk, png] = await Promise.all([reading, cut]);
    if (!readOk && png) {
      const hex = await averageColor(png).catch(() => EMPTY_DRAFT.colorHex);
      setDraft((d) => ({ ...d, colorHex: hex }));
    }
    setStep("review");
  }

  async function save() {
    if (!isComplete(draft)) { toast("Falta el nombre o el color"); return; }
    setStep("saving");
    let originalPath: string | null = null, studioPath: string | null = null;
    if (!demo && prep) {
      const id = crypto.randomUUID();
      const sb = supabaseBrowser().storage.from("wardrobe");
      originalPath = `${closetId}/items/${id}-original.jpg`;
      const up1 = await sb.upload(originalPath, prep.original, { contentType: "image/jpeg" });
      if (up1.error) { toast("No se pudo subir la foto"); setStep("review"); return; }
      if (studio) {
        const ext = studio.blob.type === "image/webp" ? "webp" : "png";
        studioPath = `${closetId}/items/${id}-studio.${ext}`;
        const up2 = await sb.upload(studioPath, studio.blob, { contentType: studio.blob.type });
        if (up2.error) studioPath = null;
      }
    }
    const r = await createItem({ draft, originalPath, studioPath, ai: aiRead });
    if (!r.ok || !r.data) { toast(r.ok ? "No se pudo guardar" : r.error); setStep("review"); return; }
    onSaved({
      id: r.data.id, ...draft, photoUrl: studio ? URL.createObjectURL(studio.blob) : null, uses: 0, lastWorn: null,
    });
    toast(aiImages ? "Prenda guardada. Su foto de estudio tarda un poco" : "Prenda guardada en tu clóset");
    closeSheet();
    autoStudio(r.data.id);
  }

  const inputs = (
    <>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={onFile} />
    </>
  );

  if (step === "pick") {
    return (
      <>
        {inputs}
        <p className="eyebrow">Nueva prenda</p>
        <h3>Tómale una foto</h3>
        <p className="lead">Extiéndela sobre la cama o cuélgala con buena luz. Yo leo qué es y {aiImages ? "le hago una foto de estudio: solo la prenda, de frente y con buena luz" : "le quito el fondo para que quede como de estudio"}; tú solo confirmas.</p>
        <div className="actions stack">
          <button className="btn" onClick={() => camera.current?.click()}>Tomar foto</button>
          <button className="link" onClick={() => gallery.current?.click()}>Elegir de la galería</button>
          <button className="link" onClick={() => { setPrep(null); setStep("review"); }}>Sin foto, la describo yo</button>
        </div>
        <p className="small">La foto se guarda en privado: solo ustedes dos pueden verla.{aiImages ? " Para la foto de estudio se manda a Cloudflare, que no la guarda." : " El fondo se quita aquí en el teléfono."}</p>
      </>
    );
  }

  if (step === "working") {
    const mark = (t: Task) => (t === "done" ? "✓" : t === "fail" ? "—" : "");
    return (
      <>
        {inputs}
        <p className="eyebrow">Nueva prenda</p>
        <h3>Un momento…</h3>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {prep && <img className="shot working" src={prep.previewUrl} alt="Tu foto" />}
        <ul className="steps" aria-live="polite">
          <li data-state={ai}><span>{mark(ai)}</span>Leyendo qué prenda es</li>
          <li data-state={bg}><span>{mark(bg)}</span>Preparando la foto de estudio{bg === "run" && dl > 0 && dl < 1 ? ` · descargando ${Math.round(dl * 100)}%` : ""}</li>
        </ul>
        {bg === "run" && <p className="small">La primera vez tarda más: el teléfono descarga la herramienta para quitar fondos y luego la guarda.</p>}
      </>
    );
  }

  return (
    <>
      {inputs}
      <p className="eyebrow">{aiRead ? "Esto es lo que vi" : "Nueva prenda"}</p>
      <h3>{draft.name || "Cuéntame de ella"}</h3>
      <div className="studio">
        {studio
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={studio.url} alt="Foto de estudio" />
          : <GarmentThumb category={draft.category} colorHex={draft.colorHex} fabric={draft.fabric} label="Dibujo de la prenda" />}
      </div>
      {note && <p className="small">{note}</p>}
      {prep && bg === "fail" && <p className="small">No pude quitar el fondo de esta foto; la mostraré dibujada. Tu foto original sí se guarda.</p>}
      {aiRead && <p className="small">Revisa que todo esté bien; puedes cambiar cualquier cosa.</p>}
      <GarmentForm value={draft} onChange={setDraft} idPrefix="new" />
      <div className="actions stack">
        <button className="btn" onClick={save} disabled={step === "saving"}>{step === "saving" ? "Guardando…" : "Guardar en mi clóset"}</button>
        {prep && <button className="link" onClick={() => camera.current?.click()} disabled={step === "saving"}>Tomar otra foto</button>}
      </div>
    </>
  );
}
