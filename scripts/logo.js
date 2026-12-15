// Builds the Orrery logo from its geometry: `npm run logo`.
//
// The geometry lives in src/logo/geometry.js, which the site's live logo (src/logo/live.js)
// draws from too: the mark is a planet, a fine orbit round it, and the spectrum of a C major
// chord standing on a ring of 48 bars laid out on the circle of fifths. The wordmark is Courier
// Prime, the site's font, turned into outlines (src/logo/glyphs.js).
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
import { INK, GROUND, mark, smallMark, markRadius, markViewBox, wordmark, lockup } from '../src/logo/geometry.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BRAND = path.join(ROOT, 'brand');
const IMAGES = path.join(ROOT, 'images');

const f = (n) => +n.toFixed(3);

// ---------------------------------------------------------------- files
const svgFile = (viewBox, body, size = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${size}>\n${body}\n</svg>\n`;

function markSVG(m, fill, ground) {
  const R = markRadius(m), vb = markViewBox(m);
  const bg = ground ? `<rect x="${f(50 - R)}" y="${f(50 - R)}" width="${f(2 * R)}" height="${f(2 * R)}" fill="${ground}"/>\n` : '';
  return svgFile(vb, `<title>Orrery</title>\n${bg}<path fill="${fill}" fill-rule="evenodd" d="${m.d}"/>`);
}

// Mark and wordmark side by side; the caps are 0.36 of the mark's height, as on the site's titles.
function lockupSVG(m, fill) {
  const l = lockup(m);
  return svgFile(l.viewBox, `<title>Orrery</title>\n<path fill="${fill}" fill-rule="evenodd" d="${l.mark}"/>\n<path fill="${fill}" d="${l.word}"/>`);
}

// The mark above the wordmark, both centred on the planet. The gap is measured from the
// mark's lowest bar, not its square, since the bars are short at the bottom.
function stackedSVG(m, fill) {
  const R = markRadius(m), H = 2 * R, cap = 0.2 * H, gap = 0.16 * H;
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
  const m = smallMark(), edge = 3, R = markRadius(m) + edge / 2;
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
