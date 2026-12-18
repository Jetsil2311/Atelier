// Texturas de tela, sombreado y sombra compartidos por todas las prendas dibujadas.
export function GarmentDefs() {
  return (
    <svg className="defs" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="p-denim" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <line x1="0" y1="0" x2="0" y2="3" stroke="#fff" strokeOpacity=".17" strokeWidth="1" />
          <line x1="1.7" y1="0" x2="1.7" y2="3" stroke="#000" strokeOpacity=".11" strokeWidth=".8" />
        </pattern>
        <pattern id="p-corduroy" width="3.4" height="3.4" patternUnits="userSpaceOnUse">
          <line x1="1" y1="0" x2="1" y2="3.4" stroke="#000" strokeOpacity=".18" strokeWidth="1.4" />
          <line x1="2.6" y1="0" x2="2.6" y2="3.4" stroke="#fff" strokeOpacity=".14" strokeWidth=".8" />
        </pattern>
        <pattern id="p-knit" width="3.2" height="3.2" patternUnits="userSpaceOnUse">
          <line x1=".9" y1="0" x2=".9" y2="3.2" stroke="#000" strokeOpacity=".15" strokeWidth="1.1" />
          <line x1="2.4" y1="0" x2="2.4" y2="3.2" stroke="#fff" strokeOpacity=".24" strokeWidth="1" />
        </pattern>
        <pattern id="p-cotton" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
          <line x1="0" y1="1.2" x2="2.4" y2="1.2" stroke="#000" strokeOpacity=".06" strokeWidth=".6" />
          <line x1="1.2" y1="0" x2="1.2" y2="2.4" stroke="#000" strokeOpacity=".05" strokeWidth=".6" />
        </pattern>
        <pattern id="p-linen" width="4" height="4" patternUnits="userSpaceOnUse">
          <line x1="0" y1="1" x2="4" y2="1.3" stroke="#000" strokeOpacity=".07" strokeWidth=".7" />
          <line x1="2" y1="0" x2="2.3" y2="4" stroke="#000" strokeOpacity=".06" strokeWidth=".7" />
        </pattern>
        <pattern id="p-wool" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3" stroke="#000" strokeOpacity=".10" strokeWidth=".9" />
          <line x1="1.5" y1="0" x2="1.5" y2="3" stroke="#fff" strokeOpacity=".10" strokeWidth=".7" />
        </pattern>
        <pattern id="p-suede" width="2" height="2" patternUnits="userSpaceOnUse">
          <circle cx=".6" cy=".6" r=".35" fill="#000" fillOpacity=".08" />
          <circle cx="1.5" cy="1.4" r=".3" fill="#fff" fillOpacity=".08" />
        </pattern>
        {(["nylon", "silk", "satin"] as const).map((k) => (
          <linearGradient key={k} id={`p-${k}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".04" />
            <stop offset=".24" stopColor="#fff" stopOpacity={k === "nylon" ? ".34" : ".42"} />
            <stop offset=".42" stopColor="#fff" stopOpacity="0" />
            <stop offset=".72" stopColor="#000" stopOpacity=".08" />
            <stop offset="1" stopColor="#000" stopOpacity=".22" />
          </linearGradient>
        ))}
        <linearGradient id="p-leather" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".38" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".26" />
        </linearGradient>
        <linearGradient id="shade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".13" />
          <stop offset="1" stopColor="#000" stopOpacity=".17" />
        </linearGradient>
        <filter id="drop" x="-12%" y="-10%" width="124%" height="128%">
          <feDropShadow dx="0" dy="2.6" stdDeviation="3.2" floodColor="#000" floodOpacity=".24" />
        </filter>
      </defs>
    </svg>
  );
}
