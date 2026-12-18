"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApp, type Preview } from "./AppProvider";
import { ACCENTS } from "@/lib/context/theme";
import { PREVIEW_DATES, PREVIEW_HOURS } from "@/lib/context";
import { VERSIONS } from "@/lib/bible";
import { DEFAULT_PREFS, type Prefs } from "@/lib/types";
import { signOut } from "@/app/(app)/actions";
import { InstallNote } from "./Install";

function Seg<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { v: T; l: string; disabled?: boolean }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} aria-pressed={value === o.v} disabled={o.disabled} onClick={() => onChange(o.v)}>{o.l}</button>
      ))}
    </div>
  );
}

export function SettingsSheet() {
  const { prefs, setPrefs, preview, setPreview, demo, toast } = useApp();
  const router = useRouter();
  const [locating, setLocating] = useState(false);

  const savePrefs = (p: Partial<Prefs>, refresh = false) => {
    setPrefs(p);
    if (refresh) window.setTimeout(() => router.refresh(), 400);
  };

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) { toast("Tu navegador no comparte ubicación"); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        savePrefs({ locationName: "Mi ubicación", latitude: +pos.coords.latitude.toFixed(4), longitude: +pos.coords.longitude.toFixed(4) }, true);
        toast("Ubicación actualizada");
      },
      () => { setLocating(false); toast("No se pudo obtener la ubicación"); },
      { timeout: 10_000, maximumAge: 600_000 },
    );
  };

  const custom = prefs.locationName !== DEFAULT_PREFS.locationName;

  return (
    <>
      <p className="eyebrow">Ajustes</p>
      <h3>A tu manera</h3>

      <div className="set">
        <h4>Color de acento</h4>
        <div className="sw">
          <button aria-pressed={prefs.accent === "auto" && !prefs.neutral} onClick={() => savePrefs({ accent: "auto", neutral: false })}>
            <i style={{ background: "conic-gradient(#A5313B,#C85F12,#6F8A74,#6B87A3,#C2748A,#A5313B)" }} />Automático
          </button>
          {Object.entries(ACCENTS).map(([k, a]) => (
            <button key={k} aria-pressed={prefs.accent === k && !prefs.neutral} onClick={() => savePrefs({ accent: k, neutral: false })}>
              <i style={{ background: a.light }} />{a.name}
            </button>
          ))}
        </div>
        <p className="small">Automático cambia con la estación y las fiestas.</p>
      </div>

      <div className="set">
        <div className="row">
          <span>Modo neutro<br /><span className="small" style={{ margin: 0 }}>Quita el color de la interfaz.</span></span>
          <button className="switch" aria-pressed={prefs.neutral} aria-label="Modo neutro" onClick={() => savePrefs({ neutral: !prefs.neutral })} />
        </div>
      </div>

      <div className="set">
        <h4>Tema</h4>
        <Seg label="Tema" value={prefs.theme} onChange={(theme) => savePrefs({ theme })}
          options={[{ v: "auto", l: "Automático" }, { v: "light", l: "Claro" }, { v: "dark", l: "Oscuro" }]} />
      </div>

      <div className="set">
        <h4>Ubicación del clima</h4>
        <div className="row">
          <span>{prefs.locationName}</span>
          {custom
            ? <button className="link" onClick={() => savePrefs({ locationName: DEFAULT_PREFS.locationName, latitude: DEFAULT_PREFS.latitude, longitude: DEFAULT_PREFS.longitude }, true)}>Volver a Tequixquiac</button>
            : <button className="link" onClick={useMyLocation} disabled={locating}>{locating ? "Buscando…" : "Usar mi ubicación"}</button>}
        </div>
      </div>

      <div className="set">
        <h4>Versión bíblica</h4>
        <Seg label="Versión bíblica" value={prefs.bibleVersion} onChange={(bibleVersion) => savePrefs({ bibleVersion })}
          options={VERSIONS.map((v) => ({ v: v.id, l: v.label, disabled: !v.available }))} />
        <p className="small">La RVR 1909 es de dominio público. La NTV y la RVR 1960 requieren licencia para usarse dentro de una app; quedan listas para activarse si se consigue.</p>
      </div>

      <InstallNote />

      <div className="set">
        <h4>Vista previa · fecha</h4>
        <Seg label="Vista previa de fecha" value={preview.dateKey} onChange={(dateKey) => setPreview({ dateKey })}
          options={[{ v: "auto", l: "Hoy" }, ...Object.entries(PREVIEW_DATES).map(([v, d]) => ({ v, l: d.label }))]} />
      </div>
      <div className="set">
        <h4>Vista previa · hora</h4>
        <Seg<Preview["timeKey"]> label="Vista previa de hora" value={preview.timeKey} onChange={(timeKey) => setPreview({ timeKey })}
          options={[{ v: "auto", l: "Ahora" }, ...(Object.entries(PREVIEW_HOURS) as [Preview["timeKey"], { label: string }][]).map(([v, h]) => ({ v, l: h.label }))]} />
      </div>
      <div className="set">
        <h4>Vista previa · clima</h4>
        <Seg<Preview["wx"]> label="Vista previa de clima" value={preview.wx} onChange={(wx) => setPreview({ wx })}
          options={[{ v: "auto", l: "Real" }, { v: "clear", l: "Despejado" }, { v: "cold", l: "Frío" }, { v: "cloud", l: "Nublado" }, { v: "rain", l: "Lluvia" }, { v: "snow", l: "Nieve" }]} />
        <p className="small">La vista previa no se guarda: es para ver cómo cambia el ambiente.</p>
      </div>

      {!demo && (
        <div className="set">
          <form action={signOut}><button className="link" type="submit">Cerrar sesión</button></form>
        </div>
      )}
    </>
  );
}
