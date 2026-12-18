-- Fotos generadas con IA: la prenda en foto de estudio y el look en maniquí invisible.

-- La foto de estudio de una prenda puede venir del recorte en el teléfono o generada con IA.
alter table public.items add column if not exists studio_ai boolean not null default false;

-- Foto del look completo. Se borra (null) cuando cambian sus piezas.
alter table public.outfits add column if not exists photo_path text;
