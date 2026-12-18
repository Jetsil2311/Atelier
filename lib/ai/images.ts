import "server-only";
import sharp from "sharp";
import { FABRIC_LABEL, type Category, type Fabric } from "@/lib/types";

// Imágenes con FLUX.2 [klein] en Cloudflare Workers AI: 10,000 "neuronas" gratis al día (~60–90 fotos).
// Se puede cambiar a "@cf/black-forest-labs/flux-2-klein-9b" (mejor, ~7 al día gratis) con CLOUDFLARE_IMAGE_MODEL.
const MODEL = process.env.CLOUDFLARE_IMAGE_MODEL || "@cf/black-forest-labs/flux-2-klein-4b";
/** El modelo acepta hasta 4 fotos de referencia, cada una menor a 512×512. */
export const MAX_REFS = 4;

export const imagesConfigured = () => !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);

export class ImageQuotaError extends Error {}

/** Fondo de estudio: gris cálido muy claro, para que todas las fotos se vean de la misma sesión. */
const BACKDROP = "a plain seamless warm light-grey studio backdrop (#ECEAE6), evenly lit, no texture, no horizon line";
const LIGHT = "soft, even, diffused studio lighting from large softboxes, accurate true-to-life colour, a subtle soft contact shadow, sharp focus, photorealistic, premium fashion e-commerce catalog quality";

export interface Garment {
  category: Category;
  name: string;
  colorName: string;
  colorHex: string;
  fabric: Fabric;
  /** Foto de referencia (base64), si la hay. */
  ref?: { data: string; mime: string } | null;
  /** Descripción visual detallada que escribió Gemini al ver la foto real. */
  detail?: string | null;
}

const KIND: Record<Category, string> = {
  outer: "outerwear piece (jacket, coat, blazer or cardigan)",
  top: "top (blouse, shirt, t-shirt or sweater)",
  dress: "dress",
  bottom: "bottom (trousers, jeans or skirt)",
  shoes: "pair of shoes",
  bag: "handbag",
  accessory: "accessory (scarf, belt, hat or jewellery)",
};

const FABRIC_EN: Record<Fabric, string> = {
  denim: "denim", knit: "knit", nylon: "smooth synthetic", wool: "wool", leather: "leather", cotton: "cotton",
  linen: "linen", silk: "silk", suede: "suede", satin: "satin", corduroy: "corduroy",
};

function describe(g: Garment): string {
  // El nombre está en español; se pasa tal cual porque el modelo lo entiende y conserva matices ("de punto", "ancho").
  return `${KIND[g.category]} named "${g.name}", main colour ${g.colorName} (${g.colorHex}), ${FABRIC_EN[g.fabric]} fabric (${FABRIC_LABEL[g.fabric].toLowerCase()})`;
}

function staging(c: Category): string {
  switch (c) {
    case "outer": case "top": case "dress":
      return "shown on an invisible ghost mannequin so it keeps a natural three-dimensional worn shape, the inside of the neckline visible at the back, sleeves falling naturally";
    case "bottom":
      return "shown on an invisible ghost mannequin from waist to hem so it keeps a natural three-dimensional worn shape, the inside of the waistband visible";
    case "shoes":
      return "the pair placed side by side, toes facing the camera at a slight three-quarter front angle";
    case "bag":
      return "standing upright facing the camera, handles or strap arranged neatly";
    case "accessory":
      return "arranged neatly and centred, as in a catalog still life";
  }
}

type Input = { type: "image"; data: string; mime_type: string } | { type: "text"; text: string };
const SIZES = { "1:1": [1024, 1024], "4:5": [1024, 1280] } as const;

async function generate(input: Input[], aspect: "1:1" | "4:5"): Promise<Buffer> {
  const [width, height] = SIZES[aspect];
  const form = new FormData();
  form.append("prompt", input.filter((i) => i.type === "text").map((i) => i.text).join("\n"));
  form.append("width", String(width));
  form.append("height", String(height));
  const refs = input.filter((i) => i.type === "image").slice(0, MAX_REFS);
  await Promise.all(refs.map(async (r, i) => {
    // Las referencias deben medir menos de 512×512: se achican aquí, en el servidor.
    const small = await sharp(Buffer.from(r.data, "base64")).rotate().resize(510, 510, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
    form.append(`input_image_${i}`, new Blob([new Uint8Array(small)], { type: "image/jpeg" }), `ref${i}.jpg`);
  }));
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/${MODEL}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
    body: form,
    signal: AbortSignal.timeout(100_000),
  });
  const json = (await res.json().catch(() => null)) as { success?: boolean; result?: { image?: string }; errors?: { code: number; message: string }[] } | null;
  const image = json?.result?.image;
  if (!res.ok || !image) {
    const err = json?.errors?.[0];
    if (err?.code === 3036) throw new ImageQuotaError("Se acabaron las fotos gratis de hoy");
    throw new Error(`Cloudflare ${res.status}: ${err ? `${err.code} ${err.message}` : "sin imagen"}`);
  }
  // Se guarda siempre como JPEG de buena calidad.
  return sharp(Buffer.from(image, "base64")).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
}

