import "server-only";
import { GoogleGenAI } from "@google/genai";
import sharp from "sharp";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const PROMPT = (name: string) => `You are writing the garment section of a prompt for an image model that will recreate this exact item as a studio product photo. The owner calls it "${name}".

Look only at the main garment in the photo. Ignore the person, the hands, the hanger, the background, the lighting and anything else.
Describe it in English, in one dense paragraph of 60 to 140 words, so precisely that someone who never saw the photo could recreate the same item:
- exact type and style (for example: cargo trousers, wrap coat, cropped cardigan) and its silhouette, fit, rise and length;
- every colour, with the exact shade, and any pattern or print (for example: green woodland camouflage with olive, khaki and dark brown patches), including its scale and placement;
- fabric and visible texture (ribbed, brushed, twill, quilted, sheen or matte);
- construction details: collar or neckline, sleeves, cuffs, waistband, belt, pockets (how many, where, flaps), closures, buttons, zippers, drawstrings, hardware and its colour, seams, topstitching, pleats, hems, slits, lining;
- any visible logo, text or embroidery, only if it is really there.
Say only what you can see. Do not mention the photo, the person, the background or the lighting. Do not use bullet points.
If there is no garment in the photo, answer only: NONE`;

let ai: GoogleGenAI | null = null;

/** Gemini mira la foto original y escribe una descripción visual detallada de la prenda (en inglés). Null si no puede. */
export async function describeGarment(ref: { data: string; mime: string }, name: string): Promise<string | null> {
  if (!process.env.GEMINI_API_KEY) return null;
  ai ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  try {
    // Basta con 1024 px para ver los detalles, y gasta menos.
    const small = await sharp(Buffer.from(ref.data, "base64")).rotate().resize(1024, 1024, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer();
    const res = await ai.interactions.create({
      model: MODEL,
      store: false, // que Google no guarde la conversación
      input: [
        { type: "image", data: small.toString("base64"), mime_type: "image/jpeg" },
        { type: "text", text: PROMPT(name) },
      ],
      generation_config: { max_output_tokens: 600, thinking_level: "low" },
    });
    const text = (res.output_text ?? "").replace(/\s+/g, " ").trim();
    if (!text || /^NONE\b/i.test(text) || text.length < 30) return null;
    return text.slice(0, 1200);
  } catch (e) {
    console.error("[ai/describe]", e instanceof Error ? e.message : e);
    return null;
  }
}
