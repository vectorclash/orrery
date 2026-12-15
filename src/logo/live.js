import { mark, lockup, markViewBox, REST, INK } from './geometry.js';
import { music, fifths } from '../visuals/music.js';
import { audio } from '../audio/context.js';

// ─── The live logo ────────────────────────────────────────────────────────────
// The mark is a spectrum on the circle of fifths, so while music plays it shows
// the music: each note's place rises as it sounds (the logo's C major chord
// becomes whatever chord is playing), the key's scale is the low hill under the
// peaks, and the planet swells a little on the kick. The places stay where they
// are in the logo (C at the top), the same directions as the ring's chord moons.
// With nothing sounding it settles back to the logo exactly.
//
// It reads the same note log as the scene (visuals/music.js: exact notes, timed
// to what is reaching the speakers), not an FFT. The page's <picture> is the
// logo before this takes over, and stays if it never does.

const NARROW = matchMedia('(max-width: 759px)');     // as the <picture>'s source
const STILL = matchMedia('(prefers-reduced-motion: reduce)');
const PLANET = 15.5, KICK = 2;                       // the planet's radius; how far a kick swells it
const HOLD = 1.5;                                    // seconds of silence before it settles back

const rest = mark();
const live = { scale: new Float32Array(12), notes: new Float32Array(12) };
const shape = { scale: Float32Array.from(REST.scale), notes: Float32Array.from(REST.notes) };
const heard = new Float32Array(12);
const drawn = { scale: Float32Array.from(REST.scale), notes: Float32Array.from(REST.notes), planet: PLANET };
let svg = null, markPath = null, peak = 0.4, weight = 0, quiet = Infinity;

// Swap the <picture> for an inline SVG of the same drawing, whose mark can move.
function mount() {
  const brand = document.getElementById('brand');
  if (!brand) return false;
  const NS = 'http://www.w3.org/2000/svg';
  const l = lockup(rest);
  svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Orrery');
  svg.setAttribute('fill', INK);
  markPath = document.createElementNS(NS, 'path');
  markPath.setAttribute('fill-rule', 'evenodd');
  markPath.setAttribute('d', l.mark);
  const word = document.createElementNS(NS, 'path');
  word.setAttribute('d', l.word);
  svg.append(markPath, word);
  const fit = () => {
    const vb = NARROW.matches ? markViewBox(rest) : l.viewBox;
    const [, , w, h] = vb.split(' ').map(Number);
    svg.setAttribute('viewBox', vb);
    svg.style.aspectRatio = `${w} / ${h}`;
    word.style.display = NARROW.matches ? 'none' : '';
  };
  fit();
  NARROW.addEventListener('change', fit);
  brand.replaceChildren(svg);
  return true;
}

const ease = (from, to, dt, tau) => from + (to - from) * (1 - Math.exp(-dt / tau));

// Called once a frame by the live view (visuals/animate.js), after the scene's
// music state has been brought up to date.
export function updateLogo(dt) {
  if (!svg && !mount()) return;

  // How loud each place on the circle is: every octave of it together. Paused,
  // the context stops and the note levels hold where they were, but nothing
  // sounds, so the logo settles back.
  heard.fill(0);
  if (audio.started && audio.ctx.state === 'running' && !STILL.matches) {
    for (let midi = 0; midi < 128; midi++) {
      const v = music.noteLevel[midi];
      if (v > 0) { const j = fifths(midi % 12); heard[j] = 1 - (1 - heard[j]) * (1 - Math.min(1, v)); }
    }
  }
  let top = 0;
  for (let j = 0; j < 12; j++) top = Math.max(top, heard[j]);
  // A slow level rider, so a quiet song still reaches the top and a loud one doesn't pin there.
  peak = top > peak ? top : Math.max(0.25, ease(peak, top, dt, 3));

  quiet = top > 0.02 ? 0 : quiet + dt;
  weight = ease(weight, quiet < HOLD ? 1 : 0, dt, quiet < HOLD ? 0.25 : 0.8);
  if (weight < 0.002) weight = 0; // the last of the glide home lands on the logo exactly

  const inKey = music.scale;
  let change = 0;
  for (let j = 0; j < 12; j++) {
    const n = Math.min(1, heard[j] / peak);
    live.notes[j] = ease(live.notes[j], n, dt, n > live.notes[j] ? 0.03 : 0.2);
    live.scale[j] = ease(live.scale[j], inKey.has((j * 7) % 12) ? 1 : 0, dt, 0.6); // place j is pitch class 7j
    shape.notes[j] = REST.notes[j] + (live.notes[j] - REST.notes[j]) * weight;
    shape.scale[j] = REST.scale[j] + (live.scale[j] - REST.scale[j]) * weight;
    change = Math.max(change, Math.abs(shape.notes[j] - drawn.notes[j]), Math.abs(shape.scale[j] - drawn.scale[j]));
  }
  const planet = +(PLANET + KICK * (STILL.matches ? 0 : music.hits.kick) * weight).toFixed(3);
  change = Math.max(change, Math.abs(planet - drawn.planet) / KICK);
  if (change < 0.002 && (weight || !change)) return; // too small a move to see, or at rest

  drawn.notes.set(shape.notes);
  drawn.scale.set(shape.scale);
  drawn.planet = planet;
  markPath.setAttribute('d', mark({ planet, shape }).d);
}
