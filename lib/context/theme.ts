// Tinte de página y acento por estación o fiesta; acentos fijos que puede elegir.
import type { Season } from "@/lib/types";
import type { EventKey } from "./index";

interface ThemeTokens { paperLight: string; paperDark: string; accentLight: string; accentDark: string }

const THEMES: Record<string, ThemeTokens> = {
  navidad: { paperLight: "#F6EFE9", paperDark: "#14181A", accentLight: "#A5313B", accentDark: "#E4737D" },
  anio: { paperLight: "#F4F0E8", paperDark: "#16151A", accentLight: "#8A6510", accentDark: "#E8C766" },
  muertos: { paperLight: "#F6ECE0", paperDark: "#1B1410", accentLight: "#B0520F", accentDark: "#F2A24F" },
  patrias: { paperLight: "#F4F0E8", paperDark: "#121815", accentLight: "#1E7A46", accentDark: "#6BC28E" },
  valentin: { paperLight: "#F7EDEE", paperDark: "#1A1315", accentLight: "#B5384F", accentDark: "#E58A9D" },
  autumn: { paperLight: "#F5EDE2", paperDark: "#1A1511", accentLight: "#A35B22", accentDark: "#E0A15E" },
  winter: { paperLight: "#F1F0EE", paperDark: "#13161A", accentLight: "#46708A", accentDark: "#8FB5CC" },
  spring: { paperLight: "#F6F0EE", paperDark: "#17141A", accentLight: "#B0607A", accentDark: "#E3A0B3" },
  summer: { paperLight: "#F6F1E6", paperDark: "#181611", accentLight: "#9A6A12", accentDark: "#E9B652" },
};

export const ACCENTS: Record<string, { name: string; light: string; dark: string }> = {
  rosa: { name: "Rosa palo", light: "#A8606C", dark: "#D79BA5" },
  vino: { name: "Vino", light: "#7A2E3B", dark: "#C98A97" },
  salvia: { name: "Salvia", light: "#5C7862", dark: "#A3BFA8" },
  lila: { name: "Lila", light: "#7A6898", dark: "#B8A9D3" },
  niebla: { name: "Niebla", light: "#56728E", dark: "#9DB7D1" },
};

export function themeKey(season: Season, event: EventKey | null): string {
  if (event === "nochebuena" || event === "navidad") return "navidad";
  return event ?? season;
}

export function resolveTheme(opts: {
  season: Season; event: EventKey | null; dark: boolean; accent: string; neutral: boolean;
}): { paper: string; accent: string } {
  const t = THEMES[themeKey(opts.season, opts.event)] ?? THEMES.winter!;
  const paper = opts.dark ? t.paperDark : t.paperLight;
  let accent: string;
  if (opts.neutral) accent = opts.dark ? "#EFEBE5" : "#1C1A18";
  else if (opts.accent !== "auto" && ACCENTS[opts.accent]) accent = opts.dark ? ACCENTS[opts.accent]!.dark : ACCENTS[opts.accent]!.light;
  else accent = opts.dark ? t.accentDark : t.accentLight;
  return { paper, accent };
}
