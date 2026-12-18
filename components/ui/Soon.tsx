import Link from "next/link";

export function Soon({ eyebrow, title, lead, verse, verseRef }: { eyebrow: string; title: string; lead: string; verse: string; verseRef: string }) {
  return (
    <main className="screen plain">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="lead">{lead}</p>
      <p className="verse-q">“{verse}”</p>
      <p className="verse-ref" style={{ marginTop: 10 }}>{verseRef} · RVR 1909</p>
      <Link className="btn" href="/">Volver a Hoy</Link>
    </main>
  );
}
