"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { eventOf, phaseOf, PREVIEW_DATES, PREVIEW_HOURS, seasonOf, type DayContext, type Phase, type Wx } from "@/lib/context";
import { resolveTheme } from "@/lib/context/theme";
import type { Prefs } from "@/lib/types";
import { updatePrefs } from "@/app/(app)/actions";
import { Sheet } from "@/components/ui/Sheet";
import { useInstallCapture } from "./Install";

export interface Preview { dateKey: string; timeKey: "auto" | Phase; wx: "auto" | Wx }

interface AppState {
  demo: boolean;
  /** Se pueden crear fotos con IA (hay clave en el servidor). */
  aiImages: boolean;
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  preview: Preview;
  setPreview: (p: Partial<Preview>) => void;
  ctx: DayContext;
  dark: boolean;
  toast: (t: string) => void;
  openSheet: (content: ReactNode, label: string) => void;
  closeSheet: () => void;
}

const Ctx = createContext<AppState | null>(null);
export const useApp = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp fuera de AppProvider");
  return v;
};

function computeCtx(now: Date, preview: Preview): DayContext {
  let date = now;
  if (preview.dateKey !== "auto" && PREVIEW_DATES[preview.dateKey]) {
    const [m, d] = PREVIEW_DATES[preview.dateKey]!.md;
    date = new Date(now.getFullYear(), m, d, now.getHours(), now.getMinutes());
  }
  const hour = preview.timeKey === "auto" ? now.getHours() + now.getMinutes() / 60 : PREVIEW_HOURS[preview.timeKey].h;
  return { date, hour, season: seasonOf(date.getMonth()), event: eventOf(date), phase: phaseOf(hour) };
}

export function AppProvider({ initialPrefs, demo, aiImages = false, children }: { initialPrefs: Prefs; demo: boolean; aiImages?: boolean; children: ReactNode }) {
  const [prefs, setPrefsState] = useState(initialPrefs);
  const [preview, setPreviewState] = useState<Preview>({ dateKey: "auto", timeKey: "auto", wx: "auto" });
  const [now, setNow] = useState(() => new Date());
  const [systemDark, setSystemDark] = useState(false);
  const [toastText, setToastText] = useState("");
  const [toastOn, setToastOn] = useState(false);
  const [sheet, setSheet] = useState<{ content: ReactNode; label: string } | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const toastTimer = useRef(0);
  useInstallCapture();

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    const mq = matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const on = () => setSystemDark(mq.matches);
    mq.addEventListener("change", on);
    return () => { clearInterval(id); mq.removeEventListener("change", on); };
  }, []);

  const ctx = useMemo(() => computeCtx(now, preview), [now, preview]);
  const dark = prefs.theme === "dark" || (prefs.theme === "auto" && systemDark);

  // Aplica tinte y acento a toda la página.
  useEffect(() => {
    const { paper, accent } = resolveTheme({ season: ctx.season, event: ctx.event, dark, accent: prefs.accent, neutral: prefs.neutral });
    const root = document.documentElement;
    root.dataset.dark = String(dark);
    root.style.setProperty("--paper", paper);
    root.style.setProperty("--accent", accent);
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", paper));
    try { localStorage.setItem("atelier:look", JSON.stringify({ dark, paper, accent, theme: prefs.theme })); } catch {}
  }, [ctx.season, ctx.event, dark, prefs.accent, prefs.neutral, prefs.theme]);

  const toast = useCallback((t: string) => {
    setToastText(t); setToastOn(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastOn(false), 2400);
  }, []);

  const setPrefs = useCallback((p: Partial<Prefs>) => {
    setPrefsState((cur) => ({ ...cur, ...p }));
    if (!demo) {
      updatePrefs(p).then((r) => { if (!r.ok) toast("No se pudo guardar el ajuste"); });
    }
  }, [demo, toast]);

  const setPreview = useCallback((p: Partial<Preview>) => setPreviewState((cur) => ({ ...cur, ...p })), []);
  const openSheet = useCallback((content: ReactNode, label: string) => { setSheet({ content, label }); setSheetOpen(true); }, []);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const value: AppState = { demo, aiImages, prefs, setPrefs, preview, setPreview, ctx, dark, toast, openSheet, closeSheet };

  return (
    <Ctx.Provider value={value}>
      {children}
      <Sheet open={sheetOpen} label={sheet?.label ?? ""} onClose={closeSheet} onClosed={() => setSheet(null)}>
        {sheet?.content}
      </Sheet>
      <div className={`toast${toastOn ? " on" : ""}`} role="status" aria-live="polite">{toastText}</div>
    </Ctx.Provider>
  );
}
