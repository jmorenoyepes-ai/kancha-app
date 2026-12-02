/**
 * Cámara en perspectiva (estenopeica) para los juegos 2D: convierte metros del mundo en píxeles.
 * Mismo sistema de coordenadas que la web: x a lo ancho del arco, y hacia arriba, z hacia la cámara.
 * El arco mide 7,32 × 2,44 m y está en z = 0.
 */
export const GOAL_W = 7.32;
export const GOAL_H = 2.44;

export type Cam = { cx: number; horizon: number; f: number; camY: number; camZ: number };

/** Cámara en z = camZ: `halfWidth` metros a cada lado del centro llenan el ancho de pantalla en el plano z = fitZ */
export function makeCam(width: number, horizon: number, camZ: number, camY: number, halfWidth: number, fitZ = 0): Cam {
  return { cx: width / 2, horizon, f: (width / 2 / halfWidth) * (camZ - fitZ), camY, camZ };
}

/** Proyecta un punto del mundo: devuelve posición en pantalla y píxeles por metro a esa profundidad */
export function project(c: Cam, x: number, y: number, z: number) {
  "worklet";
  const d = Math.max(0.5, c.camZ - z);
  const s = c.f / d;
  return { x: c.cx + x * s, y: c.horizon - (y - c.camY) * s, s };
}

/** Inverso en el plano z dado (para apuntar con el dedo) */
export function unproject(c: Cam, sx: number, sy: number, z: number) {
  const s = c.f / (c.camZ - z);
  return { x: (sx - c.cx) / s, y: c.camY - (sy - c.horizon) / s };
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
