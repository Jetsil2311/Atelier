import type { Fabric } from "@/lib/types";

// Textura CSS para muestras de color (paletas, puntos).
export const TEX: Record<Fabric, string> = {
  denim: "repeating-linear-gradient(32deg,rgba(255,255,255,.16) 0 1px,transparent 1px 3px)",
  corduroy: "repeating-linear-gradient(90deg,rgba(0,0,0,.16) 0 1.4px,rgba(255,255,255,.1) 1.4px 3.4px)",
  knit: "repeating-linear-gradient(90deg,rgba(0,0,0,.14) 0 1px,rgba(255,255,255,.2) 1px 3px)",
  nylon: "linear-gradient(135deg,rgba(255,255,255,.4),transparent 45%,rgba(0,0,0,.2))",
  silk: "linear-gradient(135deg,rgba(255,255,255,.45),transparent 40%,rgba(0,0,0,.18))",
  satin: "linear-gradient(135deg,rgba(255,255,255,.5),transparent 38%,rgba(0,0,0,.2))",
  wool: "repeating-linear-gradient(45deg,rgba(0,0,0,.1) 0 1px,transparent 1px 3px)",
  leather: "linear-gradient(135deg,rgba(255,255,255,.4),transparent 50%,rgba(0,0,0,.25))",
  suede: "radial-gradient(rgba(0,0,0,.08) 30%,transparent 31%) 0 0/2px 2px",
  cotton: "repeating-linear-gradient(0deg,rgba(0,0,0,.07) 0 1px,transparent 1px 3px)",
  linen: "repeating-linear-gradient(0deg,rgba(0,0,0,.06) 0 1px,transparent 1px 4px),repeating-linear-gradient(90deg,rgba(0,0,0,.05) 0 1px,transparent 1px 4px)",
};
