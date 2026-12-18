"use client";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { Ambience } from "@/components/ambience/Ambience";
import { useApp } from "@/components/app/AppProvider";
import { SettingsSheet } from "@/components/app/SettingsSheet";
import { orderedPieces, pieceFabric, pieceName } from "@/components/garments/Flatlay";
import { LookImage, LookPhotoButton } from "@/components/garments/LookImage";
import { PaletteStrip } from "@/components/closet/OutfitSheets";
import { lookIds, requestOutfit, toOutfit } from "@/lib/ai/client";
import { brief, fullWhy, isTemp, outfitToInput } from "@/lib/closet/outfit";
import { HeartIcon, WxGlyph } from "@/components/ui/icons";
import { Sparkline } from "./Sparkline";
import { PieceSheet, PlanSheet } from "./sheets";
import { capitalize, dateLine, eventLine, greeting, isoDay, WEEKDAYS_SHORT } from "@/lib/context";
import { verseOfDay } from "@/lib/bible";
import { resolveTheme } from "@/lib/context/theme";
import { sampleWeather, type Weather } from "@/lib/weather";
import { parseDay } from "@/lib/format";
import { planOutfit, setOutfitSaved, toggleVerse } from "@/app/(app)/actions";
import { createOutfit } from "@/app/(app)/closet/actions";
import { FABRIC_LABEL, MOODS, type Category, type Outfit, type TodayData } from "@/lib/types";

