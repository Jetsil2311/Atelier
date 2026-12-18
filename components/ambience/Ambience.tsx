"use client";
import { useEffect, useRef } from "react";
import { Scene, type SceneConfig, type SceneReading } from "./scene";

export function Ambience({ config, onReading }: { config: SceneConfig; onReading: (r: SceneReading) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const readingCb = useRef(onReading);
  readingCb.current = onReading;

  useEffect(() => {
    const cv = ref.current!;
    const s = new Scene(cv, (r) => readingCb.current(r));
    scene.current = s;
    // Pausa cuando no se ve (fuera de pantalla o pestaña oculta).
    const io = new IntersectionObserver(([e]) => s.setVisible(!!e?.isIntersecting), { threshold: 0 });
    io.observe(cv);
    let t = 0;
    const ro = new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(() => s.resize(), 120); });
    ro.observe(cv);
    return () => { io.disconnect(); ro.disconnect(); clearTimeout(t); s.destroy(); scene.current = null; };
  }, []);

  const key = `${config.phase}|${config.wx}|${config.season}|${config.event}|${config.paper}`;
  useEffect(() => {
    const s = scene.current;
    if (!s) return;
    s.configure(config);
    s.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return <canvas ref={ref} className="scene" aria-hidden="true" />;
}
