// Prendas dibujadas en SVG (flat-lay). Cuando hay foto de estudio, Flatlay usa la foto.
import type { ReactNode } from "react";
import type { Category, Fabric } from "@/lib/types";

export function shade(hexColor: string, amt: number): string {
  const n = parseInt(hexColor.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function Layer({ d, c, k, children }: { d: string; c: string; k: Fabric; children?: ReactNode }) {
  return (
    <>
      <path d={d} fill={c} />
      <path d={d} fill={`url(#p-${k})`} />
      <path d={d} fill="url(#shade)" />
      <path d={d} fill="none" stroke="rgba(0,0,0,.30)" strokeWidth="1" strokeLinejoin="round" />
      {children}
    </>
  );
}
const Stitch = ({ d, k }: { d: string; k: Fabric }) => (
  <path d={d} fill="none" stroke={k === "denim" ? "rgba(255,232,180,.62)" : "rgba(255,255,255,.30)"} strokeWidth=".9" strokeDasharray="2.2 2" strokeLinecap="round" />
);
const Seam = ({ d, a = 0.3 }: { d: string; a?: number }) => (
  <path d={d} fill="none" stroke={`rgba(0,0,0,${a})`} strokeWidth="1" strokeLinecap="round" />
);
const Button = ({ cx, cy, r = 3 }: { cx: number; cy: number; r?: number }) => (
  <circle cx={cx} cy={cy} r={r} fill="#d8c8a2" stroke="rgba(0,0,0,.45)" strokeWidth=".8" />
);

function Jacket({ c, k }: { c: string; k: Fabric }) {
  const torso = "M62 34 L100 14 L130 30 L160 14 L198 34 L204 104 L208 234 L52 234 L56 104 Z";
  return (
    <>
      <Layer d="M62 34 L22 54 L2 192 L40 200 L62 104 Z" c={c} k={k} />
      <Layer d="M198 34 L238 54 L258 192 L220 200 L198 104 Z" c={c} k={k} />
      <Layer d={torso} c={c} k={k}>
        <Seam d="M130 30 L130 234" a={0.35} />
        <Seam d="M62 58 Q130 74 198 58" a={0.22} />
        <Seam d="M52 214 L208 214" a={0.25} />
        <Seam d="M72 86 h38 v36 h-38 Z" /><Seam d="M150 86 h38 v36 h-38 Z" />
        <Seam d="M72 96 h38" a={0.25} /><Seam d="M150 96 h38" a={0.25} />
        <Stitch d="M75 89 h32" k={k} /><Stitch d="M153 89 h32" k={k} />
        <Stitch d="M56 210 L204 210" k={k} /><Stitch d="M126 36 L126 230" k={k} />
        <Seam d="M4 178 L43 187" a={0.25} /><Seam d="M257 178 L218 187" a={0.25} />
      </Layer>
      <Layer d="M100 14 L130 30 L114 64 L80 40 Z" c={c} k={k}><Stitch d="M98 20 L128 34" k={k} /></Layer>
      <Layer d="M160 14 L130 30 L146 64 L180 40 Z" c={c} k={k}><Stitch d="M162 20 L132 34" k={k} /></Layer>
      {[72, 112, 152, 192].map((y) => <Button key={y} cx={130} cy={y} />)}
    </>
  );
}

function Knit({ c, k }: { c: string; k: Fabric }) {
  const body = "M80 10 L44 26 L8 176 L46 188 L58 108 L56 214 L164 214 L162 108 L174 188 L212 176 L176 26 L140 10 Q110 46 80 10 Z";
  const hem = "M56 198 L164 198 L164 214 L56 214 Z";
  return (
    <Layer d={body} c={c} k={k}>
      <path d={hem} fill="rgba(0,0,0,.10)" />
      <path d={hem} fill="url(#p-knit)" />
      <path d="M80 10 Q110 46 140 10" fill="none" stroke="rgba(0,0,0,.20)" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M80 10 Q110 46 140 10" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="1" strokeDasharray="1 2.2" />
      <Seam d="M56 198 L164 198" a={0.22} /><Seam d="M9 165 L47 177" a={0.2} /><Seam d="M211 165 L173 177" a={0.2} />
    </Layer>
  );
}

function Trousers({ c, k }: { c: string; k: Fabric }) {
  const band = "M22 0 L128 0 L128 15 L22 15 Z";
  return (
    <Layer d="M22 0 L128 0 L150 300 L84 300 L75 108 L66 300 L0 300 Z" c={c} k={k}>
      <path d={band} fill="rgba(0,0,0,.13)" />
      <Seam d={band} />
      <Seam d="M75 15 L75 108" a={0.35} />
      <Seam d="M27 17 Q42 40 39 62" a={0.25} /><Seam d="M123 17 Q108 40 111 62" a={0.25} />
      <path d="M40 70 L27 296" stroke="rgba(255,255,255,.16)" strokeWidth="1.2" fill="none" />
      <path d="M110 70 L123 296" stroke="rgba(255,255,255,.16)" strokeWidth="1.2" fill="none" />
      {k === "denim" && <><Stitch d="M30 296 L26 60" k={k} /><Stitch d="M120 296 L124 60" k={k} /></>}
      <circle cx="75" cy="7.5" r="2.6" fill="rgba(0,0,0,.4)" />
    </Layer>
  );
}

function Loafer({ c, k }: { c: string; k: Fabric }) {
  return (
    <Layer d="M23 0 Q44 4 45 38 L43 88 Q41 104 23 104 Q5 104 3 88 L1 38 Q2 4 23 0 Z" c={c} k={k}>
      <path d="M10 62 Q23 52 36 62 L35 86 Q23 95 11 86 Z" fill="rgba(0,0,0,.52)" />
      <Seam d="M5 32 Q23 22 41 32" a={0.28} />
      <Seam d="M7 54 H39" a={0.22} />
      <rect x="17" y="51" width="12" height="4.4" rx="1.5" fill="rgba(255,255,255,.2)" />
    </Layer>
  );
}
function Shoes({ c, k }: { c: string; k: Fabric }) {
  return (
    <>
      <g transform="translate(0 8) rotate(6)"><Loafer c={c} k={k} /></g>
      <g transform="translate(50 0) rotate(-3)"><Loafer c={c} k={k} /></g>
    </>
  );
}

function Bag({ c, k }: { c: string; k: Fabric }) {
  const body = "M0 44 Q0 32 12 32 H108 Q120 32 120 44 V104 Q120 116 108 116 H12 Q0 116 0 104 Z";
  const flap = "M0 44 Q0 32 12 32 H108 Q120 32 120 44 V64 Q60 96 0 64 Z";
  return (
    <>
      <path d="M32 33 C32 -12 88 -12 88 33" fill="none" stroke={shade(c, -0.28)} strokeWidth="6" strokeLinecap="round" />
      <path d="M32 33 C32 -12 88 -12 88 33" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="1.4" strokeLinecap="round" />
      <Layer d={body} c={c} k={k} />
      <Layer d={flap} c={c} k={k}><Stitch d="M6 44 Q6 36 14 36 H106 Q114 36 114 44 V60 Q60 90 6 60 Z" k={k} /></Layer>
      <Button cx={60} cy={79} r={5} />
    </>
  );
}

function Dress({ c, k }: { c: string; k: Fabric }) {
  return (
    <>
      <Layer d="M78 10 L96 4 Q110 22 124 4 L142 10 L150 62 Q140 80 146 96 L196 290 Q110 306 24 290 L74 96 Q80 80 70 62 Z" c={c} k={k}>
        <Seam d="M74 96 Q110 108 146 96" a={0.25} />
        <Seam d="M96 4 Q110 30 124 4" a={0.35} />
      </Layer>
      <Layer d="M70 62 L50 74 L60 110 L76 100 Z" c={c} k={k} />
      <Layer d="M150 62 L170 74 L160 110 L144 100 Z" c={c} k={k} />
    </>
  );
}

function Scarf({ c, k }: { c: string; k: Fabric }) {
  return (
    <>
      <Layer d="M40 20 Q110 0 180 20 L176 50 Q110 32 44 50 Z" c={c} k={k} />
      <Layer d="M60 44 L98 40 L112 200 L74 206 Z" c={c} k={k}>
        <Seam d="M74 206 L72 222 M84 205 L83 222 M94 203 L94 220 M104 202 L106 219" a={0.4} />
      </Layer>
      <Layer d="M120 42 L158 46 L146 176 L108 172 Z" c={shade(c, -0.06)} k={k}>
        <Seam d="M108 172 L105 188 M118 173 L116 189 M128 174 L128 190 M138 175 L139 191" a={0.4} />
      </Layer>
    </>
  );
}

export const DRAW: Partial<Record<Category, (p: { c: string; k: Fabric }) => ReactNode>> = {
  outer: Jacket, top: Knit, bottom: Trousers, shoes: Shoes, bag: Bag, dress: Dress, accessory: Scarf,
};
