"use client";
// Fotos con IA que se están creando o ya se crearon en esta visita. Viven fuera de las pantallas para que
// una foto que tarda un minuto siga su curso aunque ella cambie de pestaña, y aparezca donde se vea esa prenda o ese look.
import { useSyncExternalStore } from "react";

type Kind = "item" | "look";
const key = (k: Kind, id: string) => `${k}:${id}`;

const pending = new Set<string>();
const done = new Map<string, string>();
const subs = new Set<() => void>();
let version = 0;
const emit = () => { version++; subs.forEach((f) => f()); };

async function post(url: string, body: object): Promise<{ ok: true; photoUrl: string } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = (await res.json().catch(() => null)) as { ok?: boolean; photoUrl?: string; error?: string } | null;
    if (json?.ok && json.photoUrl) return { ok: true, photoUrl: json.photoUrl };
    return { ok: false, error: json?.error || "No se pudo crear la foto." };
  } catch {
    return { ok: false, error: "Sin conexión. Intenta de nuevo." };
  }
}

// Como mucho dos imágenes a la vez; las demás esperan su turno.
const MAX_AT_ONCE = 2;
let running = 0;
const queue: (() => void)[] = [];
const next = () => { while (running < MAX_AT_ONCE && queue.length) queue.shift()!(); };

/** Pide la foto. Si ya se está creando, no hace nada. Avisa al terminar con `onDone(error?)`. */
export function startPhoto(kind: Kind, id: string, onDone?: (error: string | null) => void): boolean {
  const k = key(kind, id);
  if (pending.has(k)) return false;
  pending.add(k); emit();
  queue.push(() => {
    running++;
    const req = kind === "item" ? post("/api/ai/studio", { itemId: id }) : post("/api/ai/look", { outfitId: id });
    void req.then((r) => {
      running--;
      pending.delete(k);
      if (r.ok) done.set(k, r.photoUrl);
      emit();
      onDone?.(r.ok ? null : r.error);
      next();
    });
  });
  next();
  return true;
}

/** Pide varias fotos; avisa una vez al final con cuántas salieron. */
export function startPhotos(kind: Kind, ids: string[], onAll?: (made: number, lastError: string | null) => void) {
  const fresh = ids.filter((id) => !pending.has(key(kind, id)));
  let left = fresh.length, made = 0, lastError: string | null = null;
  for (const id of fresh) {
    startPhoto(kind, id, (err) => {
      if (err) lastError = err; else made++;
      if (--left === 0) onAll?.(made, lastError);
    });
  }
}

/** Olvida la foto creada en esta visita (por ejemplo, cuando cambian las piezas del look). */
export function forgetPhoto(kind: Kind, id: string) {
  if (done.delete(key(kind, id))) emit();
}

/** Lee el estado de las fotos; la pantalla se vuelve a pintar cuando una cambia. */
export function usePhotoJobs() {
  useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => version, () => 0);
  return {
    busy: (kind: Kind, id: string) => pending.has(key(kind, id)),
    photo: (kind: Kind, id: string, fallback: string | null | undefined) => done.get(key(kind, id)) ?? fallback ?? null,
    fresh: (kind: Kind, id: string) => done.has(key(kind, id)),
  };
}
