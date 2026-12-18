import { LoginForm } from "./LoginForm";

export const metadata = { title: "Entrar · Atelier" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="screen plain">
      <p className="eyebrow">Atelier</p>
      <h1>Tu guardarropa te espera</h1>
      <p className="lead">Escribe tu correo y te enviamos un enlace para entrar. Sin contraseñas.</p>
      <LoginForm initialError={error === "link" ? "El enlace ya no es válido. Pide uno nuevo." : undefined} />
      <p className="verse-q">“Fortaleza y honor son su vestidura; y en el día postrero reirá.”</p>
      <p className="verse-ref" style={{ marginTop: 10 }}>Proverbios 31:25 · RVR 1909</p>
    </main>
  );
}
