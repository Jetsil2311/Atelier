"use client";
import { useEffect, useState } from "react";

// Android/Chrome avisa una sola vez, al cargar, que la app se puede instalar. Se guarda para ofrecerlo en Ajustes.
interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();

export function useInstallCapture() {
  useEffect(() => {
    const on = (e: Event) => { e.preventDefault(); deferred = e as InstallEvent; listeners.forEach((f) => f()); };
    const done = () => { deferred = null; listeners.forEach((f) => f()); };
    window.addEventListener("beforeinstallprompt", on);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("beforeinstallprompt", on); window.removeEventListener("appinstalled", done); };
  }, []);
}

/** Cómo poner Atelier en la pantalla de inicio. No se muestra si ya se abrió como app. */
export function InstallNote() {
  const [env, setEnv] = useState<{ standalone: boolean; ios: boolean } | null>(null);
  const [, bump] = useState(0);

  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setEnv({ standalone, ios });
    const f = () => bump((n) => n + 1);
    listeners.add(f);
    return () => { listeners.delete(f); };
  }, []);

  if (!env || env.standalone) return null;

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    bump((n) => n + 1);
  }

  return (
    <div className="set">
      <h4>Tenerla como app</h4>
      {deferred ? (
        <>
          <p className="small">Instálala y se abre a pantalla completa desde tu inicio, como cualquier app.</p>
          <button className="link" onClick={install}>Instalar Atelier</button>
        </>
      ) : env.ios ? (
        <p className="small">En Safari, toca <b>Compartir</b> (el cuadro con la flecha) y luego <b>Agregar a pantalla de inicio</b>. Se abrirá a pantalla completa, como una app.</p>
      ) : (
        <p className="small">Desde el menú del navegador elige <b>Instalar app</b> o <b>Agregar a pantalla de inicio</b>.</p>
      )}
    </div>
  );
}
