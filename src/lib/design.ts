import type { JerseyDesign } from "@/lib/api";

// Mismas opciones que el personalizador de la web (Sport-web/src/components/customizer/Customizer.tsx)
export const PALETTE = ["#111614", "#f4f1ea", "#efe4cf", "#1d6b3c", "#26874c", "#7a1f2b", "#b3262e", "#e8622c", "#f1c232", "#e3b04b", "#1c3a6e", "#3a7bd5", "#5a3a22", "#3a3f3c", "#d7ff3a", "#0e6b6b"];

export const PATTERNS: { id: JerseyDesign["pattern"]; label: string }[] = [
  { id: "solid", label: "Liso" },
  { id: "stripes", label: "Rayas" },
  { id: "hoops", label: "Franjas" },
  { id: "pinstripe", label: "Líneas finas" },
  { id: "sash", label: "Banda" },
  { id: "halves", label: "Mitades" },
  { id: "chevron", label: "Chevrón" },
  { id: "fade", label: "Degradé" },
];

export const PRESETS: { name: string; cfg: Partial<JerseyDesign> }[] = [
  { name: "Noche", cfg: { base: "#111614", secondary: "#3a3f3c", accent: "#d7ff3a", pattern: "fade", collar: "v", retro: false } },
  { name: "Clásico", cfg: { base: "#7a1f2b", secondary: "#efe4cf", accent: "#efe4cf", pattern: "solid", collar: "polo", retro: true } },
  { name: "Barrio", cfg: { base: "#f1c232", secondary: "#1c3a6e", accent: "#1c3a6e", pattern: "halves", collar: "round", retro: false } },
  { name: "Cancha", cfg: { base: "#1d6b3c", secondary: "#f4f1ea", accent: "#e3b04b", pattern: "stripes", collar: "v", retro: false } },
];

export const DEFAULT_DESIGN: JerseyDesign = { base: "#111614", secondary: "#e3b04b", accent: "#e3b04b", pattern: "stripes", collar: "v", sleeves: "short", numberStyle: "modern", retro: false, name: "", number: "" };

export const CUSTOM_NAME_FEE = 25000; // igual que la web
export const CUSTOM_NUMBER_FEE = 15000;
export const JERSEY_SLUG = "camiseta-a-tu-medida";
