export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A real mouse or trackpad: hover effects and cursor-driven motion only run here. */
export const hasFinePointer = () =>
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export const isPortrait = () => window.innerHeight > window.innerWidth;

export const clamp = (v: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, v));

export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Fonts change line breaks and glyph shapes; wait for them before measuring. */
export const fontsReady = (): Promise<void> =>
  (document.fonts?.ready ?? Promise.resolve()).then(() => undefined);
