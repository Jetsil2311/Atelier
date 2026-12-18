import type { WxIcon } from "@/lib/weather";

export function WxGlyph({ kind, size, sw = 1.1 }: { kind: WxIcon; size: number; sw?: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: sw, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  const cloud = (y = 0) => <path d={`M7 ${18 - y}a4 4 0 0 1-.6-7.95A5.6 5.6 0 0 1 17.2 ${9 - y}a4.5 4.5 0 0 1 .3 9z`} />;
  if (kind === "sun") {
    return (
      <svg {...p}>
        <circle cx="12" cy="12" r="4" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
          return <path key={i} d={`M${(12 + c * 6.8).toFixed(2)} ${(12 + s * 6.8).toFixed(2)}L${(12 + c * 9.2).toFixed(2)} ${(12 + s * 9.2).toFixed(2)}`} />;
        })}
      </svg>
    );
  }
  if (kind === "cloud") return <svg {...p}>{cloud()}</svg>;
  if (kind === "flake") {
    return (
      <svg {...p}>
        {[0, 1, 2].map((q) => {
          const a = (q * Math.PI) / 3, c = Math.cos(a) * 9, s = Math.sin(a) * 9;
          return <path key={q} d={`M${(12 - c).toFixed(2)} ${(12 - s).toFixed(2)}L${(12 + c).toFixed(2)} ${(12 + s).toFixed(2)}`} />;
        })}
      </svg>
    );
  }
  if (kind === "snow") return <svg {...p}>{cloud(4)}<path d="M8 18h.01M12 19.5h.01M16 18h.01M10 21.5h.01M14 21.5h.01" /></svg>;
  if (kind === "storm") return <svg {...p}>{cloud(3.5)}<path d="M12.5 15.5l-2 3.5h3l-2 3.5" /></svg>;
  return <svg {...p}>{cloud(3.5)}<path d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" /></svg>;
}

export function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 20.5s-7.5-4.6-9-9.6C2 7.4 4.3 4.8 7.2 4.8c1.9 0 3.5 1 4.8 2.8 1.3-1.8 2.9-2.8 4.8-2.8 2.9 0 5.2 2.6 4.2 6.1-1.5 5-9 9.6-9 9.6z" />
    </svg>
  );
}
