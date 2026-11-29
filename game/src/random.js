// A seeded random source so a world (and a screenshot) is the same twice.
/** mulberry32: small, fast, good enough for terrain. Returns floats in [0, 1). */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer hash of two coordinates and a seed, in [0, 1): stable, order-free. */
export function hash2(seed, x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Pick one entry of `list` with a seeded source. */
export function pick(random, list) {
  return list[Math.floor(random() * list.length) % list.length];
}

/** A random value in [a, b) with a seeded source. */
export function range(random, a, b) {
  return a + random() * (b - a);
}
