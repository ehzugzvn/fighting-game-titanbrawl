// A small seeded random generator (mulberry32): the same seed always gives the
// same fight, which is what makes the screenshot scenes repeatable frame for
// frame. Live play seeds it from the clock; staged shots seed it fixed.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random value in [min, max) from the given seeded generator. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one element of an array with the given seeded generator. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
