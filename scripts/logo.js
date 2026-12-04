// Builds the Orrery logo from its geometry: `npm run logo`.
//
// The mark is a planet, a fine orbit round it, and the spectrum of a C major chord standing on
// a ring: 48 bars laid out on the circle of fifths (C at the top, each fifth 30° clockwise), the
// chord's notes C, G and E the tallest, the rest of the scale lower, the other notes lowest.
// The bars grow out of the ring: its inner edge is a true circle, only the bars' outer tips are
// round, and each gap between two bars ends in a round bottom sitting on the ring.
//
// Every mark is ONE path, filled even-odd (planet, orbit, ring and bars), so it behaves the
// same in any tool. The wordmark is Courier Prime, the site's font, turned into outlines
// (scripts/logo-glyphs.json, taken from fonts/courier-prime-400.woff2).
//
// Writes brand/ (the source files: marks and lockups, for dark and light grounds, and YouTube's
// video watermark) and the
// site's icons in images/ (favicon, Apple touch icon, the social preview image). The PNGs are
// drawn by headless Chrome; without it the SVGs are still written and the PNGs skipped.
// Last, it stamps index.html's links to the icons with a hash of each (?v=…): browsers keep
// a favicon for as long as its address stays the same, whatever the server says, so a new
// icon needs a new address.

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BRAND = path.join(ROOT, 'brand');
const IMAGES = path.join(ROOT, 'images');

export const INK = '#e4edf6';    // the site's brightest text (--ink-1)
export const GROUND = '#0a0a0f'; // the site's background

const f = (n) => +n.toFixed(3);
const rad = (d) => (d * Math.PI) / 180;
// 0° at the top, clockwise, like the halo.
const pol = (r, deg) => [f(50 + r * Math.sin(rad(deg))), f(50 - r * Math.cos(rad(deg)))];
const P = ([x, y]) => `${x} ${y}`;

// ---------------------------------------------------------------- the chord's spectrum
const CHORD = [0, 1, 4];               // C, G, E: places on the circle of fifths
const SCALE = [11, 0, 1, 2, 3, 4, 5];  // F C G D A E B
const angDist = (a, b) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return Math.min(d, 360 - d); };
function level(theta) {
  let v = 0.1 + 0.04 * Math.sin(rad(theta) * 7 + 0.8);
  for (const j of SCALE) v += 0.3 * Math.exp(-((angDist(theta, j * 30) / 8) ** 2) / 2);
  for (const j of CHORD) v += 0.75 * Math.exp(-((angDist(theta, j * 30) / 9) ** 2) / 2);
  return Math.min(1, v);
}

const circle = (r) => `M ${f(50 - r)} 50 A ${r} ${r} 0 1 0 ${f(50 + r)} 50 A ${r} ${r} 0 1 0 ${f(50 - r)} 50 Z`;

