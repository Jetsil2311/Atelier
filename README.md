# Atelier · Guardarropa de Andrea

PWA para el clóset de Andrea: clima real de Tequixquiac, versículo del día, look sugerido y semana planeada.
Next.js (App Router) + TypeScript + Tailwind 4 + Supabase. Prototipo original en `docs/guardarropa-hoy.html`.

## Correr en local

```bash
npm install
npm run dev        # con Supabase y acceso por correo → http://localhost:3000
npm run dev:demo   # sin acceso, con datos de muestra → http://localhost:3001
```

Requiere Node 22.6 o más nuevo.

## Variables de entorno (`.env.local`, ver `.env.example`)

| Variable | Dónde se usa |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | cliente y servidor |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | cliente y servidor (clave pública, protegida por RLS). Si falta, se usa `NEXT_PUBLIC_SUPABASE_ANON_KEY` (la que crea la integración de Supabase en Vercel) |
| `NEXT_PUBLIC_DEMO` | `1` salta el acceso y usa datos de muestra |
| `GEMINI_API_KEY` | **solo servidor**: leer prendas y sugerir looks con IA (Google AI Studio). Nunca con prefijo `NEXT_PUBLIC_` |
| `GEMINI_MODEL` | opcional; por defecto `gemini-3.5-flash-lite` |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | **solo servidor**: fotos generadas (Workers AI). Sin las dos, los botones de foto no aparecen |
| `CLOUDFLARE_IMAGE_MODEL` | opcional; por defecto `@cf/black-forest-labs/flux-2-klein-4b` |
| `IMAGE_DAILY_LIMIT` | opcional; fotos por persona al día, por defecto 30 |

## Supabase

- Esquema: `supabase/migrations/0001_init.sql` (RLS en todas las tablas, bucket privado `wardrobe`).
- Datos de muestra: `npm run seed:gen` regenera `supabase/seed.sql` desde `lib/demo/sample.ts` (la misma fuente que el modo demo).
- **Solo entran los correos de la lista.** Un trigger rechaza cualquier alta que no esté en `allowed_emails`. Para dar acceso, en el SQL editor:

  ```sql
  insert into public.allowed_emails (email, display_name, closet_id) values
    ('correo-de-andrea@ejemplo.com', 'Andrea', 'c1053700-0000-4000-8000-000000000001'),
    ('tu-correo@ejemplo.com', 'Tu nombre', 'c1053700-0000-4000-8000-000000000001');
  ```

- En **Authentication → URL Configuration**: Site URL `http://localhost:3000` (luego el dominio real) y agrega `http://localhost:3000/auth/callback` a Redirect URLs.

## Estructura

```
app/(app)/        Hoy, Clóset, Plan (con pestañas) y acciones de servidor
app/(auth)/login  acceso con enlace mágico
components/ambience  encabezado vivo (canvas): clima, hora, estación y fiestas
components/garments  prendas dibujadas con texturas y el flat-lay
lib/context       fecha, fiestas, saludos y tema por estación
lib/weather       Open-Meteo (servidor, caché de 15 min)
lib/bible         versículo del día (RVR 1909)
```

## Clóset (fase 2)

- **Agregar prenda:** foto desde el teléfono → Gemini lee tipo, nombre, color, tela, temporadas, abrigo y formalidad (ruta `/api/ai/garment`, solo servidor, con sesión y límite de 40 lecturas al día por persona) → Andrea confirma.
- **Foto de estudio:** el fondo se quita en el mismo teléfono con `@imgly/background-removal` (modelo ISNet, ~40 MB la primera vez, luego en caché), se recorta y se le pone sombra suave sobre fondo transparente. El motor está detrás de la interfaz `StudioEngine` en `lib/studio` por si después se quiere usar un servicio externo. La librería es AGPL: está bien para una app privada; si algún día se publica, hay que revisar la licencia.
- La lectura usa Gemini (Flash-Lite por defecto) desde el servidor, sin guardar la conversación en Google (`store: false`).
- Sin `GEMINI_API_KEY`, todo funciona igual pero los datos se llenan a mano (el color se toma de la foto).
- **Deseos:** cuántos looks nuevos abriría cada uno se calcula con lo que hay en el clóset (formalidad parecida y temporada en común). "Ya la compré" la pasa a Prendas y completa los looks que la usaban.

