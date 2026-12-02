import { audio } from './context.js';
import { gain, filter } from './synth.js';

// ─── The guitar amp ───────────────────────────────────────────────────────────
// What makes an electric guitar a rock guitar: driven hard into an amplifier until
// it clips, then heard through a speaker cabinet. Distortion alone is the fizzy,
// buzzing sound of a cheap pedal into a mixing desk; the cabinet is most of the
// tone. Built here as a player's rig is:
//
//   tighten   a high-pass before the clipping (the "tube screamer" trick): low
//             notes clipped whole turn to flub, so the lows are cut going in
//   push      a broad lift around 800 Hz going in, so the mids clip first: the
//             bark and sing of a lead, rather than a buzz
//   two gain stages, as a high-gain amp's preamp has, soft-clipping (tanh) with a
//             little asymmetry (the even harmonics of a valve), a gentle low-pass
//             between them so the second stage doesn't clip the first one's fizz
//   cabinet   a 4×12: the speakers' cone break-up, a resonant roll-off from about
//             5 kHz falling 24 dB an octave, a presence peak near 2 kHz, a dip
//             in the upper mids' harshness, a low thump at 110 Hz from the closed back.
//
// Notes (one take of one guitar) are mixed into one rig, as strings are into one
// amp, so a chord clips together: a power chord's fifth and octave against its
// root is what's heard as heavy, and a third would turn to mud, which is why rock
// guitar voices them without one. One rig per voice and take, made once a session.
const curves = new Map();
function clipper(drive, bias) {
  const key = `${drive}|${bias}`;
  if (!curves.has(key)) {
    const c = new Float32Array(4096), norm = Math.tanh(drive * (1 + Math.abs(bias)));
    for (let i = 0; i < c.length; i++) {
      const x = (i / (c.length - 1)) * 2 - 1;
      c[i] = (Math.tanh(drive * (x + bias)) - Math.tanh(drive * bias)) / norm;
    }
    curves.set(key, c);
  }
  const ws = audio.ctx.createWaveShaper();
  ws.curve = curves.get(key);
  ws.oversample = '4x';
  return ws;
}
const peak = (hz, q, db) => { const f = filter('peaking', hz, q); f.gain.value = db; return f; };

function chain(nodes) {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
  return { input: nodes[0], output: nodes.at(-1) };
}

// A rig: `gain` how hard the preamp is driven (about 8 for crunch, 30 for a lead),
// `tight` the high-pass going in, `mids` the scoop (negative) or lift in the cabinet's
// low mids, `level` the output.
function makeRig({ gain: drive = 12, tight = 160, mids = -2, level = 0.1 }) {
  return chain([
    gain(1),
    filter('highpass', tight, 0.7),
    peak(800, 0.8, 6),
    gain(drive),
    clipper(1.6, 0.12),
    filter('lowpass', 6500, 0.5),
    gain(3),
    clipper(2.2, 0.05),
    filter('highpass', 85, 0.7),
    peak(110, 1.2, 3),
    peak(450, 0.9, mids),
    peak(1900, 1.1, 4),
    peak(3600, 2, -3),
    filter('lowpass', 5200, 1.1),
    filter('lowpass', 5800, 0.6),
    gain(level),
  ]);
}

// The rig `name` for this session (see beginSession: a new session is a new
// audio.dry), made the first time it's asked for.
const rigs = new WeakMap();
export function rig(name, opts) {
  if (!rigs.has(audio.dry)) rigs.set(audio.dry, new Map());
  const mine = rigs.get(audio.dry);
  if (!mine.has(name)) mine.set(name, makeRig(opts));
  return mine.get(name);
}
