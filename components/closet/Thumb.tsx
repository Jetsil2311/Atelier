"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { DRAW } from "@/components/garments/drawings";
import { usePhotoJobs } from "@/lib/ai/photoJobs";
import type { Category, Fabric } from "@/lib/types";

/** Miniatura de una prenda: su foto de estudio o, si no hay, el dibujo encuadrado a su contorno. */
export function GarmentThumb({ id, category, colorHex, fabric, photoUrl: given, label, faded = false }: {
  /** Si se da, muestra la foto de estudio recién creada y un punto mientras se crea. */
  id?: string;
  category: Category; colorHex: string; fabric: Fabric; photoUrl?: string | null; label: string; faded?: boolean;
}) {
  const jobs = usePhotoJobs();
  const photoUrl = id ? jobs.photo("item", id, given) : given;
  const busy = !!id && jobs.busy("item", id);
  const g = useRef<SVGGElement>(null);
  const [box, setBox] = useState("0 0 260 260");
  useLayoutEffect(() => {
    if (!g.current) return;
    const b = g.current.getBBox();
    const pad = Math.max(b.width, b.height) * 0.08;
    const side = Math.max(b.width, b.height) + pad * 2;
    setBox(`${b.x + b.width / 2 - side / 2} ${b.y + b.height / 2 - side / 2} ${side} ${side}`);
  }, [category]);

  if (photoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <>
        <img className="thumb-img" src={photoUrl} alt={label} loading="lazy" style={faded ? { opacity: 0.6 } : undefined} />
        {busy && <span className="thumb-busy" role="status"><span className="sr-only">Creando foto de estudio</span></span>}
      </>
    );
  }
  const Draw = DRAW[category];
  return (
    <>
    {busy && <span className="thumb-busy" role="status"><span className="sr-only">Creando foto de estudio</span></span>}
    <svg viewBox={box} role="img" aria-label={label} style={faded ? { opacity: 0.6 } : undefined}>
      <g ref={g} filter="url(#drop)">{Draw && <Draw c={colorHex} k={fabric} />}</g>
    </svg>
    </>
  );
}
