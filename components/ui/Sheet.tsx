"use client";
import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

// Hoja inferior accesible: foco atrapado, Escape cierra, arrastrar hacia abajo cierra.
export function Sheet({ open, label, onClose, onClosed, children }: {
  open: boolean; label: string; onClose: () => void; onClosed: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const drag = useRef<{ y0: number; dy: number } | null>(null);

  useEffect(() => {
    const el = ref.current!;
    if (open) {
      returnTo.current = document.activeElement as HTMLElement;
      el.scrollTop = 0;
      const t = window.setTimeout(() => el.focus(), 60);
      document.body.style.overflow = "hidden";
      return () => clearTimeout(t);
    }
    document.body.style.overflow = "";
    returnTo.current?.focus?.();
    const t = window.setTimeout(onClosed, 500);
    return () => clearTimeout(t);
  }, [open, onClosed]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onClose(); return; }
      if (e.key !== "Tab") return;
      const f = ref.current!.querySelectorAll<HTMLElement>('button:not([disabled]),[href],input,select,[tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      const first = f[0]!, last = f[f.length - 1]!;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const down = (e: PointerEvent) => { drag.current = { y0: e.clientY, dy: 0 }; (e.target as Element).setPointerCapture(e.pointerId); ref.current!.classList.add("dragging"); };
  const move = (e: PointerEvent) => {
    if (!drag.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.y0);
    ref.current!.style.transform = `translate(-50%, ${drag.current.dy}px)`;
  };
  const up = () => {
    const d = drag.current; drag.current = null;
    const el = ref.current!; el.classList.remove("dragging"); el.style.transform = "";
    if (d && d.dy > 90) onClose();
  };

  return (
    <>
      <div className={`scrim${open ? " on" : ""}`} onClick={onClose} aria-hidden="true" />
      <div ref={ref} className={`sheet${open ? " on" : ""}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} aria-hidden={!open}>
        <button className="grab" aria-label="Cerrar" onClick={onClose} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        {children}
      </div>
    </>
  );
}
