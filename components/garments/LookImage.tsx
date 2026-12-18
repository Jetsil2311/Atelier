"use client";
import { useApp } from "@/components/app/AppProvider";
import { startPhoto, startPhotos, usePhotoJobs } from "@/lib/ai/photoJobs";
import { isTemp } from "@/lib/closet/outfit";
import type { Category, Item, Outfit } from "@/lib/types";
import { Flatlay } from "./Flatlay";

/** El look como foto (maniquí invisible) si ya existe; si no, el flat-lay dibujado. Mientras se crea, un velo que respira. */
export function LookImage({ outfit, compact = false, onPiece }: { outfit: Outfit; compact?: boolean; onPiece?: (slot: Category) => void }) {
  const jobs = usePhotoJobs();
  const url = isTemp(outfit) ? null : jobs.photo("look", outfit.id, outfit.photoUrl);
  const busy = !isTemp(outfit) && jobs.busy("look", outfit.id);
  return (
    <span className={`look-img${url ? " photo" : ""}${busy ? " busy" : ""}`}>
      {url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt={compact ? "" : `Foto del look ${outfit.title}`} loading="lazy" />
        : <Flatlay outfit={outfit} compact={compact} onPiece={onPiece} />}
      {busy && <span className="look-busy" role="status">{compact ? <span className="sr-only">Creando foto</span> : "Creando la foto del look…"}</span>}
    </span>
  );
}

/** Botón para crear (o rehacer) la foto del look. `ensureId` guarda primero una idea sin guardar. */
export function LookPhotoButton({ outfit, ensureId }: { outfit: Outfit; ensureId?: () => Promise<string | null> }) {
  const { aiImages, toast } = useApp();
  const jobs = usePhotoJobs();
  if (!aiImages || (isTemp(outfit) && !ensureId)) return null;
  const busy = !isTemp(outfit) && jobs.busy("look", outfit.id);
  const has = !isTemp(outfit) && !!jobs.photo("look", outfit.id, outfit.photoUrl);
  async function go() {
    const id = isTemp(outfit) ? await ensureId?.() : outfit.id;
    if (!id) return;
    toast("Creando la foto del look; tarda cerca de un minuto");
    startPhoto("look", id, (err) => toast(err ?? "La foto del look está lista"));
  }
  return (
    <button className="link" onClick={go} disabled={busy}>
      {busy ? "Creando foto…" : has ? "Otra foto" : "Ver en foto"}
    </button>
  );
}

/** Crea la foto de un look recién guardado, si las fotos con IA están activas. */
export function useAutoLookPhoto() {
  const { aiImages, toast } = useApp();
  return (id: string) => {
    if (aiImages) startPhoto("look", id, (err) => toast(err ?? "La foto del look está lista"));
  };
}

/** Crea la foto de estudio de una prenda recién guardada. */
export function useAutoStudioPhoto() {
  const { aiImages, toast } = useApp();
  return (id: string) => {
    if (aiImages) startPhoto("item", id, (err) => toast(err ?? "La foto de estudio está lista"));
  };
}

/** Para pedir de una vez las fotos que faltan. */
export function useBatchPhotos() {
  const { toast } = useApp();
  return (kind: "item" | "look", ids: string[]) => {
    if (!ids.length) return;
    toast(ids.length === 1 ? "Creando 1 foto" : `Creando ${ids.length} fotos; pueden tardar unos minutos`);
    startPhotos(kind, ids, (made, err) => toast(made === ids.length ? (made === 1 ? "La foto está lista" : `Las ${made} fotos están listas`) : `Salieron ${made} de ${ids.length}. ${err ?? ""}`.trim()));
  };
}

/** La foto de una prenda: la generada en esta visita, o la que ya tenía. */
export function useItemPhoto() {
  const jobs = usePhotoJobs();
  return (it: Pick<Item, "id" | "photoUrl">) => ({ url: jobs.photo("item", it.id, it.photoUrl), busy: jobs.busy("item", it.id), fresh: jobs.fresh("item", it.id) });
}
