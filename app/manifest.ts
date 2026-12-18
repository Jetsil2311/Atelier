import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Atelier · Guardarropa de Andrea",
    short_name: "Atelier",
    description: "Tu clóset, el clima y la palabra de hoy.",
    lang: "es-MX",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F2F0EC",
    theme_color: "#F2F0EC",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Plan de la semana", short_name: "Plan", url: "/plan" },
      { name: "Mi clóset", short_name: "Clóset", url: "/closet" },
    ],
  };
}
