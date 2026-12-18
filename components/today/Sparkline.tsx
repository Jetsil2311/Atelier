// Curva de temperatura por hora (6:00 a 22:00).
function smooth(pts: [number, number][]): string {
  let d = `M${pts[0]![0].toFixed(1)} ${pts[0]![1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[i + 2] ?? p2, t = 0.18;
    d += ` C${(p1[0] + (p2[0] - p0[0]) * t).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) * t).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) * t).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) * t).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

const MARKS: [number, string][] = [[1, "7 am"], [6, "12 pm"], [9, "3 pm"], [14, "8 pm"]];

export function Sparkline({ curve, nowIndex }: { curve: number[]; nowIndex: number }) {
  const W = 342, pad = 6, n = curve.length, top = 24, bot = 78;
  const min = Math.min(...curve), max = Math.max(...curve);
  const pts = curve.map((v, i) => [pad + (i * (W - 2 * pad)) / (n - 1), bot - ((v - min) / Math.max(1, max - min)) * (bot - top)] as [number, number]);
  const line = smooth(pts);
  const area = `${line} L${pts[n - 1]![0]} 100 L${pts[0]![0]} 100 Z`;
  const iMax = curve.indexOf(max), pm = pts[iMax]!, pn = pts[Math.min(nowIndex, n - 1)]!;
  const label = `Temperatura de hoy: ${MARKS.map(([i, t]) => `${t} ${curve[i]}°`).join(", ")}. Máxima ${max}°.`;
  return (
    <svg className="spark" viewBox="0 0 342 130" role="img" aria-label={label}>
      <defs>
        <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity=".22" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[30, 54, 78].map((y) => <line key={y} x1="0" x2="342" y1={y} y2={y} stroke="var(--hair)" strokeWidth=".6" strokeDasharray="1 4" />)}
      <path d={area} fill="url(#sg)" />
      <path d={line} fill="none" stroke="var(--ink)" strokeWidth="1.3" strokeLinecap="round" />
      <line x1={pm[0]} x2={pm[0]} y1={pm[1] + 6} y2="100" stroke="var(--hair)" strokeWidth=".7" />
      <circle cx={pm[0]} cy={pm[1]} r="3" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.1" />
      <text x={pm[0]} y={pm[1] - 10} textAnchor="middle" style={{ font: "400 15px var(--f-display)", fill: "var(--ink)" }}>{max}°</text>
      <circle cx={pn[0]} cy={pn[1]} r="8" fill="var(--accent)" fillOpacity=".18" />
      <circle cx={pn[0]} cy={pn[1]} r="3.8" fill="var(--accent)" />
      {MARKS.map(([i, t]) => (
        <g key={t}>
          <text x={pts[i]![0]} y="116" textAnchor="middle" style={{ font: "500 10px var(--f-ui)", letterSpacing: ".12em", fill: "var(--ink-3)" }}>{t.toUpperCase()}</text>
          <text x={pts[i]![0]} y="129" textAnchor="middle" style={{ font: "400 11.5px var(--f-ui)", fill: "var(--ink-2)" }}>{curve[i]}°</text>
        </g>
      ))}
    </svg>
  );
}
