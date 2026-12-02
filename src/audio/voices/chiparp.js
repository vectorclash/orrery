import { audio, getVoiceBus } from '../context.js';
import { state, beat, pick, lerp, register, midiToHz, random } from '../../state.js';
import { createVoice } from '../transport.js';
import { logNote } from '../notes.js';
import { harmony } from '../harmony.js';
import { lines } from '../lines.js';
import { gain, filter, send } from '../synth.js';
import { pulseWave, chipOsc, frames, decay, FPS } from '../chiptune.js';
import { barIndex, inBar, step16 } from '../meter.js';

// Chip arpeggio: a chord on one channel. A sound chip with two pulse channels
// couldn't spare three for a chord, so the music took the chord's notes in turn,
// one a frame or two, too fast to hear as a tune: one oscillator buzzing a whole
// chord, the most recognisable sound in game music. Here it plays in rhythm, as
// the guitar or the stabs would: a pattern of hits a bar, each hit the chord
// (root, third, fifth, octave) cycled from the bottom. A song keeps one speed
// (every frame, or every other: a blur or a trill) and one duty cycle.
// Given the hook, it plays it as the chip did a lone note: the note and its
// octave in turn, a frame each.
//
// Sixteen steps a bar: x a hit that rings to the next, o a short one, '.' rests.
const PATTERNS = [
  'x.x.x.x.x.x.x.x.', // eighths, the drive under a chorus
  'x..x..x.x..x..x.', // the 3-3-2
  'x.o.x.o.x.oox.o.', // eighths with sixteenth pickups
  'x...x...x...x...', // a chord a beat
  'x-----x-----x---', // held across the bar, pushed in thirds
  '..x...x...x...x.', // the off-beats
];
const LEVEL = 0.18; // level-matched (K-weighted) to the analogue arpeggio

let pattern = null, speed = 2, duty = 0.5; // drawn at its first note, see play
let phrase = -1;
let prev = null;

function play(t, b) {
  if (!pattern) {
    pattern = pick(PATTERNS);
    speed = pick([1, 2, 2]);
    duty = pick([0.5, 0.25, 0.25]);
  }
  const line = lines.next('chiparp', b);
  if (line) {
    if (line.midi !== null) hit(t, [line.midi, line.midi + 12], line.dur * beat() * 0.9, line.vel, 1);
    return line.gap;
  }
  const p = Math.floor(barIndex(b) / 4);
  if (p !== phrase) { phrase = p; if (state.composer < 2 && random() < 0.35) pattern = pick(PATTERNS); }
  const i = step16(inBar(b)), ch = pattern[i];
  if (ch === '.' || ch === '-') return 0.25;
  let n = 1;
  while (i + n < 16 && pattern[i + n] === '-') n++;
  if (ch === 'x') while (i + n < 16 && pattern[i + n] === '.') n++;

  const seg = state.composer >= 2 ? harmony.pushed(b) : harmony.at(b);
  const v = harmony.voice(harmony.pcs(seg.degree, 3), prev, register(64, 28, 79));
  prev = v;
  const len = Math.min(n * 0.25, seg.end - b) * beat() * (ch === 'o' ? 0.5 : 0.92);
  hit(t, [...v, v[0] + 12], len, ch === 'o' ? 0.75 : 1, speed);
  return 0.25;
}

// The notes of `notes` in turn, `per` frames each, for `len` seconds.
function hit(t, notes, len, vel, per) {
  const bus = getVoiceBus('chiparp').dry;
  const peak = LEVEL * vel * lerp(0.75, 1, state.density);
  const dur = Math.max(len, 3 / FPS);
  for (const m of notes) logNote('chiparp', t, m, dur, vel);

  const stop = t + dur + 0.15;
  const o = chipOsc(pulseWave(duty), midiToHz(notes[0]), t, stop);
  const step = per / FPS;
  for (let k = 0, at = t; at < stop; k++, at += step) {
    o.frequency.setValueAtTime(midiToHz(notes[k % notes.length]), at);
  }
  const env = gain(0);
  // Struck, falling to half, then two steps a frame to nothing at the end.
  const held = decay(13, 7, Math.max(1, Math.round(dur * FPS / 10)));
  frames(env.gain, t, held.slice(0, Math.max(1, Math.floor(dur * FPS))), peak);
  const last = held[Math.min(held.length, Math.max(1, Math.floor(dur * FPS))) - 1];
  decay(last - 1, 0).forEach((l, i) => env.gain.setTargetAtTime(peak * l / 15, t + dur + i / FPS * 0.5, 0.0015));

  const lp = filter('lowpass', lerp(4500, 12000, state.brightness), 0.6);
  o.connect(env); env.connect(lp); lp.connect(bus);
  send(lp, audio.echoSend, 0.22);
  send(lp, audio.reverbSend, lerp(0.12, 0.3, state.spaciousness));
}

// Draws nothing on reset: every voice is reset at the start of a session, playing or not.
export const chiparpVoice = createVoice('chiparp', play, {
  role: 'motion',
  onReset: () => { pattern = null; phrase = -1; prev = null; },
});
