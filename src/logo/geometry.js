// The Orrery logo's geometry, shared by scripts/logo.js (which writes the files) and the
// site's live logo (src/logo/live.js, which redraws the mark to the music).
//
// The mark is a planet, a fine orbit round it, and a spectrum standing on a ring: 48 bars laid
// out on the circle of fifths (C at the top, each fifth 30° clockwise). In the logo itself it is
// the spectrum of a C major chord: the chord's notes C, G and E the tallest, the rest of the
// scale lower, the other notes lowest. Live, it is whatever is sounding.
// The bars grow out of the ring: its inner edge is a true circle, only the bars' outer tips are
// round, and each gap between two bars ends in a round bottom sitting on the ring.
//
// Every mark is ONE path, filled even-odd (planet, orbit, ring and bars), so it behaves the
// same in any tool. The wordmark is Courier Prime, the site's font, turned into outlines
// (glyphs.js).

import { GLYPHS } from './glyphs.js';

export const INK = '#e4edf6';    // the site's brightest text (--ink-1)
export const GROUND = '#0a0a0f'; // the site's background

const f = (n) => +n.toFixed(3);
const rad = (d) => (d * Math.PI) / 180;
// 0° at the top, clockwise, like the halo.
const pol = (r, deg) => [f(50 + r * Math.sin(rad(deg))), f(50 - r * Math.cos(rad(deg)))];
const P = ([x, y]) => `${x} ${y}`;

// ---------------------------------------------------------------- the spectrum's shape
// What the bars show: two weights per place on the circle of fifths (0 C, 1 G, 2 D … 11 F),
// 0…1 each. `scale` raises a low, wide hill (the key's notes), `notes` a tall one (the notes
// sounding). The logo is C major's scale with its chord.
export const REST = {
  scale: Float32Array.from({ length: 12 }, (_, j) => (j <= 5 || j === 11 ? 1 : 0)), // F C G D A E B
  notes: Float32Array.from({ length: 12 }, (_, j) => (j === 0 || j === 1 || j === 4 ? 1 : 0)), // C G E
};

const angDist = (a, b) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return Math.min(d, 360 - d); };
// The height of the spectrum at angle theta, 0…1. The places are summed from F round to E, the
// order the logo was first drawn in, so the files come out the same to the last digit.
export function levelAt(theta, { scale, notes } = REST) {
  let v = 0.1 + 0.04 * Math.sin(rad(theta) * 7 + 0.8);
  for (let k = 0; k < 12; k++) {
    const j = (k + 11) % 12;
    if (scale[j]) v += 0.3 * scale[j] * Math.exp(-((angDist(theta, j * 30) / 8) ** 2) / 2);
  }
  for (let j = 0; j < 12; j++) if (notes[j]) v += 0.75 * notes[j] * Math.exp(-((angDist(theta, j * 30) / 9) ** 2) / 2);
  return Math.min(1, v);
}

export const circle = (r) => `M ${f(50 - r)} 50 A ${r} ${r} 0 1 0 ${f(50 + r)} 50 A ${r} ${r} 0 1 0 ${f(50 - r)} 50 Z`;

// The ring and its bars, as one outline plus the ring's inner circle.
// The round at the bottom of each gap is the largest that fits: a circle tangent to both bars'
// sides with its foot on the ring's outer edge (centre at d on the gap's bisector).
function spectrum({ n = 48, width = 2.3, ring = 1.5, r0 = 24.5, scale = 19.5, base = 2.5, shape = REST }) {
  const Ro = r0 + ring, s = Math.sin(Math.PI / n), hw = width / 2;
  const d = (Ro - hw) / (1 - s), rho = d * s - hw;
  const u = (deg) => [Math.sin(rad(deg)), -Math.cos(rad(deg))]; // outward
  const t = (deg) => [Math.cos(rad(deg)), Math.sin(rad(deg))];  // clockwise
  const at = (deg, r, side) => { const [ux, uy] = u(deg), [tx, ty] = t(deg); return [f(50 + ux * r + tx * side), f(50 + uy * r + ty * side)]; };
  const angle = (k) => (k * 360) / n;
  const feet = Array.from({ length: n }, (_, k) => {
    const [gx, gy] = pol(d, angle(k) + 180 / n).map((v) => v - 50);
    const proj = (deg) => { const [ux, uy] = u(deg); return gx * ux + gy * uy; };
    return { right: at(angle(k), proj(angle(k)), hw), left: at(angle(k + 1), proj(angle(k + 1)), -hw) };
  });
  // The shortest bars still rise clear of the rounds either side of them.
  const footR = Math.hypot(feet[0].right[0] - 50, feet[0].right[1] - 50), minTip = footR + Math.max(0.8, rho * 0.6);
  let p = `M ${P(feet[n - 1].left)}`;
  let reach = 0;
  const box = { x0: 50 - Ro, y0: 50 - Ro, x1: 50 + Ro, y1: 50 + Ro };
  for (let k = 0; k < n; k++) {
    const a = angle(k), tip = Math.max(minTip, r0 + base + scale * levelAt(a, shape));
    reach = Math.max(reach, tip + hw);
    const [cx, cy] = at(a, tip, 0);
    box.x0 = Math.min(box.x0, cx - hw); box.x1 = Math.max(box.x1, cx + hw);
    box.y0 = Math.min(box.y0, cy - hw); box.y1 = Math.max(box.y1, cy + hw);
    p += ` L ${P(at(a, tip, -hw))} A ${f(hw)} ${f(hw)} 0 0 1 ${P(at(a, tip + hw, 0))} A ${f(hw)} ${f(hw)} 0 0 1 ${P(at(a, tip, hw))}`;
    p += ` L ${P(feet[k].right)} A ${f(rho)} ${f(rho)} 0 0 0 ${P(feet[k].left)}`;
  }
  return { d: `${p} Z ${circle(r0)}`, reach, box };
}

