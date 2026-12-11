// Small pure helpers shared by the scene files.

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// Progress (0..1) of item `i` out of `n` when the whole group is at progress `p`.
// Items start one after another; each takes `window` of the total to finish.
// window = 1 means all items move together, small values mean a strict one-by-one sequence.
export function stagger(p, i, n, window = 0.35) {
  const start = n > 1 ? (i / (n - 1)) * (1 - window) : 0;
  return clamp01((p - start) / window);
}

// Seeded random numbers, so the city is the same on every visit.
export function seededRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
