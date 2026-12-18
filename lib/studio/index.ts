// Foto de estudio: todo ocurre en el teléfono. La foto no sale a ningún servicio para quitar el fondo.
// El motor está detrás de una interfaz para poder cambiarlo (por ejemplo, remove.bg desde el servidor).

export interface StudioEngine {
  name: string;
  /** Devuelve un PNG con fondo transparente. */
  removeBackground(image: Blob, onProgress?: (p: number) => void): Promise<Blob>;
}

/** Motor local: modelo ISNet en el navegador (@imgly/background-removal). La primera vez descarga el modelo (~40 MB) y luego queda en caché. */
export const localEngine: StudioEngine = {
  name: "local",
  async removeBackground(image, onProgress) {
    const { removeBackground } = await import("@imgly/background-removal");
    return removeBackground(image, {
      model: "isnet_quint8",
      output: { format: "image/png" },
      progress: (key, cur, total) => { if (key.startsWith("fetch") && total) onProgress?.(cur / total); },
    });
  },
};

export interface Prepared {
  /** Foto original reducida (máx. 1600 px), para guardar. */
  original: Blob;
  /** Versión de 1024 px en base64, para que la IA la lea. */
  aiBase64: string;
  previewUrl: string;
}

async function decode(file: Blob): Promise<ImageBitmap> {
  return createImageBitmap(file, { imageOrientation: "from-image" });
}

function toCanvas(bmp: ImageBitmap | HTMLCanvasElement, max: number): HTMLCanvasElement {
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c;
}

const toBlob = (c: HTMLCanvasElement, type: string, q: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("No se pudo codificar la imagen"))), type, q));

export async function prepare(file: File): Promise<Prepared> {
  const bmp = await decode(file);
  const big = toCanvas(bmp, 1600);
  const small = toCanvas(bmp, 1024);
  bmp.close();
  const original = await toBlob(big, "image/jpeg", 0.86);
  const aiBase64 = small.toDataURL("image/jpeg", 0.82).split(",")[1] ?? "";
  return { original, aiBase64, previewUrl: URL.createObjectURL(original) };
}

/** Recorta al contorno de la prenda, la centra y le pone una sombra suave. Fondo transparente para que se asiente sobre el papel. */
export async function compose(cutout: Blob): Promise<Blob> {
  const bmp = await decode(cutout);
  const src = toCanvas(bmp, 1400);
  bmp.close();
  const ctx = src.getContext("2d", { willReadFrequently: true })!;
  const { data, width, height } = ctx.getImageData(0, 0, src.width, src.height);
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      if (data[(y * width + x) * 4 + 3]! > 24) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) throw new Error("No quedó nada de la prenda al quitar el fondo");
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const W = 1000, H = 1000, pad = 90;
  const s = Math.min((W - pad * 2) / w, (H - pad * 2) / h);
  const dw = w * s, dh = h * s, dx = (W - dw) / 2, dy = (H - dh) / 2 - 10;

  const out = document.createElement("canvas");
  out.width = W; out.height = H;
  const o = out.getContext("2d")!;
  // Sombra de contacto: una elipse difusa bajo la prenda.
  o.save();
  o.filter = "blur(22px)";
  o.fillStyle = "rgba(40, 30, 20, .22)";
  o.beginPath();
  o.ellipse(W / 2, dy + dh - 6, dw * 0.42, Math.max(10, dh * 0.035), 0, 0, Math.PI * 2);
  o.fill();
  o.restore();
  // Sombra suave de la propia silueta.
  o.save();
  o.shadowColor = "rgba(40, 30, 20, .26)";
  o.shadowBlur = 26;
  o.shadowOffsetY = 12;
  o.drawImage(src, x0, y0, w, h, dx, dy, dw, dh);
  o.restore();

  const webp = await toBlob(out, "image/webp", 0.9);
  return webp.type === "image/webp" ? webp : toBlob(out, "image/png", 1); // Safari antiguo no codifica WebP
}

export async function makeStudio(original: Blob, engine: StudioEngine = localEngine, onProgress?: (p: number) => void): Promise<Blob> {
  return compose(await engine.removeBackground(original, onProgress));
}

/** Color promedio de la parte visible de un recorte, como respaldo si la IA no está disponible. */
export async function averageColor(cutout: Blob): Promise<string> {
  const bmp = await decode(cutout);
  const c = toCanvas(bmp, 120);
  bmp.close();
  const { data } = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < 200) continue;
    r += data[i]!; g += data[i + 1]!; b += data[i + 2]!; n++;
  }
  if (!n) return "#9A948C";
  const h = (v: number) => Math.round(v / n).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
}
