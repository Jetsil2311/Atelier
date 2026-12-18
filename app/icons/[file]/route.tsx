import { ImageResponse } from "next/og";

// Íconos de la app instalada: un gancho fino sobre papel, con el punto del acento.
const ICONS: Record<string, { size: number; scale: number; round: boolean }> = {
  "icon-192.png": { size: 192, scale: 0.62, round: false },
  "icon-512.png": { size: 512, scale: 0.62, round: false },
  // "maskable": el sistema recorta en círculo o gota; el dibujo va dentro de la zona segura.
  "maskable-512.png": { size: 512, scale: 0.46, round: false },
  "apple-touch-icon.png": { size: 180, scale: 0.6, round: false },
  "favicon-32.png": { size: 32, scale: 0.86, round: true },
};

export function generateStaticParams() {
  return Object.keys(ICONS).map((file) => ({ file }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const spec = ICONS[file];
  if (!spec) return new Response("No encontrado", { status: 404 });
  const { size, scale, round } = spec;
  const art = Math.round(size * scale);
  const stroke = size <= 32 ? 2.1 : 1.25;
  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
        background: "#F2F0EC", borderRadius: round ? "22%" : 0,
      }}>
        <svg width={art} height={art} viewBox="0 0 24 24" fill="none" stroke="#1C1A18" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 6.4a2.1 2.1 0 1 1 2.1 2.1c-1.2 0-2.1.9-2.1 2v1.1" />
          <path d="M12 11.5 3.7 17.3a1 1 0 0 0 .6 1.8h15.4a1 1 0 0 0 .6-1.8L12 11.5z" />
          {size > 32 && <circle cx="12" cy="21.6" r="0.75" fill="#A8606C" stroke="none" />}
        </svg>
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=604800, immutable" } },
  );
}
