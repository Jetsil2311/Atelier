import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Fraunces, Jost } from "next/font/google";
import { GarmentDefs } from "@/components/garments/Defs";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz", "SOFT"], variable: "--font-fraunces", display: "swap" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], style: ["normal", "italic"], weight: ["500", "600"], variable: "--font-cormorant", display: "swap" });
const jost = Jost({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-jost", display: "swap" });

export const metadata: Metadata = {
  title: "Atelier · Guardarropa de Andrea",
  description: "Tu clóset, el clima y la palabra de hoy.",
  appleWebApp: { capable: true, title: "Atelier", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F0EC" },
    { media: "(prefers-color-scheme: dark)", color: "#13161A" },
  ],
};

// Aplica tema y tinte guardados antes de pintar, para no parpadear.
const themeInit = `try{var s=JSON.parse(localStorage.getItem('atelier:look')||'null');var r=document.documentElement;if(s){var d=s.theme==='dark'||(s.theme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);r.dataset.dark=String(d);if(d===s.dark){r.style.setProperty('--paper',s.paper);r.style.setProperty('--accent',s.accent)}}else if(matchMedia('(prefers-color-scheme: dark)').matches){r.dataset.dark='true';r.style.setProperty('--paper','#13161A')}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${fraunces.variable} ${cormorant.variable} ${jost.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <GarmentDefs />
        {children}
      </body>
    </html>
  );
}
