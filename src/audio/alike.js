// ─── Whether two hooks would pass for one tune ────────────────────────────────
// For LISTEN, which doesn't play one that's close to one it has just played. Two hooks
// are alike if their first two bars are: three notes in four starting together, and at
// those the same shape, give or take a step of the scale, whatever pitch each sits at.
// Hooks are as hookOfWritten has them (transcribe.js): notes of [at, length, degree],
// in sixteenths and places in the scale.
const OPENING = 32;   // sixteenths
const TOGETHER = 0.75;
const APART = 0.8;    // steps of the scale, on average

const openingOf = hook => {
  const out = new Map();
  if (!hook?.notes) return out;
  // One that comes round sooner than that is heard going round.
  const round = Math.round(hook.beats * 4);
  for (let from = 0; from < OPENING; from += round) {
    for (const [at, , deg] of hook.notes) if (from + at < OPENING) out.set(from + at, deg);
  }
  return out;
};

export function alike(a, b) {
  const x = openingOf(a), y = openingOf(b);
  if (!x.size || !y.size) return false;
  const both = [...x.keys()].filter(at => y.has(at));
  if (both.length / (x.size + y.size - both.length) < TOGETHER) return false;
  const apart = both.map(at => x.get(at) - y.get(at)).sort((p, q) => p - q);
  const middle = apart[apart.length >> 1];
  return apart.reduce((sum, d) => sum + Math.abs(d - middle), 0) / apart.length <= APART;
}
