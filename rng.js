// rng.js — the game's only source of randomness: a small seeded generator
// (mulberry32) plus the two helpers the rack builder needs. Same seed in,
// same game out — that is what makes the screenshots reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one element of an array, uniformly, from the seeded stream.
export function pickFrom(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

// A fresh shuffled copy of an array (Fisher–Yates), drawn from the stream.
export function shuffled(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