// The whole mark as one even-odd path, and how far it reaches from the centre.
// `shape` is what the spectrum shows (REST, the logo, by default).
export function mark({ planet = 15.5, orbit = { r: 20.5, w: 1.1 }, ...spec } = {}) {
  const sp = spectrum(spec);
  let d = circle(planet);
  if (orbit) d += ' ' + circle(orbit.r + orbit.w / 2) + ' ' + circle(orbit.r - orbit.w / 2);
  return { d: `${d} ${sp.d}`, reach: sp.reach, box: sp.box };
}

// The small-size mark: no orbit (it would only blur into the planet), a bigger planet and a
// heavier ring and bars, the same chord.
export const smallMark = () => mark({ planet: 17, orbit: null, width: 3.2, ring: 2.8, r0: 23.5, scale: 19, base: 2.5 });

// Half the side of the square a mark is drawn in: a little past its furthest reach.
export const markRadius = (m) => Math.ceil(m.reach * 2) / 2 + 0.5;

// ---------------------------------------------------------------- the wordmark
// Re-draw a glyph's path (font units, y up) at x0, baseline y0, scale k, y down.
function placeGlyph(d, x0, y0, k) {
  const tok = d.match(/[MLQCTHVZ]|-?\d*\.?\d+(?:e-?\d+)?/gi);
  let out = '', i = 0, cmd = '';
  const X = (v) => f(x0 + v * k), Y = (v) => f(y0 - v * k);
  const pairs = { M: 1, L: 1, T: 1, Q: 2, C: 3 };
  while (i < tok.length) {
    if (/[A-Z]/i.test(tok[i])) { cmd = tok[i++].toUpperCase(); if (cmd === 'Z') { out += 'Z'; continue; } }
    if (cmd === 'H') { out += `H${X(+tok[i++])}`; continue; }
    if (cmd === 'V') { out += `V${Y(+tok[i++])}`; continue; }
    const nPairs = pairs[cmd];
    if (!nPairs) throw new Error(`glyph path: unexpected command ${cmd}`);
    out += cmd;
    for (let j = 0; j < nPairs; j++) { out += `${j ? ' ' : ''}${X(+tok[i])} ${Y(+tok[i + 1])}`; i += 2; }
  }
  return out;
}

// "ORRERY", spaced as the site's titles are (0.32 em), its cap height `cap`, its left edge at x,
// its caps centred on y. Returns the path and its width.
export function wordmark(x, y, cap) {
  const k = cap / GLYPHS.capHeight, step = GLYPHS.glyphs.O.advance + 0.32 * GLYPHS.unitsPerEm;
  const left = GLYPHS.glyphs.O.bounds[0], baseline = y + cap / 2;
  let d = '', right = 0;
  [...'ORRERY'].forEach((ch, i) => {
    const g = GLYPHS.glyphs[ch], ox = x + (i * step - left) * k;
    d += placeGlyph(g.d, ox, baseline, k);
    right = ox + g.bounds[2] * k;
  });
  return { d, width: right - x };
}

// Mark and wordmark side by side, as one picture: the caps are 0.36 of the mark's height, as on
// the site's titles. Returns the view box and both paths.
export function lockup(m) {
  const R = markRadius(m), H = 2 * R, cap = 0.36 * H, gap = 0.3 * H;
  const w = wordmark(50 + R + gap, 50, cap);
  return { viewBox: `${f(50 - R)} ${f(50 - R)} ${f(H + gap + w.width)} ${f(H)}`, mark: m.d, word: w.d };
}
export const markViewBox = (m) => { const R = markRadius(m); return `${f(50 - R)} ${f(50 - R)} ${f(2 * R)} ${f(2 * R)}`; };
