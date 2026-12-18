"use client";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/app/AppProvider";
import { TEX } from "@/components/garments/texture";
import { orderedPieces, pieceColor, pieceFabric } from "@/components/garments/Flatlay";
import { LookImage, useBatchPhotos } from "@/components/garments/LookImage";
import { usePhotoJobs } from "@/lib/ai/photoJobs";
import { countUnlocks } from "@/lib/closet/unlocks";
import { brief } from "@/lib/closet/outfit";
import type { Weather } from "@/lib/weather";
import { CATEGORIES, CATEGORY_LABEL, FABRIC_LABEL, FABRICS, MOODS, SEASONS, SEASON_LABEL, type Category, type ClosetData, type Fabric, type Item, type Outfit, type Palette, type Season, type Wish } from "@/lib/types";
import { COLOR_FAMILIES, colorFamily, type ColorFamily } from "@/lib/closet/color";
import { seasonOf } from "@/lib/context";
import { OutfitBuilder } from "./OutfitBuilder";
import { OutfitSheet, PaletteStrip, SuggestSheet, type LookCtx, type SuggestPreset } from "./OutfitSheets";
import { PaletteFromItemSheet, PaletteSheet } from "./PaletteSheets";
import { AddItemSheet } from "./AddItemSheet";
import { ItemSheet } from "./ItemSheet";
import { AddWishSheet, WishSheet, looksLabel } from "./WishSheets";
import { GarmentThumb } from "./Thumb";

const VIEWS = [
  { key: "prendas", label: "Prendas" },
  { key: "outfits", label: "Outfits" },
  { key: "paletas", label: "Paletas" },
  { key: "deseos", label: "Deseos" },
] as const;
type View = (typeof VIEWS)[number]["key"];