/** Foto de estudio de una prenda: solo la prenda, de frente, con luz de estudio. Usa su foto como referencia si existe. */
export async function studioPhoto(g: Garment): Promise<Buffer> {
  const rules = [
    `Show only the garment: no person, no visible mannequin, no hanger, no hands, no props, no tags, no text, no logos that are not on the reference.`,
    `Straight-on front view, centred, the whole item in frame with generous even margins, ${staging(g.category)}.`,
    `Neatly steamed and styled: no wrinkles, lint or creases, but keep the fabric's real texture and drape.`,
    `${LIGHT}. Background: ${BACKDROP}.`,
  ];
  // Mitad fija (cómo es la foto) y mitad escrita por Gemini al ver la prenda real (cómo es la prenda).
  const item = g.detail ? `\nThe item, exactly as it really is: ${g.detail}` : "";
  const text = g.ref
    ? `The reference image is a casual phone photo of one ${describe(g)}.${item}\nCreate a professional product photograph of exactly this same item. It must be the same garment: preserve its exact colour, fabric texture, pattern, cut, length, proportions, pockets, stitching, buttons, zippers, hardware and every visible detail. Do not redesign, simplify or restyle it. Ignore the original background, lighting and anything else in the photo.\n${rules.join("\n")}`
    : `Create a professional product photograph of one ${describe(g)}.${item || " Choose a simple, classic, realistic design for it."}\n${rules.join("\n")}`;
  return generate([...(g.ref ? [{ type: "image" as const, data: g.ref.data, mime_type: g.ref.mime }] : []), { type: "text", text }], "1:1");
}

const WEAR: Partial<Record<Category, string>> = {
  outer: "worn open over the top layer so the top stays visible, sleeves on the arms, collar sitting naturally",
  top: "worn on the torso; tucked into the bottom only if that is how it would naturally be styled",
  dress: "worn on the body at its natural length",
  bottom: "worn at the natural waist, hems falling naturally to the ankles or knees",
  shoes: "worn as if on the feet, directly below the hems, toes forward",
  bag: "hanging naturally from the shoulder or the bend of the arm, at the side of the body so it does not hide the outfit",
  accessory: "worn where it naturally belongs (scarf around the neck, belt at the waist, jewellery on the body)",
};
const LAYER_ORDER: Category[] = ["dress", "top", "bottom", "outer", "shoes", "accessory", "bag"];

/** Foto del look completo, puesto en un maniquí invisible. Cada pieza con foto entra como referencia. */
export async function lookPhoto(pieces: (Garment & { slot: Category })[]): Promise<Buffer> {
  const sorted = [...pieces].sort((a, b) => LAYER_ORDER.indexOf(a.slot) - LAYER_ORDER.indexOf(b.slot));
  const images: { type: "image"; data: string; mime_type: string }[] = [];
  const lines = sorted.map((p) => {
    const ref = p.ref && images.length < MAX_REFS ? (images.push({ type: "image", data: p.ref.data, mime_type: p.ref.mime }), images.length) : null;
    return `- ${ref ? `Reference image ${ref}: ` : "(no reference image) "}${describe(p)}; ${WEAR[p.slot] ?? "worn naturally"}.${p.detail ? ` Exactly as it really is: ${p.detail}` : ""}`;
  });
  const text = [
    `Create one photorealistic fashion catalog photograph of a complete outfit worn by an invisible ghost mannequin.`,
    `The clothes hold the natural three-dimensional shape of a woman's body (slim, natural feminine proportions, standing straight, facing the camera, arms relaxed at the sides), but no body is visible: no head, neck, skin, hands, arms, legs, feet or mannequin. Where the body would show there is empty space; the inside of collars, cuffs and openings is visible.`,
    `Full-length, straight-on front view, centred, the whole outfit from the top of the collar to the shoes in frame, with margin around it.`,
    `The outfit is exactly these pieces, layered from the inside out (reference images are numbered in the order they are given, starting at 1):`,
    ...lines,
    `Every piece must be that exact same item, matching its reference image and its description: same colour, fabric texture, pattern, cut, length, pockets and details. Do not redesign or simplify any piece. Pieces without a reference must look realistic and match their description.`,
    `Do not add any garment, layer, accessory, jewellery, logo or text that is not listed. The layers overlap the way real clothes do when worn, with natural folds and drape and correct fit.`,
    `${LIGHT}; a soft shadow on the floor beneath the shoes. Background: ${BACKDROP}.`,
    `It must look like a real photograph from a premium fashion e-commerce site, not an illustration or a collage.`,
  ].join("\n");
  return generate([...images, { type: "text", text }], "4:5");
}
