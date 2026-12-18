# Prompt para Claude Code: Guardarropa de Andrea

Adjunto `guardarropa-hoy.html`, el prototipo de la pantalla "Hoy". Es la referencia visual y de sensación. Léelo completo antes de empezar. Tienes libertad para mejorarlo, pero no para perder su espíritu.

## Qué es

Una app web (PWA, pensada primero para celular) que es el clóset digital de mi novia, Andrea, de Tequixquiac. Guarda su ropa, sugiere qué ponerse según el clima, el ánimo y la paleta de colores, y le permite planear la semana. Es un regalo para alguien importante: debe sentirse como una app de revista, cálida y elegante, no como un sistema de inventario.

Idioma de la interfaz: español de México.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS.
- Supabase: Postgres, Auth (solo ella y yo), Storage y RLS en todas las tablas. Sus fotos son privadas.
- Clima: Open-Meteo (sin API key), con la ubicación de Tequixquiac por defecto.
- IA con API key de Anthropic (no suscripción), siempre desde rutas de servidor:
  - Visión: leer una foto de prenda (tipo, color, tela, estación).
  - Sugerir outfits con clima + ánimo + paleta + prendas disponibles.
- Fotos estilo estudio: empieza con quitar fondo + sombra suave + fondo limpio. Deja la integración detrás de una interfaz, para cambiar de proveedor después.
- PWA instalable, con modo claro y oscuro.

## Dirección de diseño

Clásico, elegante, cálido. Neutral sin ser frío ni vacío: debe tener emoción.

- Layout tipo revista: sin tarjetas. Las prendas y fotos van directo sobre el fondo, con mucho aire y jerarquía tipográfica clara.
- Tipografía del prototipo: Fraunces (títulos), Cormorant Garamond itálica (versículos) y Jost (interfaz). Puedes ajustarlas si mejoras la legibilidad. Ningún texto debe perderse en modo claro.
- **Ambiente vivo en el encabezado** (lo más importante del estilo): no es realista, transmite un sentimiento.
  - Campos de color difuminados, un resplandor dorado en una esquina y un poco de bokeh.
  - Reacciona al clima, la hora, la estación y la fecha (Navidad, Muertos, Año Nuevo, San Valentín, Patrias…).
  - Lluvia: colores lluviosos. Frío de invierno: colores cálidos, como junto a una chimenea.
  - Partículas suaves (lluvia, nieve, hojas, pétalos) y decoración festiva, como la guirnalda con esferas que se mueven al tocarlas.
  - El texto siempre debe ser legible: fondos o muy oscuros o muy claros, nunca tonos medios, más un velo suave detrás del saludo.
  - Respeta `prefers-reduced-motion` y pausa la animación cuando no se ve.
- El color de acento y el tinte de la página cambian con la estación o la fiesta, con opción de acento fijo o modo neutro.
- Prendas dibujadas con calidad (flat-lay con fotos reales cuando existan), con puntos numerados que abren una hoja inferior con detalles.
- Microinteracciones sutiles. Sin gradientes chillones ni sombras pesadas. Cuida el rendimiento en un celular de gama media.

## Navegación

Tres pestañas inferiores: **Hoy · Clóset · Plan**. Ajustes se abre desde el avatar.

### Hoy
Replica el prototipo y hazlo real:
- Saludo según la hora, fecha y cuenta regresiva a la fiesta cercana.
- Versículo del día: Biblia **RVR 1909** (dominio público). La NTV y la RVR 1960 tienen licencia: déjalo preparado para cambiar de versión si luego se consigue permiso. El versículo depende del contexto (lluvia, Navidad, otoño…), y se puede guardar.
- Clima real con curva por hora, consejo de vestimenta y datos de lluvia y viento.
- Selector de ánimo (Serena, Elegante, Alegre, Cómoda…) y el look sugerido del día con su "porque" breve y natural (sin repetir temperaturas fijas). Acciones: cambiar look, guardar, planear.
- Paleta del día con texturas y telas.
- Tira de la semana con clima y el look planeado.

### Clóset
Un interruptor segmentado con cuatro vistas: **Prendas · Outfits · Paletas · Deseos**.
- **Prendas:** cuadrícula tipo revista, filtros por categoría, color, tela y estación. Detalle con tela, tono, veces usada, última vez y outfits donde aparece.
- **Agregar prenda:** foto desde el celular (aunque sea mala), la IA la lee, la limpia a estilo estudio y Andrea confirma o edita los datos.
- **Outfits:** looks guardados, con ánimo y ocasión; se pueden armar a mano.
- **Paletas:** paletas con color + textura de la tela (mezclilla, nylon, punto, piel…). Se puede sugerir una paleta a partir de una prenda.
- **Deseos:** prendas que aún no tiene (por ejemplo, mezclilla gris). Muestra cuántos looks nuevos desbloquearía con lo que ya tiene, para decidir si comprarla.

### Plan
Calendario semanal y mensual. Se asigna un look a cada día, con aviso si el clima no le queda. Se puede agregar un evento (cena, iglesia…) y pedir sugerencia para ese día.

### Ajustes
Acento, modo neutro, tema, ubicación, versión bíblica y vista previa de fecha, hora y clima para ver los ambientes (ya existe en el prototipo; consérvala).

## Modelo de datos (sugerido, ajústalo)

`profiles`, `items` (prendas: categoría, color, tela, estación, foto original y foto estudio, estado), `outfits` y `outfit_items`, `palettes` y `palette_colors`, `wishlist`, `plans` (fecha, outfit, evento), `saved_verses`.

## Código

- Estructura simple y clara. Componentes pequeños. Tipos estrictos. Variables CSS para el sistema de color y tipografía.
- La IA y las claves solo en el servidor, con validación y límites de uso. Nunca exponer claves en el cliente.
- Accesibilidad: contraste AA, foco visible, objetivos táctiles de al menos 44px.
- Datos de ejemplo (seed) para ver la app llena desde el primer día.
- README corto con cómo correrla y qué variables de entorno necesita.

## Cómo trabajar

1. Antes de escribir código, lee el prototipo y muéstrame un plan breve: estructura de carpetas, esquema de Supabase y orden de trabajo.
2. Entrega por fases y deja la app corriendo al final de cada una:
   - **Fase 1:** base, Auth, diseño, pantalla Hoy con clima real y el ambiente vivo.
   - **Fase 2:** Clóset (agregar prendas con IA y foto estudio, Prendas y Deseos).
   - **Fase 3:** Outfits, Paletas y sugerencias con IA.
   - **Fase 4:** Plan, PWA y pulido.
3. En diseño tienes libertad: si ves una forma más elegante de resolver algo, hazla y dime por qué. Lo que no se negocia es la sensación (cálida, de revista, con emoción) y la legibilidad.
4. Si algo es ambiguo, elige la opción más sencilla, anótala y sigue. Pregunta solo si es algo difícil de deshacer.
