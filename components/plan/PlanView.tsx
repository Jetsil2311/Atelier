"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/app/AppProvider";
import { orderedPieces, pieceColor } from "@/components/garments/Flatlay";
import { LookImage } from "@/components/garments/LookImage";
import { WxGlyph } from "@/components/ui/icons";
import { OutfitBuilder } from "@/components/closet/OutfitBuilder";
import { SuggestSheet, type LookCtx } from "@/components/closet/OutfitSheets";
import { MONTHS, WEEKDAYS, WEEKDAYS_SHORT, addDays, isoDay } from "@/lib/context";
import { parseDay, weatherWarning } from "@/lib/format";
import { dayBrief } from "@/lib/closet/outfit";
import { dayWhy, type DayWx, type Weather } from "@/lib/weather";
import { savePlanDay } from "@/app/(app)/actions";
import type { ClosetData, Outfit, Plan } from "@/lib/types";
import { DaySheet, LookPickSheet, dayTitle } from "./DaySheet";

type Mode = "semana" | "mes";
const HEAD = ["L", "M", "M", "J", "V", "S", "D"];

/** Lunes de la semana de `d` (la semana empieza en lunes). */
function monday(d: Date): Date {
  return addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12), -((d.getDay() + 6) % 7));
}

export function PlanView({ closet, plans: initialPlans, range, weather }: {
  closet: ClosetData; plans: Plan[]; range: { from: string; to: string }; weather: Weather;
}) {
  const { openSheet, closeSheet, toast } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const todayIso = isoDay(new Date());
  const asked = params.get("d");
  const startDay = asked && asked >= range.from && asked <= range.to ? asked : todayIso;

  const [mode, setMode] = useState<Mode>(params.get("vista") === "mes" ? "mes" : "semana");
  // La semana son siete días a partir de hoy (o del día que se pidió).
  const [week, setWeek] = useState(() => {
    const soon = startDay >= todayIso && startDay < isoDay(addDays(parseDay(todayIso), 7));
    return parseDay(soon ? todayIso : startDay);
  });
  const [month, setMonth] = useState(() => { const d = parseDay(startDay); return new Date(d.getFullYear(), d.getMonth(), 1, 12); });
  const [outfits, setOutfits] = useState(closet.outfits);
  const [plans, setPlans] = useState(initialPlans);

  const byId = useMemo(() => new Map(outfits.map((o) => [o.id, o])), [outfits]);
  const planOf = useMemo(() => new Map(plans.map((p) => [p.day, p])), [plans]);
  const wxOf = useMemo(() => new Map(weather.forecast.map((d) => [d.date, d])), [weather.forecast]);
  const lookOf = (day: string) => { const id = planOf.get(day)?.outfitId; return id ? byId.get(id) : undefined; };

  // Las acciones leen siempre el estado más reciente, aunque la hoja se haya abierto antes.
  const latest = useRef({ plans, outfits });
  latest.current = { plans, outfits };

  /** Cambia un día en pantalla y en la base; si falla, lo regresa. */
  async function patchDay(day: string, change: Partial<Plan>, msg: string) {
    const prev = latest.current.plans;
    const was = prev.find((p) => p.day === day) ?? { day, outfitId: null, eventTitle: null, eventKind: null };
    const next = { ...was, ...change };
    const empty = !next.outfitId && !next.eventTitle && !next.eventKind;
    setPlans([...prev.filter((p) => p.day !== day), ...(empty ? [] : [next])]);
    toast(msg);
    const r = await savePlanDay({ day, ...change });
    if (!r.ok) { setPlans(prev); toast("No se pudo guardar el plan"); }
  }

  const ctxFor = (wx: DayWx | undefined): LookCtx => ({
    items: closet.items, wishes: closet.wishes, palettes: closet.palettes, outfits: latest.current.outfits,
    weather: wx ? dayBrief(wx) : { now: weather.now, hi: weather.hi, lo: weather.lo, wx: weather.wx, rainProb: weather.rainProb },
    weatherWhy: wx ? dayWhy(wx) : "",
    onSaved: (o, replacedId) => setOutfits((xs) => {
      const i = xs.findIndex((x) => x.id === (replacedId ?? o.id));
      return i >= 0 ? xs.map((x, j) => (j === i ? o : x)) : [o, ...xs];
    }),
    onRemoved: (id) => setOutfits((xs) => xs.filter((x) => x.id !== id)),
  });

  function openDay(day: string) {
    const wx = wxOf.get(day);
    const ctx = ctxFor(wx);
    const d = parseDay(day);
    const when = day === todayIso ? "hoy" : `el ${WEEKDAYS[d.getDay()]}`;
    const setLook = (id: string | null) => patchDay(day, { outfitId: id }, id ? `Look puesto ${when}` : "Look quitado");
    const plan = () => latest.current.plans.find((p) => p.day === day);
    openSheet(
      <DaySheet day={day} todayIso={todayIso} wx={wx} plan={plan()} look={lookOf(day)} actions={{
        setLook,
        setEvent: (title, kind) => patchDay(day, { eventTitle: title, eventKind: kind }, title ? "Evento guardado" : "Evento quitado"),
        pickLook: () => openSheet(
          <LookPickSheet day={day} todayIso={todayIso} wx={wx} outfits={latest.current.outfits} current={plan()?.outfitId ?? null}
            onPick={(id) => { closeSheet(); void setLook(id); }} />,
          "Elegir look",
        ),
        suggest: () => openSheet(
          <SuggestSheet ctx={ctx} preset={{ occasion: plan()?.eventKind ?? null }}
            use={{ heading: `¿Qué se te antoja para ${when}?`, label: `Ponerlo ${when}`, run: (o) => void setLook(o.id) }} />,
          "Sugerir un look",
        ),
        build: () => openSheet(
          <OutfitBuilder items={closet.items} wishes={closet.wishes} weather={ctx.weather}
            onSaved={(o, replacedId) => { ctx.onSaved(o, replacedId); void setLook(o.id); }} />,
          "Armar un look",
        ),
      }} />,
      dayTitle(day, todayIso),
    );
  }

  // Desde Hoy se llega con ?d=AAAA-MM-DD: se abre ese día.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !asked || asked !== startDay) return;
    opened.current = true;
    openDay(asked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (m: Mode) => {
    setMode(m);
    if (m === "mes") setMonth(new Date(week.getFullYear(), week.getMonth(), 1, 12));
    else {
      const first = new Date(month.getFullYear(), month.getMonth(), 1, 12);
      setWeek(month.getMonth() === new Date().getMonth() && month.getFullYear() === new Date().getFullYear() ? parseDay(todayIso) : first);
    }
    router.replace(m === "mes" ? "/plan?vista=mes" : "/plan", { scroll: false });
  };

  // Navegación dentro del rango que se cargó.
  const weekDays = Array.from({ length: 7 }, (_, i) => isoDay(addDays(week, i)));
  const canPrevWeek = weekDays[0]! > range.from;
  const canNextWeek = weekDays[6]! < range.to;
  const monthFirst = isoDay(month);
  const monthLast = isoDay(new Date(month.getFullYear(), month.getMonth() + 1, 0, 12));
  const canPrevMonth = monthFirst > range.from;
  const canNextMonth = monthLast < range.to;

  const weekLabel = (() => {
    const a = parseDay(weekDays[0]!), b = parseDay(weekDays[6]!);
    return a.getMonth() === b.getMonth()
      ? `Del ${a.getDate()} al ${b.getDate()} de ${MONTHS[b.getMonth()]}`
      : `Del ${a.getDate()} de ${MONTHS[a.getMonth()]} al ${b.getDate()} de ${MONTHS[b.getMonth()]}`;
  })();

  const gridDays = (() => {
    const start = monday(month);
    const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0, 12);
    const cells = Math.ceil(((lastDay.getTime() - start.getTime()) / 864e5 + 1) / 7) * 7;
    return Array.from({ length: cells }, (_, i) => addDays(start, i));
  })();

  const monthEvents = plans
    .filter((p) => p.day >= monthFirst && p.day <= monthLast && (p.eventTitle || p.eventKind))
    .sort((a, b) => a.day.localeCompare(b.day));
  const plannedInWeek = weekDays.filter((d) => lookOf(d)).length;

  return (
    <main className="screen plan">
      <header className="page-head">
        <p className="eyebrow">Plan</p>
        <h1>{mode === "semana" ? (weekDays[0] === todayIso ? "Tu semana" : "Otra semana") : `${MONTHS[month.getMonth()]![0]!.toUpperCase()}${MONTHS[month.getMonth()]!.slice(1)}`}</h1>
      </header>

      <div className="seg seg-views" role="tablist" aria-label="Vista del plan">
        <button role="tab" aria-selected={mode === "semana"} aria-pressed={mode === "semana"} onClick={() => go("semana")}>Semana</button>
        <button role="tab" aria-selected={mode === "mes"} aria-pressed={mode === "mes"} onClick={() => go("mes")}>Mes</button>
      </div>

      {mode === "semana" ? (
        <section aria-label="Semana">
          <div className="cal-nav">
            <button className="arrow" aria-label="Semana anterior" disabled={!canPrevWeek} onClick={() => setWeek(addDays(week, -7))}>‹</button>
            <p><span>{weekLabel}</span><span className="sub">{plannedInWeek === 0 ? "Sin looks todavía" : plannedInWeek === 7 ? "Toda la semana lista" : `${plannedInWeek} de 7 días con look`}</span></p>
            <button className="arrow" aria-label="Semana siguiente" disabled={!canNextWeek} onClick={() => setWeek(addDays(week, 7))}>›</button>
          </div>
          {!weekDays.includes(todayIso) && (
            <button className="link back-today" onClick={() => setWeek(parseDay(todayIso))}>Volver a hoy</button>
          )}
          <ul className="days">
            {weekDays.map((day, i) => {
              const d = parseDay(day), wx = wxOf.get(day), look = lookOf(day), plan = planOf.get(day);
              const warn = look && wx ? weatherWarning(look, wx) : null;
              const ev = plan?.eventTitle || plan?.eventKind;
              return (
                <li key={day} className="rise" style={{ ["--i" as string]: i }}>
                  <button className={`day-row${day === todayIso ? " today" : ""}${day < todayIso ? " past" : ""}`} onClick={() => openDay(day)}>
                    <span className="dr-date"><b>{d.getDate()}</b><span>{day === todayIso ? "hoy" : WEEKDAYS_SHORT[d.getDay()]}</span></span>
                    <span className="dr-body">
                      <span className="dr-wx">
                        {wx ? <><WxGlyph kind={wx.icon} size={14} sw={1.2} />{wx.hi}° · {wx.lo}°</> : day < todayIso ? "" : "Sin pronóstico"}
                      </span>
                      {ev && <span className="dr-ev">{ev}</span>}
                      <span className={`dr-look${look ? "" : " none"}`}>{look ? look.title : day < todayIso ? "Sin look" : "Elegir look"}</span>
                      {warn && <span className="warn-line">{warn}</span>}
                    </span>
                    <span className="dr-th" aria-hidden="true">{look ? <LookImage outfit={look} compact /> : <span className="plus">+</span>}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : (
        <section aria-label="Mes">
          <div className="cal-nav">
            <button className="arrow" aria-label="Mes anterior" disabled={!canPrevMonth} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1, 12))}>‹</button>
            <p><span>{MONTHS[month.getMonth()]} {month.getFullYear()}</span><span className="sub">Toca un día para planearlo</span></p>
            <button className="arrow" aria-label="Mes siguiente" disabled={!canNextMonth} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1, 12))}>›</button>
          </div>
          <div className="month" role="grid" aria-label={`${MONTHS[month.getMonth()]} ${month.getFullYear()}`}>
            {HEAD.map((h, i) => <span key={i} className="mh" aria-hidden="true">{h}</span>)}
            {gridDays.map((date) => {
              const day = isoDay(date), inMonth = date.getMonth() === month.getMonth();
              const look = lookOf(day), plan = planOf.get(day), wx = wxOf.get(day);
              const warn = look && wx ? weatherWarning(look, wx) : null;
              const ev = plan?.eventTitle || plan?.eventKind;
              const label = `${dayTitle(day, todayIso)}${wx ? `, ${wx.hi}°` : ""}${look ? `, ${look.title}` : ""}${ev ? `, ${ev}` : ""}${warn ? `, aviso: ${warn}` : ""}`;
              return (
                <button key={day} className={`mc${inMonth ? "" : " out"}${day === todayIso ? " today" : ""}${day < todayIso ? " past" : ""}`}
                  aria-label={label} disabled={day < range.from || day > range.to} onClick={() => openDay(day)}>
                  <span className="mc-n">{date.getDate()}</span>
                  {wx && <span className="mc-wx"><WxGlyph kind={wx.icon} size={11} sw={1.3} /></span>}
                  {look && (
                    <span className="mc-strip" aria-hidden="true">
                      {orderedPieces(look).slice(0, 4).map((p) => <i key={p.slot} style={{ background: pieceColor(p) }} />)}
                    </span>
                  )}
                  {(ev || warn) && <span className={`mc-dot${warn ? " warn" : ""}`} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <p className="month-key"><span><i className="k-strip" />look</span><span><i className="k-dot" />evento</span><span><i className="k-dot warn" />clima no le queda</span></p>

          <div className="sec-head mt"><p className="eyebrow">Eventos del mes</p></div>
          {monthEvents.length === 0 ? (
            <p className="lead quiet">Nada anotado. Toca un día para agregar una cena, la iglesia o lo que venga.</p>
          ) : (
            <ul className="ev-list">
              {monthEvents.map((p) => {
                const look = lookOf(p.day);
                return (
                  <li key={p.day}>
                    <button onClick={() => openDay(p.day)}>
                      <span className="ev-d">{dayTitle(p.day, todayIso)}</span>
                      <span className="ev-t">{p.eventTitle || p.eventKind}{p.eventKind && p.eventTitle && p.eventTitle !== p.eventKind ? ` · ${p.eventKind}` : ""}</span>
                      <span className="ev-l">{look ? look.title : "Sin look todavía"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <p className="foot">
        {closet.demo ? "Modo demo con datos de muestra. " : ""}
        El pronóstico llega hasta dos semanas adelante; los días más lejanos se planean sin clima.
      </p>
    </main>
  );
}
