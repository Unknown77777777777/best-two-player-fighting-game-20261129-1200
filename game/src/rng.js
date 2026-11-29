// rng.js — seeded PRNG (mulberry32) so staging screenshots are deterministic.
// One job: deterministic randomness for rain and particles; seed comes from the URL.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('seed');
  if (raw === null) return (Math.random() * 0xffffffff) >>> 0;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? (n >>> 0) : 1;
}

export function shotFromUrl() {
  return new URLSearchParams(window.location.search).get('shot');
}
