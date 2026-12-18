"use client";
import { CATEGORY_SHORT, CATEGORIES, FABRIC_LABEL, FABRICS, SEASON_LABEL, SEASONS, type GarmentDraft } from "@/lib/types";

export const EMPTY_DRAFT: GarmentDraft = {
  category: "top", name: "", colorName: "", colorHex: "#9A948C", fabric: "cotton",
  seasons: [...SEASONS], warmth: 3, formality: 3,
};

const WARMTH = ["Muy fresca", "Fresca", "Media", "Abriga", "Muy abrigadora"];
const FORMAL = ["Muy casual", "Casual", "Arreglada", "Elegante", "De gala"];

export function isComplete(d: GarmentDraft) {
  return d.name.trim().length > 0 && d.colorName.trim().length > 0;
}

export function GarmentForm({ value, onChange, idPrefix }: { value: GarmentDraft; onChange: (d: GarmentDraft) => void; idPrefix: string }) {
  const set = <K extends keyof GarmentDraft>(k: K, v: GarmentDraft[K]) => onChange({ ...value, [k]: v });
  const toggleSeason = (s: GarmentDraft["seasons"][number]) =>
    set("seasons", value.seasons.includes(s) ? value.seasons.filter((x) => x !== s) : [...value.seasons, s]);

  return (
    <div className="gform">
      <div className="set">
        <label className="eyebrow" htmlFor={`${idPrefix}-name`}>Nombre</label>
        <input id={`${idPrefix}-name`} className="field" value={value.name} maxLength={80}
          placeholder="Suéter de punto crema" onChange={(e) => set("name", e.target.value)} />
      </div>
      <div className="set">
        <h4>Tipo</h4>
        <div className="chips" role="group" aria-label="Tipo de prenda">
          {CATEGORIES.map((c) => (
            <button key={c} type="button" aria-pressed={value.category === c} onClick={() => set("category", c)}>{CATEGORY_SHORT[c]}</button>
          ))}
        </div>
      </div>
      <div className="set">
        <label className="eyebrow" htmlFor={`${idPrefix}-color`}>Color</label>
        <div className="color-row">
          <input id={`${idPrefix}-hex`} type="color" className="color-pick" value={value.colorHex.toLowerCase()} aria-label="Tono exacto"
            onChange={(e) => set("colorHex", e.target.value.toUpperCase())} />
          <input id={`${idPrefix}-color`} className="field" value={value.colorName} maxLength={40}
            placeholder="crema, oliva, azul marino…" onChange={(e) => set("colorName", e.target.value)} />
        </div>
      </div>
      <div className="set">
        <h4>Tela</h4>
        <div className="chips" role="group" aria-label="Tela">
          {FABRICS.map((f) => (
            <button key={f} type="button" aria-pressed={value.fabric === f} onClick={() => set("fabric", f)}>{FABRIC_LABEL[f]}</button>
          ))}
        </div>
      </div>
      <div className="set">
        <h4>Temporadas</h4>
        <div className="chips" role="group" aria-label="Temporadas">
          {SEASONS.map((s) => (
            <button key={s} type="button" aria-pressed={value.seasons.includes(s)} onClick={() => toggleSeason(s)}>{SEASON_LABEL[s]}</button>
          ))}
        </div>
      </div>
      <div className="set">
        <h4>Qué tanto abriga · <span className="lc">{WARMTH[value.warmth - 1]}</span></h4>
        <div className="seg" role="group" aria-label="Qué tanto abriga">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-pressed={value.warmth === n} aria-label={WARMTH[n - 1]} onClick={() => set("warmth", n)}>{n}</button>
          ))}
        </div>
      </div>
      <div className="set">
        <h4>Qué tan arreglada · <span className="lc">{FORMAL[value.formality - 1]}</span></h4>
        <div className="seg" role="group" aria-label="Qué tan arreglada">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-pressed={value.formality === n} aria-label={FORMAL[n - 1]} onClick={() => set("formality", n)}>{n}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