export function TodayView({ data, weather: live }: { data: TodayData; weather: Weather }) {
  const { ctx, preview, prefs, dark, toast, openSheet, closeSheet } = useApp();
  const router = useRouter();
  const weather = preview.wx === "auto" ? live : sampleWeather(preview.wx, live.days);
  const todayIso = isoDay(new Date());

  const [outfits, setOutfits] = useState(data.outfits);
  const [plans, setPlans] = useState(data.plans);
  const [savedVerses, setSavedVerses] = useState(() => new Set(data.savedVerseRefs));
  const [cur, setCur] = useState(() => {
    const planned = data.plans.find((p) => p.day === todayIso)?.outfitId;
    return Math.max(0, data.outfits.findIndex((o) => o.id === planned));
  });
  const [fading, setFading] = useState(false);
  const [heroLight, setHeroLight] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
  const [asking, setAsking] = useState(false);

  const outfit: Outfit | undefined = outfits[cur];
  const name = data.displayName || "";
  const verse = verseOfDay(ctx, weather.wx, prefs.bibleVersion);
  const verseKey = `${verse.ref}|${verse.version}`;
  const deco = ctx.event === "navidad" || ctx.event === "nochebuena" || ctx.event === "muertos" || ctx.event === "patrias";
  const { paper } = resolveTheme({ season: ctx.season, event: ctx.event, dark, accent: prefs.accent, neutral: prefs.neutral });

  const byId = useMemo(() => new Map(outfits.map((o) => [o.id, o])), [outfits]);
  const planByDay = useMemo(() => new Map(plans.map((p) => [p.day, p.outfitId ? byId.get(p.outfitId) : undefined])), [plans, byId]);
  const eventByDay = useMemo(() => new Map(plans.map((p) => [p.day, p.eventTitle])), [plans]);

  const swapTo = useCallback((i: number) => {
    setFading(true);
    window.setTimeout(() => { setCur(i); setFading(false); }, 210);
  }, []);

  /** Pide un look nuevo (IA o sugeridor local) y lo muestra sin guardarlo todavía. */
  const newIdea = async (mood: string | null = outfit?.mood ?? null) => {
    if (asking) return;
    setAsking(true);
    setFading(true);
    const ev = eventByDay.get(todayIso) ?? null;
    const r = await requestOutfit({ mood, occasion: ev, palette: null, weather: brief(weather), avoid: outfits.map(lookIds), mustInclude: null });
    setAsking(false);
    const o = r.ok ? toOutfit(r.suggestion) : null;
    if (!o) { setFading(false); toast(r.ok ? "No pude armar otro look" : r.error); return; }
    // Las ideas sin guardar no se acumulan: la nueva reemplaza a la anterior.
    const kept = outfits.filter((x) => !isTemp(x));
    const at = outfit && !isTemp(outfit) ? kept.findIndex((x) => x.id === outfit.id) + 1 : Math.min(cur, kept.length);
    setOutfits([...kept.slice(0, at), { ...o, occasion: ev }, ...kept.slice(at)]);
    setCur(at);
    window.setTimeout(() => setFading(false), 60);
  };

  const pickMood = (m: string) => {
    if (outfit?.mood === m) return;
    const i = outfits.findIndex((o) => o.mood === m && !isTemp(o));
    if (i < 0) { void newIdea(m); return; }
    swapTo(i);
  };

  /** Una idea se guarda en la base al guardarla o planearla. Devuelve el id definitivo. */
  const persist = async (o: Outfit, saved: boolean): Promise<string | null> => {
    if (!isTemp(o)) return o.id;
    const r = await createOutfit(outfitToInput(o, { saved, source: "ai" }));
    if (!r.ok || !r.data) { toast(r.ok ? "No se pudo guardar" : r.error); return null; }
    const id = r.data.id;
    setOutfits((os) => os.map((x) => (x.id === o.id ? { ...x, id, saved } : x)));
    return id;
  };
  const nextLook = () => {
    if (outfits.length < 2) { toast("Agrega más looks para cambiar"); return; }
    // Primero otro look del mismo ánimo; si no hay, el siguiente.
    const same = outfits.map((o, i) => [o, i] as const).filter(([o, i]) => o.mood === outfit?.mood && i !== cur);
    const after = same.find(([, i]) => i > cur) ?? same[0];
    swapTo(after ? after[1] : (cur + 1) % outfits.length);
  };

  const toggleSaved = async () => {
    if (!outfit) return;
    if (isTemp(outfit)) {
      const id = await persist(outfit, true);
      if (id) toast("Look guardado en tu clóset");
      return;
    }
    const saved = !outfit.saved;
    setOutfits((os) => os.map((o) => (o.id === outfit.id ? { ...o, saved } : o)));
    toast(saved ? "Look guardado en tu clóset" : "Look quitado de guardados");
    const r = await setOutfitSaved(outfit.id, saved);
    if (!r.ok) { setOutfits((os) => os.map((o) => (o.id === outfit.id ? { ...o, saved: !saved } : o))); toast("No se pudo guardar"); }
  };

  const toggleHeart = async () => {
    const save = !savedVerses.has(verseKey);
    const next = new Set(savedVerses);
    if (save) next.add(verseKey); else next.delete(verseKey);
    setSavedVerses(next);
    toast(save ? "Versículo guardado" : "Versículo quitado de guardados");
    const r = await toggleVerse({ ref: verse.ref, version: verse.version, text: verse.text, save });
    if (!r.ok) { setSavedVerses(savedVerses); toast("No se pudo guardar el versículo"); }
  };

  const openPlan = () => {
    if (!outfit) return;
    openSheet(
      <PlanSheet outfit={outfit} days={weather.days} plans={planByDay} onPick={async (day) => {
        const prev = plans;
        closeSheet();
        const outfitId = await persist(outfit, outfit.saved);
        if (!outfitId) return;
        setPlans((ps) => {
          const was = ps.find((p) => p.day === day);
          return [...ps.filter((p) => p.day !== day), { day, outfitId, eventTitle: was?.eventTitle ?? null, eventKind: was?.eventKind ?? null }];
        });
        const d = parseDay(day);
        toast(`Look puesto el ${["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"][d.getDay()]}`);
        const r = await planOutfit({ day, outfitId });
        if (!r.ok) { setPlans(prev); toast("No se pudo planear"); }
      }} />,
      "Planear look",
    );
  };

  const openPiece = (slot: Category) => {
    if (!outfit) return;
    const list = orderedPieces(outfit), i = list.findIndex((x) => x.slot === slot);
    if (i >= 0) openSheet(<PieceSheet piece={list[i]!} n={i + 1} />, pieceName(list[i]!));
  };

  const why = fullWhy(outfit?.why ?? null, weather.why);
  const fabrics = outfit ? [...new Set(outfit.pieces.map((p) => FABRIC_LABEL[pieceFabric(p)]))] : [];
  const longVerse = verse.text.length > 110;

  return (
    <main className="screen">
      <section
        className={`hero${deco ? " deco" : ""}`}
        style={{ ["--hero-ink" as string]: heroLight ? "#1E1A16" : "#FFF8EE", ["--hero-shadow" as string]: heroLight ? "0 1px 12px rgba(255,255,255,.35)" : "0 1px 16px rgba(0,0,0,.32)" }}
      >
        <Ambience config={{ phase: ctx.phase, wx: weather.wx, season: ctx.season, event: ctx.event, paper }} onReading={(r) => setHeroLight(r.light)} />
        <header className="top rise" style={{ ["--i" as string]: 0 }}>
          <span className="mark">Atelier</span>
          <button className="avatar" aria-label="Abrir ajustes" onClick={() => openSheet(<SettingsSheet />, "Ajustes")}>
            {(name || "A").charAt(0).toUpperCase()}
          </button>
        </header>
        <div className="hello rise" style={{ ["--i" as string]: 1 }}>
          <p className="eyebrow">{dateLine(ctx.date)}</p>
          <h1>{greeting(ctx.hour)}{name ? <>,<br /><em>{name}</em></> : null}</h1>
          <p className="event-line">{capitalize(eventLine(ctx.date, ctx.event, ctx.season))}</p>
        </div>
      </section>

      <section className="verse rise" style={{ ["--i" as string]: 2 }} aria-label="Versículo del día">
        <button className="verse-btn" aria-expanded={whyOpen} onClick={() => setWhyOpen((v) => !v)}>
          <blockquote className={longVerse ? "long" : undefined}>“{verse.text}”</blockquote>
        </button>
        <p className={`verse-why${whyOpen ? " on" : ""}`}><span>{verse.why}</span></p>
        <div className="verse-foot">
          <span className="verse-ref">{verse.ref} · {verse.versionLabel}</span>
          <button className="heart" aria-pressed={savedVerses.has(verseKey)} aria-label="Guardar versículo" onClick={toggleHeart}>
            <HeartIcon />
          </button>
        </div>
      </section>

      <section className="sec rise" style={{ ["--i" as string]: 3 }} aria-label="Clima">
        <p className="eyebrow">{prefs.locationName} · ahora</p>
        <div className="wx-top">
          <div>
            <div className="temp"><span>{weather.now}</span><sup>°</sup></div>
            <p className="cond">{weather.cond}</p>
          </div>
          <div className="wx-icon"><WxGlyph kind={weather.icon} size={58} sw={0.8} /></div>
        </div>
        <Sparkline curve={weather.curve} nowIndex={weather.nowIndex} />
        <p className="advice">{weather.advice}</p>
        <dl className="stats">
          <div><dt>Máx · mín</dt><dd>{weather.hi}° · {weather.lo}°</dd></div>
          <div><dt>Lluvia</dt><dd>{weather.rainProb}%</dd></div>
          <div><dt>Viento</dt><dd>{weather.wind} km/h</dd></div>
        </dl>
        {weather.source === "sample" && (
          <p className="wx-src">{preview.wx === "auto" ? "Sin conexión con el clima: muestro un día de ejemplo." : "Vista previa de clima."}</p>
        )}
      </section>

      <section className="sec rise" style={{ ["--i" as string]: 4 }} aria-label="Estado de ánimo">
        <p className="eyebrow" id="mood-label">¿Cómo amaneciste?</p>
        <div className="moods" role="tablist" aria-labelledby="mood-label">
          {MOODS.map((m) => (
            <button key={m} className="mood" role="tab" aria-selected={outfit?.mood === m} onClick={() => pickMood(m)}>{m}</button>
          ))}
        </div>
      </section>

      <section className="look rise" style={{ ["--i" as string]: 5 }} aria-label="Look de hoy">
        <div className="sec-head">
          <p className="eyebrow">Tu look de hoy</p>
          {outfits.length > 0 && <span className="eyebrow">{String(cur + 1).padStart(2, "0")} / {String(outfits.length).padStart(2, "0")}</span>}
        </div>
        {!outfit ? (
          <p className="empty-look">Todavía no hay looks. Cuando agregues prendas, aquí aparecerá el de hoy.</p>
        ) : (
          <>
            <div className={`flat${fading ? " out" : ""}`}>
              <LookImage outfit={outfit} onPiece={openPiece} />
            </div>
            <ol className="legend">
              {orderedPieces(outfit).map((p, i) => {
                const slot = p.slot;
                return (
                  <li key={slot}>
                    <button onClick={() => openPiece(slot)}>
                      <span className="n">0{i + 1}</span>
                      <span className="t">{pieceName(p)}{p.wish && <span className="w"> · deseo</span>}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
            {isTemp(outfit) && <p className="eyebrow idea">Idea nueva · sin guardar</p>}
            <h2 className="look-title">{outfit.title}</h2>
            {why && <p className="why">{why}</p>}
            {weather.note && <p className="note">{weather.note}</p>}
            <div className="actions">
              <button className="link" onClick={nextLook}>Cambiar look</button>
              <button className="link" onClick={() => newIdea()} disabled={asking}>{asking ? "Pensando…" : "Nueva idea"}</button>
              <button className="link" aria-pressed={outfit.saved} onClick={toggleSaved}>{outfit.saved ? "Guardado" : "Guardar"}</button>
              <button className="link" onClick={openPlan}>Planear</button>
              <LookPhotoButton outfit={outfit} />
            </div>
            <div className="palette">
              <p className="eyebrow">Paleta de hoy</p>
              <PaletteStrip outfit={outfit} />
              <p className="pal-cap"><span>{outfit.paletteName}</span><span>{fabrics.join(" · ")}</span></p>
            </div>
          </>
        )}
      </section>

      <section className="sec rise" style={{ ["--i" as string]: 6 }} aria-label="Semana">
        <div className="sec-head">
          <p className="eyebrow">Esta semana</p>
          <button className="link" onClick={() => router.push("/plan")}>Ver plan</button>
        </div>
        <div className="week">
          {weather.days.map((d, i) => {
            const date = parseDay(d.date);
            const look = i === 0 ? outfit : planByDay.get(d.date);
            const ev = eventByDay.get(d.date);
            return (
              <button key={d.date} className={`day${i === 0 ? " today" : ""}`}
                aria-label={`${i === 0 ? "Hoy" : WEEKDAYS_SHORT[date.getDay()]} ${date.getDate()}, ${d.hi}°${look ? `, ${look.title}` : ", sin look"}${ev ? `, ${ev}` : ""}`}
                onClick={() => router.push(`/plan?d=${d.date}`)}>
                <span className="d-name">{i === 0 ? "hoy" : WEEKDAYS_SHORT[date.getDay()]}</span>
                <span className="d-num">{date.getDate()}</span>
                <span className="d-wx"><WxGlyph kind={d.icon} size={15} sw={1.2} />{d.hi}°</span>
                {look ? <span className="d-look"><LookImage outfit={look} compact /></span> : <span className="d-empty">+</span>}
                <span className="d-ev">{ev ?? ""}</span>
              </button>
            );
          })}
        </div>
      </section>

      <p className="foot">
        {data.demo ? "Modo demo con datos de muestra. " : ""}
        Las prendas sin foto se muestran dibujadas; con su foto de estudio aparecerán tal cual. Versículos en RVR 1909, de dominio público.
      </p>
    </main>
  );
}