## Outfits, Paletas y sugerencias (fase 3)

- **Outfits:** se arman a mano (una prenda o deseo por lugar, con vista previa del flat-lay) o se piden. Se pueden editar, marcar como guardados y borrar.
- **Sugerencias:** `/api/ai/outfit` (solo servidor, con sesión y límite de 60 al día por persona). El servidor lee las prendas con la sesión; el teléfono solo manda ánimo, ocasión, paleta y clima. Gemini elige y el servidor revisa que el look sea válido (prendas reales, una por lugar, arriba + abajo + zapatos o vestido + zapatos). Si no hay clave, se acabó el límite o la respuesta no sirve, lo arma `lib/closet/suggest.ts` con reglas de clima, formalidad, temporada, armonía de color, paleta y lo que no se ha usado.
- En **Hoy**: "Nueva idea" pide un look sin guardar; elegir un ánimo sin looks también pide uno. Al guardarlo o planearlo se guarda en la base.
- **Paletas:** se sugieren a partir de una prenda (`lib/closet/palette.ts`): primero tonos del clóset que combinan y, si faltan, tonos que la completan, cada uno con su tela. Desde una paleta se puede pedir un look.

## Plan, app instalable y filtros (fase 4)

- **Plan:** vista de semana (siete días desde hoy) y de mes (el anterior, este y los tres que siguen). Cada día tiene un look, un evento (tipo y nombre) y el clima. Si el clima no le queda al look, se avisa en la semana, en el mes (punto de color) y al elegir. Desde un día se puede elegir uno de los looks, pedir una sugerencia con el clima y la ocasión de ese día, o armar uno. Se guarda con `savePlanDay`; un día vacío se borra.
- **Clima:** Open-Meteo da 16 días; los días más lejanos se planean sin pronóstico.
- **App instalable:** `app/manifest.ts` y los íconos de `app/icons/[file]` (se generan en el build con `next/og`). En Ajustes, “Tenerla como app” explica cómo agregarla en iPhone o muestra el botón de instalar en Android. No hay service worker ni modo sin conexión: Chrome ya no lo exige para instalar y la app necesita internet para el clima y los datos.
- **Prendas:** además del tipo, se filtran por familia de color, tela y temporada.

## Fotos generadas

- **Prenda:** foto de estudio de la prenda sola, de frente, maniquí invisible y luz suave (`/api/ai/studio`). Se hace sola al guardar una prenda; también desde la ficha o, en lote de 10, desde el clóset.
- **Look:** el conjunto completo en maniquí invisible con todas sus capas (`/api/ai/look`), con hasta 4 fotos de prendas como referencia. Se hace al guardar o editar un look; si cambian las piezas, la foto anterior se borra.
- **Prompt:** mitad fijo (encuadre, maniquí invisible, luz y fondo) y mitad escrito por Gemini: al ver la foto original, Gemini describe la prenda con todo detalle (tipo, estampado, bolsas, botones, costuras) en `lib/ai/describe.ts`. La descripción se guarda en `items.visual_desc` y solo se rehace si cambia la foto (migración `0004_visual_description.sql`). Siempre se describe la foto real, nunca una generada. Sin `GEMINI_API_KEY` se usan solo los datos guardados.
- **Proveedor:** Cloudflare Workers AI, FLUX.2 klein. El plan gratis da 10,000 neuronas al día (unas 50–90 fotos; se reinicia a las 00:00 UTC). Si se acaban, la app avisa y no cobra. Cloudflare no guarda las fotos que recibe.
- Las fotos se guardan en el bucket privado `wardrobe` (`items/*-studio-ai-*`, `looks/*-ai-*`). Migración: `0003_generated_photos.sql`.

## Notas

- **Versículos:** RVR 1909 es dominio público. Los textos de `lib/bible/rvr1909.ts` se transcribieron con ortografía modernizada; conviene cotejarlos con una edición confiable antes de regalar la app. NTV y RVR 1960 necesitan licencia; la interfaz ya las muestra como “no disponibles”.
- **Accesibilidad:** contraste AA, foco visible, objetivos de 44 px, `prefers-reduced-motion` respeta un cuadro fijo, el ambiente se pausa fuera de pantalla.
- Las cuatro fases están hechas. Falta probar con la base real los looks, paletas y el plan (en demo no se guarda nada) y, cuando haya clave, la IA de Gemini.