// The ring and its bars, as one outline plus the ring's inner circle.
// The round at the bottom of each gap is the largest that fits: a circle tangent to both bars'
// sides with its foot on the ring's outer edge (centre at d on the gap's bisector).
function spectrum({ n = 48, width = 2.3, ring = 1.5, r0 = 24.5, scale = 19.5, base = 2.5 }) {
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
    const a = angle(k), tip = Math.max(minTip, r0 + base + scale * level(a));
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
export function mark({ planet = 15.5, orbit = { r: 20.5, w: 1.1 }, ...spec } = {}) {
  const sp = spectrum(spec);
  let d = circle(planet);
  if (orbit) d += ' ' + circle(orbit.r + orbit.w / 2) + ' ' + circle(orbit.r - orbit.w / 2);
  return { d: `${d} ${sp.d}`, reach: sp.reach, box: sp.box };
}

// The small-size mark: no orbit (it would only blur into the planet), a bigger planet and a
// heavier ring and bars, the same chord.
export const smallMark = () => mark({ planet: 17, orbit: null, width: 3.2, ring: 2.8, r0: 23.5, scale: 19, base: 2.5 });

// ---------------------------------------------------------------- the wordmark
const GLYPHS = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/logo-glyphs.json'), 'utf8'));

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

// ---------------------------------------------------------------- files
const svgFile = (viewBox, body, size = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${size}>\n${body}\n</svg>\n`;

function markSVG(m, fill, ground) {
  const R = Math.ceil(m.reach * 2) / 2 + 0.5, vb = `${f(50 - R)} ${f(50 - R)} ${f(2 * R)} ${f(2 * R)}`;
  const bg = ground ? `<rect x="${f(50 - R)}" y="${f(50 - R)}" width="${f(2 * R)}" height="${f(2 * R)}" fill="${ground}"/>\n` : '';
  return svgFile(vb, `<title>Orrery</title>\n${bg}<path fill="${fill}" fill-rule="evenodd" d="${m.d}"/>`);
}

// Mark and wordmark side by side; the caps are 0.36 of the mark's height, as on the site's titles.
function lockupSVG(m, fill) {
  const R = Math.ceil(m.reach * 2) / 2 + 0.5, H = 2 * R, cap = 0.36 * H, gap = 0.3 * H;
  const w = wordmark(50 + R + gap, 50, cap);
  const vb = `${f(50 - R)} ${f(50 - R)} ${f(H + gap + w.width)} ${f(H)}`;
  return svgFile(vb, `<title>Orrery</title>\n<path fill="${fill}" fill-rule="evenodd" d="${m.d}"/>\n<path fill="${fill}" d="${w.d}"/>`);
}

// The mark above the wordmark, both centred on the planet. The gap is measured from the
// mark's lowest bar, not its square, since the bars are short at the bottom.
function stackedSVG(m, fill) {
  const R = Math.ceil(m.reach * 2) / 2 + 0.5, H = 2 * R, cap = 0.2 * H, gap = 0.16 * H;
  const top = m.box.y0 - 0.5, bottom = m.box.y1;
  const probe = wordmark(0, 0, cap), W = Math.max(H, probe.width);
  const x0 = 50 - W / 2, w = wordmark(50 - probe.width / 2, bottom + gap + cap / 2, cap);
  const vb = `${f(x0)} ${f(top)} ${f(W)} ${f(bottom + gap + cap + 0.5 - top)}`;
  return svgFile(vb, `<title>Orrery</title>\n<path fill="${fill}" fill-rule="evenodd" d="${m.d}"/>\n<path fill="${fill}" d="${w.d}"/>`);
}

// The icons a browser shows in its tabs: the small mark alone, on nothing, in the logo's ink
// with a faint dark edge, which looks the same as the plain shape on a dark tab and keeps it
// there on a light one. One colour, SVG and PNGs alike: Safari draws an SVG favicon without
// its dark-mode colour, and a mark too dark for the tab bar gets a light plate put behind it.
function faviconSVG() {
  const m = smallMark(), edge = 3, R = Math.ceil(m.reach * 2) / 2 + 0.5 + edge / 2;
  const vb = `${f(50 - R)} ${f(50 - R)} ${f(2 * R)} ${f(2 * R)}`;
  return svgFile(vb, `<path fill="none" stroke="${GROUND}" stroke-opacity="0.6" stroke-width="${edge}" stroke-linejoin="round" d="${m.d}"/>\n<path fill="${INK}" fill-rule="evenodd" d="${m.d}"/>`);
}

// A square icon on the site's ground (iOS rounds the corners itself; avatars crop it too).
function tileSVG(m, inset) {
  return svgFile('0 0 100 100', `<rect width="100" height="100" fill="${GROUND}"/>\n<g transform="translate(50 50) scale(${f((50 - inset) / m.reach)}) translate(-50 -50)"><path fill="${INK}" fill-rule="evenodd" d="${m.d}"/></g>`);
}

// The social preview, 1200×630: the stacked lockup centred on the site's ground, the tagline under it.
function ogHTML(stacked) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Courier Prime'; src: url('${pathToFileURL(path.join(ROOT, 'fonts/courier-prime-400.woff2'))}') format('woff2'); }
html, body { margin: 0; width: 1200px; height: 630px; background: ${GROUND}; overflow: hidden; }
body { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 40px; font-family: 'Courier Prime', monospace; }
img { height: 400px; display: block; }
p { margin: 0; color: #8a9db0; font-size: 24px; letter-spacing: 0.32em; margin-right: -0.32em; }
</style></head><body><img src="data:image/svg+xml;base64,${Buffer.from(stacked).toString('base64')}" alt=""><p>GENERATIVE MUSIC</p></body></html>`;
}
const pathToFileURL = (p) => 'file://' + p.split(path.sep).map(encodeURIComponent).join('/');

// ---------------------------------------------------------------- PNGs, by headless Chrome
const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find((p) => p && fs.existsSync(p));

function png(html, w, h, out, transparent = false) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'orrery-logo-'));
  const file = path.join(dir, 'page.html');
  fs.writeFileSync(file, html);
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${w},${h}`, `--screenshot=${out}`,
    ...(transparent ? ['--default-background-color=00000000'] : []),
    '--virtual-time-budget=2000', pathToFileURL(file),
  ], { stdio: 'ignore' });
  fs.rmSync(dir, { recursive: true, force: true });
}
const svgPage = (svg, w, h) => `<!doctype html><html><head><style>html,body{margin:0;background:transparent}img{display:block;width:${w}px;height:${h}px}</style></head><body><img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" alt=""></body></html>`;

