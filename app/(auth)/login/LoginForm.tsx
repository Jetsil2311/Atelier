"use client";
import { useState, type FormEvent } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

export function LoginForm({ initialError }: { initialError?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState(initialError ?? "");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setState("sending");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${location.origin}/auth/callback` },
    });
    if (error) {
      setState("idle");
      // El trigger de altas rechaza correos que no están en la lista.
      setError(/database|saving new user|acceso/i.test(error.message) ? "Este correo no tiene acceso al guardarropa." : "No se pudo enviar el enlace. Intenta de nuevo en un momento.");
      return;
    }
    setState("sent");
  }

  if (state === "sent") {
    return <p className="msg" role="status">Listo. Revisa tu correo y abre el enlace desde este mismo teléfono.</p>;
  }
  return (
    <form onSubmit={submit} style={{ marginTop: 26 }}>
      <label className="eyebrow" htmlFor="email">Correo</label>
      <input id="email" className="field" type="email" autoComplete="email" inputMode="email" required
        value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" />
      <button className="btn" type="submit" disabled={state === "sending"}>{state === "sending" ? "Enviando…" : "Enviarme el enlace"}</button>
      {error && <p className="msg" role="alert">{error}</p>}
    </form>
  );
}
