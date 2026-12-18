"use client";
import { useState } from "react";
import { useApp } from "@/components/app/AppProvider";
import { LookImage } from "@/components/garments/LookImage";
import { WxGlyph } from "@/components/ui/icons";
import { MONTHS, WEEKDAYS, capitalize } from "@/lib/context";
import { parseDay, weatherWarning } from "@/lib/format";
import { dayCond, type DayWx } from "@/lib/weather";
import { OCCASIONS, type Outfit, type Plan } from "@/lib/types";

export function dayTitle(iso: string, todayIso: string): string {
  const d = parseDay(iso);
  const base = `${WEEKDAYS[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
  return iso === todayIso ? `Hoy, ${base}` : capitalize(base);
}

export function WxLine({ wx }: { wx: DayWx | undefined }) {
  if (!wx) return <p className="day-wx muted">Aún no hay pronóstico para este día; aparece unas dos semanas antes.</p>;
  return (
    <p className="day-wx">
      <WxGlyph kind={wx.icon} size={18} sw={1.2} />
      <span>{wx.hi}° · {wx.lo}° · {dayCond(wx)}{wx.rainProb >= 30 ? ` · lluvia ${wx.rainProb}%` : ""}</span>
    </p>
  );
}

export interface DayActions {
  setLook: (outfitId: string | null) => Promise<void>;
  setEvent: (title: string | null, kind: string | null) => Promise<void>;
  suggest: () => void;
  build: () => void;
  pickLook: () => void;
}

/** Un día del plan: el look, el clima y el evento. */
export function DaySheet({ day, todayIso, wx, plan, look, actions }: {
  day: string; todayIso: string; wx: DayWx | undefined; plan: Plan | undefined; look: Outfit | undefined; actions: DayActions;
}) {
  const { closeSheet } = useApp();
  const [kind, setKind] = useState<string | null>(plan?.eventKind ?? null);
  const [title, setTitle] = useState(plan?.eventTitle ?? "");
  const [busy, setBusy] = useState(false);
  // Lo último guardado, para saber si hay cambios sin depender de la hoja que se abrió.
  const [saved, setSaved] = useState({ title: plan?.eventTitle ?? null, kind: plan?.eventKind ?? null });
  const hasEvent = !!(saved.title || saved.kind);
  const typed = title.trim() || kind;
  const dirty = (typed ?? null) !== saved.title || kind !== saved.kind;
  const warn = look && wx ? weatherWarning(look, wx) : null;

  async function saveEvent(t: string | null, k: string | null) {
    setBusy(true);
    await actions.setEvent(t, k);
    setSaved({ title: t, kind: k });
    setBusy(false);
  }

  return (
    <>
      <p className="eyebrow">{day < todayIso ? "Ya pasó" : "Plan del día"}</p>
      <h3>{dayTitle(day, todayIso)}</h3>
      <WxLine wx={wx} />

      {look ? (
        <>
          <div className="look-preview"><LookImage outfit={look} /></div>
          <p className="day-look"><b>{look.title}</b>{look.mood ? <span> · {look.mood}</span> : null}</p>
          {warn && <p className="warn-line">{warn}</p>}
          <div className="actions">
            <button className="link" onClick={actions.pickLook}>Cambiar look</button>
            <button className="link" onClick={actions.suggest}>Pedir otro</button>
            <button className="link" onClick={async () => { closeSheet(); await actions.setLook(null); }}>Quitar look</button>
          </div>
        </>
      ) : (
        <>
          <p className="lead">{day < todayIso ? "Ese día no quedó ningún look." : "Todavía no hay look para este día."}</p>
          <div className="actions">
            <button className="link" onClick={actions.pickLook}>Elegir de mis looks</button>
            <button className="link" onClick={actions.suggest}>Pedir sugerencia</button>
            <button className="link" onClick={actions.build}>Armar uno</button>
          </div>
        </>
      )}

      <div className="gform">
        <div className="set">
          <h4>Evento</h4>
          <div className="chips" role="group" aria-label="Tipo de evento">
            {OCCASIONS.filter((o) => o !== "Diario").map((o) => (
              <button key={o} aria-pressed={kind === o} onClick={() => setKind(kind === o ? null : o)}>{o}</button>
            ))}
          </div>
          <label className="sr-only" htmlFor="ev-title">Nombre del evento</label>
          <input id="ev-title" className="field" maxLength={60} placeholder="Ej. cumpleaños de mamá (opcional)"
            value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
      </div>
      <div className="actions">
        <button className="link" disabled={busy || !dirty || (!kind && !title.trim())}
          onClick={() => saveEvent(typed, kind)}>{hasEvent ? "Guardar cambios" : "Agregar evento"}</button>
        {hasEvent && (
          <button className="link" disabled={busy} onClick={() => { setKind(null); setTitle(""); void saveEvent(null, null); }}>Quitar evento</button>
        )}
      </div>
    </>
  );
}

/** Elegir uno de los looks del clóset para un día, con aviso si el clima no le queda. */
export function LookPickSheet({ day, todayIso, wx, outfits, current, onPick }: {
  day: string; todayIso: string; wx: DayWx | undefined; outfits: Outfit[]; current: string | null; onPick: (id: string) => void;
}) {
  const sorted = [...outfits].sort((a, b) => Number(b.saved) - Number(a.saved));
  return (
    <>
      <p className="eyebrow">Elegir look</p>
      <h3>{dayTitle(day, todayIso)}</h3>
      {sorted.length === 0 ? (
        <p className="lead">Aún no tienes looks. Pide una sugerencia o arma uno.</p>
      ) : (
        <div className="pick">
          {sorted.map((o) => {
            const warn = wx ? weatherWarning(o, wx) : null;
            return (
              <button key={o.id} aria-pressed={o.id === current} onClick={() => onPick(o.id)}>
                <span className="th" aria-hidden="true"><LookImage outfit={o} compact /></span>
                <span className="pn">
                  <b>{o.title}</b>
                  <span>
                    {[o.saved ? "Guardado" : null, o.mood, o.occasion].filter(Boolean).join(" · ") || "Look"}
                    {warn && <span className="warn"> · {warn}</span>}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
