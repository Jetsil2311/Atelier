-- Descripción visual detallada de la prenda (en inglés), escrita por Gemini al ver su foto original.
-- Se usa en los prompts de las fotos generadas para que la prenda no cambie.
alter table public.items add column if not exists visual_desc text;
-- Ruta de la foto de la que salió la descripción: si la foto cambia, se vuelve a describir.
alter table public.items add column if not exists visual_desc_src text;