function main() {
  fs.mkdirSync(BRAND, { recursive: true });
  const m = mark();
  const files = {
    'orrery-mark-light.svg': markSVG(m, INK),
    'orrery-mark-dark.svg': markSVG(m, GROUND),
    'orrery-mark-small-light.svg': markSVG(smallMark(), INK),
    'orrery-mark-small-dark.svg': markSVG(smallMark(), GROUND),
    'orrery-lockup-light.svg': lockupSVG(m, INK),
    'orrery-lockup-dark.svg': lockupSVG(m, GROUND),
    'orrery-stacked-light.svg': stackedSVG(m, INK),
    'orrery-stacked-dark.svg': stackedSVG(m, GROUND),
  };
  for (const [name, svg] of Object.entries(files)) fs.writeFileSync(path.join(BRAND, name), svg);
  fs.writeFileSync(path.join(IMAGES, 'favicon.svg'), faviconSVG());
  // The site's own copies: the header's logo, the lockup on wide screens and the mark on narrow.
  fs.writeFileSync(path.join(IMAGES, 'logo-lockup.svg'), lockupSVG(m, INK));
  fs.writeFileSync(path.join(IMAGES, 'logo-mark.svg'), markSVG(m, INK));
  console.log(`brand/: ${Object.keys(files).join(', ')}\nimages/: favicon.svg, logo-lockup.svg, logo-mark.svg`);

  if (!CHROME) { console.log('No Chrome found (set CHROME=…): PNGs skipped.'); stampIcons(); return; }
  // Like Bluesky's: PNG favicons at 32 and 16 px, which Safari's tabs take. Without them it
  // takes the Apple touch icon, and puts it on a tile (a circle, or a box).
  for (const size of [32, 16]) png(svgPage(faviconSVG(), size, size), size, size, path.join(IMAGES, `favicon-${size}.png`), true);
  png(svgPage(tileSVG(m, 14), 180, 180), 180, 180, path.join(IMAGES, 'apple-touch-icon.png'));
  png(ogHTML(stackedSVG(m, INK)), 1200, 630, path.join(IMAGES, 'og.png'));
  png(svgPage(tileSVG(m, 12), 800, 800), 800, 800, path.join(BRAND, 'orrery-avatar-800.png'));
  // YouTube's video watermark, 150×150 and shown at a third of that over the video: the
  // favicon's small mark with its faint dark edge, so it holds over a bright frame too.
  png(svgPage(faviconSVG(), 150, 150), 150, 150, path.join(BRAND, 'orrery-watermark-150.png'), true);
  console.log('images/favicon-32.png, images/favicon-16.png, images/apple-touch-icon.png, images/og.png, brand/orrery-avatar-800.png, brand/orrery-watermark-150.png');
  stampIcons();
}

// Each icon's link in index.html gets ?v= and the first 8 hex digits of the file's SHA-1.
function stampIcons() {
  const page = path.join(ROOT, 'index.html');
  let html = fs.readFileSync(page, 'utf8');
  for (const name of ['favicon-32.png', 'favicon-16.png', 'favicon.svg', 'apple-touch-icon.png', 'og.png']) {
    const file = path.join(IMAGES, name);
    if (!fs.existsSync(file)) continue;
    const v = createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 8);
    html = html.replace(new RegExp(`images/${name.replace('.', '\\.')}(\\?v=[0-9a-f]+)?"`, 'g'), `images/${name}?v=${v}"`);
  }
  fs.writeFileSync(page, html);
  console.log('index.html: icon links stamped');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
