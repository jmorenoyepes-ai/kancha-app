// Copia exacta de las reglas de Sport-web/src/lib/games.ts: la app juega con las mismas reglas que la web
export const GAMES = {
  penaltis: { title: "Racha de penaltis", goal: 5, percent: 10, minMsPerUnit: 1100, unit: "goles seguidos" },
  portero: { title: "El muro", goal: 15, percent: 12, minMsPerUnit: 700, unit: "atajadas" },
  tanda: { title: "Tanda de penales", goal: 2, percent: 8, minMsPerUnit: 5000, unit: "puntos", max: 5 },
} as const;
export type GameId = keyof typeof GAMES;

/** Meta de cada juego en palabras (la tanda se gana por dificultad, no por cantidad) */
export const goalText = (k: GameId) => (k === "tanda" ? "Gana en medio o más" : `${GAMES[k].goal} ${GAMES[k].unit}`);
/** Juegos con versión ligera nativa (2D) para celulares lentos */
export const HAS_LIGHT: GameId[] = ["penaltis", "portero"];

/** Dificultad del arquero en penaltis según la racha y la potencia (0..1). Igual que la web. */
export function penaltyKeeper(streak: number, power: number) {
  return {
    spread: 0.18 + power * 0.25 + streak * 0.01,
    read: Math.min(0.3 + streak * 0.05 + (1 - power) * 0.2, 0.6),
    speed: 6.4 + streak * 0.3,
    delay: Math.max(0.14, 0.22 - streak * 0.02),
    reach: 0.78 + Math.min(streak, 6) * 0.02,
  };
}
