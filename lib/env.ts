export const DEMO = process.env.NEXT_PUBLIC_DEMO === "1";
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
// La integración de Supabase en Vercel puede crear solo la clave "anon"; ambas son públicas y RLS protege los datos.
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