export function ClosetView({ data, weather }: { data: ClosetData; weather: Weather }) {
  const { openSheet, aiImages } = useApp();
  const jobs = usePhotoJobs();
  const batchPhotos = useBatchPhotos();
  const router = useRouter();
  const params = useSearchParams();
  const initial = (VIEWS.find((v) => v.key === params.get("vista"))?.key ?? "prendas") as View;
  const [view, setView] = useState<View>(initial);
  const [items, setItems] = useState(data.items);
  // Prendas que aún no tienen foto de estudio hecha con IA (y no se está haciendo).
  const noStudio = aiImages ? items.filter((it) => !it.studioAi && !jobs.fresh("item", it.id) && !jobs.busy("item", it.id)) : [];
  const making = aiImages ? items.filter((it) => jobs.busy("item", it.id)).length : 0;
  const [wishes, setWishes] = useState(data.wishes);
  const [filter, setFilter] = useState<Category | "all">("all");
  const [outfits, setOutfits] = useState(data.outfits);
  const [palettes, setPalettes] = useState(data.palettes);
  const [lookFilter, setLookFilter] = useState<string>("all");
  const [moreOpen, setMoreOpen] = useState(false);
  const [color, setColor] = useState<ColorFamily | null>(null);
  const [fabric, setFabric] = useState<Fabric | null>(null);
  const [season, setSeason] = useState<Season | null>(null);

  const go = (v: View) => {
    setView(v);
    router.replace(v === "prendas" ? "/closet" : `/closet?vista=${v}`, { scroll: false });
  };

  const counts = useMemo(() => {
    const m = new Map<Category, number>();
    for (const i of items) m.set(i.category, (m.get(i.category) ?? 0) + 1);
    return m;
  }, [items]);
  const families = useMemo(() => new Map(items.map((i) => [i.id, colorFamily(i.colorHex)])), [items]);
  const shown = items.filter((i) =>
    (filter === "all" || i.category === filter) &&
    (!color || families.get(i.id) === color) &&
    (!fabric || i.fabric === fabric) &&
    (!season || i.seasons.includes(season)));
  const extra = [color, fabric, season].filter(Boolean).length;
  const clearExtra = () => { setColor(null); setFabric(null); setSeason(null); };
  const nowSeason = seasonOf(new Date().getMonth());
  const presentFamilies = COLOR_FAMILIES.filter((c) => items.some((i) => families.get(i.id) === c.key));
  const presentFabrics = FABRICS.filter((k) => items.some((i) => i.fabric === k));
  const presentSeasons = SEASONS.filter((k) => items.some((i) => i.seasons.includes(k)));

  const addItem = () => openSheet(
    <AddItemSheet closetId={data.closetId} demo={data.demo} onSaved={(it) => setItems((xs) => [it, ...xs])} />,
    "Nueva prenda",
  );
  const ctx: LookCtx = {
    items, wishes, palettes, outfits, weather: brief(weather), weatherWhy: weather.why,
    onSaved: (o, replacedId) => setOutfits((xs) => {
      const i = xs.findIndex((x) => x.id === (replacedId ?? o.id));
      return i >= 0 ? xs.map((x, j) => (j === i ? o : x)) : [o, ...xs];
    }),
    onRemoved: (id) => setOutfits((xs) => xs.filter((x) => x.id !== id)),
  };
  const suggest = (preset?: SuggestPreset) => openSheet(<SuggestSheet ctx={ctx} preset={preset} />, "Sugerir un look");
  const build = () => openSheet(<OutfitBuilder items={items} wishes={wishes} weather={ctx.weather} onSaved={ctx.onSaved} />, "Armar un look");
  const openLook = (o: Outfit) => openSheet(<OutfitSheet outfit={o} ctx={ctx} />, o.title);
  const addPalette = (from?: Item) => openSheet(
    <PaletteFromItemSheet items={items} initial={from} onSaved={(p) => { setPalettes((xs) => [p, ...xs]); go("paletas"); }} />,
    "Paleta nueva",
  );
  const openPalette = (p: Palette, saved: boolean) => openSheet(
    <PaletteSheet palette={p} saved={saved} onAsk={(pal) => suggest({ palette: pal })} onRemoved={(id) => setPalettes((xs) => xs.filter((x) => x.id !== id))} />,
    p.name,
  );
  const openItem = (it: Item) => openSheet(
    <ItemSheet item={it} outfits={outfits}
      onChange={(n) => setItems((xs) => xs.map((x) => (x.id === n.id ? n : x)))}
      onRemove={(id) => setItems((xs) => xs.filter((x) => x.id !== id))}
      onPalette={addPalette}
      onLook={(x) => suggest({ mustInclude: x })}
      onOpenLook={openLook} />,
    it.name,
  );
  const addWish = () => openSheet(<AddWishSheet items={items} onSaved={(w) => setWishes((xs) => [w, ...xs])} />, "Nuevo deseo");
  const openWish = (w: Wish) => openSheet(
    <WishSheet wish={w} items={items}
      onBought={(bw, itemId) => {
        setWishes((xs) => xs.filter((x) => x.id !== bw.id));
        setItems((xs) => [{ ...bw, id: itemId, photoUrl: null, uses: 0, lastWorn: null }, ...xs]);
      }}
      onRemove={(id) => setWishes((xs) => xs.filter((x) => x.id !== id))} />,
    w.name,
  );

  // Paletas que salen de los looks, sin repetir las que ya están guardadas con el mismo nombre.
  const lookPalettes = useMemo(() => {
    const seen = new Set(palettes.map((p) => p.name.toLowerCase()));
    return outfits.filter((o) => o.paletteName && !seen.has(o.paletteName.toLowerCase()) && seen.add(o.paletteName.toLowerCase()));
  }, [outfits, palettes]);
  const lookToPalette = (o: Outfit): Palette => ({
    id: o.id, name: o.paletteName ?? o.title, sourceItemId: null,
    colors: orderedPieces(o).map((p) => ({ hex: pieceColor(p), name: (p.item?.colorName ?? p.wish?.colorName ?? "").toLowerCase(), fabric: pieceFabric(p) })),
  });
  const moodsInLooks = MOODS.filter((m) => outfits.some((o) => o.mood === m));
  const shownLooks = lookFilter === "all" ? outfits : lookFilter === "saved" ? outfits.filter((o) => o.saved) : outfits.filter((o) => o.mood === lookFilter);

  return (
    <main className="screen closet">
      <header className="page-head">
        <p className="eyebrow">Clóset</p>
        <h1>{view === "deseos" ? "Lo que sueñas" : view === "outfits" ? "Tus looks" : view === "paletas" ? "Tus paletas" : "Tus prendas"}</h1>
      </header>

      <div className="seg seg-views" role="tablist" aria-label="Secciones del clóset">
        {VIEWS.map((v) => (
          <button key={v.key} role="tab" aria-selected={view === v.key} aria-pressed={view === v.key} onClick={() => go(v.key)}>{v.label}</button>
        ))}
      </div>

      {view === "prendas" && (
        <section aria-label="Prendas">
          <div className="sec-head mt">
            <p className="eyebrow">{shown.length === items.length ? `${items.length} ${items.length === 1 ? "prenda" : "prendas"}` : `${shown.length} de ${items.length}`}</p>
            <button className="link" onClick={addItem}>+ Agregar prenda</button>
          </div>
          <div className="chips filter" role="group" aria-label="Filtrar por tipo">
            <button aria-pressed={filter === "all"} onClick={() => setFilter("all")}>Todo</button>
            {CATEGORIES.filter((c) => counts.get(c)).map((c) => (
              <button key={c} aria-pressed={filter === c} onClick={() => setFilter(c)}>{CATEGORY_LABEL[c]} · {counts.get(c)}</button>
            ))}
          </div>
          {items.length > 0 && (
            <div className="more-filters">
              <button className="link" aria-expanded={moreOpen} aria-controls="more-filters" onClick={() => setMoreOpen(!moreOpen)}>
                {moreOpen ? "Menos filtros" : extra ? `Filtros · ${extra}` : "Color, tela y temporada"}
              </button>
              {extra > 0 && <button className="link" onClick={clearExtra}>Quitar filtros</button>}
            </div>
          )}
          {(noStudio.length > 0 || making > 0) && (
            <p className="photo-note">
              {making > 0
                ? `Creando ${making === 1 ? "1 foto" : `${making} fotos`} de estudio…`
                : <button className="link" onClick={() => batchPhotos("item", noStudio.slice(0, 10).map((it) => it.id))}>
                    {noStudio.length === 1 ? "Hacer la foto de estudio de 1 prenda" : `Hacer fotos de estudio · ${Math.min(noStudio.length, 10)} de ${noStudio.length}`}
                  </button>}
            </p>
          )}
          {moreOpen && (
            <div id="more-filters" className="filters-panel">
              <h4>Color</h4>
              <div className="chips" role="group" aria-label="Filtrar por color">
                {presentFamilies.map((c) => (
                  <button key={c.key} aria-pressed={color === c.key} onClick={() => setColor(color === c.key ? null : c.key)}>
                    <i className="dot" style={{ background: c.hex }} aria-hidden="true" />{c.label}
                  </button>
                ))}
              </div>
              <h4>Tela</h4>
              <div className="chips" role="group" aria-label="Filtrar por tela">
                {presentFabrics.map((k) => (
                  <button key={k} aria-pressed={fabric === k} onClick={() => setFabric(fabric === k ? null : k)}>{FABRIC_LABEL[k]}</button>
                ))}
              </div>
              <h4>Temporada</h4>
              <div className="chips" role="group" aria-label="Filtrar por temporada">
                {presentSeasons.map((k) => (
                  <button key={k} aria-pressed={season === k} onClick={() => setSeason(season === k ? null : k)}>
                    {SEASON_LABEL[k]}{k === nowSeason ? " · ahora" : ""}
                  </button>
                ))}
              </div>
            </div>
          )}
          {items.length > 0 && shown.length === 0 ? (
            <div className="empty">
              <p className="empty-look">Ninguna prenda con esos filtros.</p>
              <button className="link" onClick={() => { clearExtra(); setFilter("all"); }}>Ver todo</button>
            </div>
          ) : shown.length === 0 ? (
            <div className="empty">
              <p className="empty-look">Tu clóset está esperando su primera prenda.</p>
              <button className="btn" onClick={addItem}>Agregar la primera</button>
            </div>
          ) : (
            <ul className="grid">
              {shown.map((it, i) => (
                <li key={it.id} className="rise" style={{ ["--i" as string]: Math.min(i, 8) }}>
                  <button className="cell" onClick={() => openItem(it)}>
                    <span className="cell-img"><GarmentThumb id={it.id} category={it.category} colorHex={it.colorHex} fabric={it.fabric} photoUrl={it.photoUrl} label="" /></span>
                    <span className="cell-name">{it.name}</span>
                    <span className="cell-meta">{it.uses === 0 ? "Sin estrenar" : it.uses === 1 ? "Usada 1 vez" : `Usada ${it.uses} veces`}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {view === "outfits" && (
        <section aria-label="Outfits">
          <div className="sec-head mt">
            <p className="eyebrow">{outfits.length} {outfits.length === 1 ? "look" : "looks"}</p>
            <span className="head-links">
              <button className="link" onClick={() => suggest()}>Sugerir</button>
              <button className="link" onClick={build}>+ Armar</button>
            </span>
          </div>
          {outfits.length > 0 && (
            <div className="chips filter" role="group" aria-label="Filtrar looks">
              <button aria-pressed={lookFilter === "all"} onClick={() => setLookFilter("all")}>Todos</button>
              {outfits.some((o) => o.saved) && <button aria-pressed={lookFilter === "saved"} onClick={() => setLookFilter("saved")}>Guardados</button>}
              {moodsInLooks.map((m) => <button key={m} aria-pressed={lookFilter === m} onClick={() => setLookFilter(m)}>{m}</button>)}
            </div>
          )}
          {shownLooks.length === 0 ? (
            <div className="empty">
              <p className="empty-look">{outfits.length ? "No hay looks con ese filtro." : "Aún no hay looks. Arma uno a mano o pídeme una idea."}</p>
              {!outfits.length && <button className="btn" onClick={() => suggest()}>Sugerir un look</button>}
            </div>
          ) : (
            <ul className="grid">
              {shownLooks.map((o, i) => (
                <li key={o.id} className="rise" style={{ ["--i" as string]: Math.min(i, 8) }}>
                  <button className="cell" onClick={() => openLook(o)}>
                    <span className="cell-img tall"><LookImage outfit={o} compact /></span>
                    <span className="cell-name">{o.title}</span>
                    <span className="cell-meta">{[o.mood, o.occasion].filter(Boolean).join(" · ")}{o.saved ? " · guardado" : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {view === "paletas" && (
        <section aria-label="Paletas">
          <div className="sec-head mt">
            <p className="eyebrow">{palettes.length} {palettes.length === 1 ? "paleta" : "paletas"}</p>
            <button className="link" onClick={() => addPalette()}>+ Nueva</button>
          </div>
          {palettes.length === 0 && <p className="lead">Elige una prenda y te propongo colores y telas que le van.</p>}
          {palettes.map((p) => (
            <button key={p.id} className="palette pal-btn" onClick={() => openPalette(p, true)}>
              <span className="strip" aria-hidden="true">
                {p.colors.map((c, i) => <i key={i} style={{ background: c.hex, ["--tex" as string]: TEX[c.fabric] }} />)}
              </span>
              <span className="pal-cap"><span>{p.name}</span><span>{p.colors.map((c) => c.name).slice(0, 3).join(" · ")}</span></span>
            </button>
          ))}
          {lookPalettes.length > 0 && (
            <>
              <p className="eyebrow mt">En tus looks</p>
              {lookPalettes.map((o) => (
                <button key={o.id} className="palette pal-btn" onClick={() => openPalette(lookToPalette(o), false)}>
                  <PaletteStrip outfit={o} />
                  <span className="pal-cap"><span>{o.paletteName}</span><span>{o.title}</span></span>
                </button>
              ))}
            </>
          )}
        </section>
      )}

      {view === "deseos" && (
        <section aria-label="Deseos">
          <div className="sec-head mt">
            <p className="eyebrow">{wishes.length} {wishes.length === 1 ? "deseo" : "deseos"}</p>
            <button className="link" onClick={addWish}>+ Agregar deseo</button>
          </div>
          {wishes.length === 0 ? (
            <p className="empty-look">Aquí van las prendas que te gustaría tener. Te diré cuántos looks nuevos abriría cada una.</p>
          ) : (
            <ul className="wishes">
              {[...wishes].map((w) => ({ w, n: countUnlocks(w, items) })).sort((a, b) => b.n - a.n).map(({ w, n }) => (
                <li key={w.id}>
                  <button className="wish" onClick={() => openWish(w)}>
                    <span className="wish-img"><GarmentThumb category={w.category} colorHex={w.colorHex} fabric={w.fabric} label="" faded /></span>
                    <span className="wish-txt">
                      <b>{w.name}</b>
                      <span className="unlocks">{looksLabel(n)}</span>
                      {w.note && <span className="wish-note">{w.note}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
