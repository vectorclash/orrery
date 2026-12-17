import { audio, getVoiceBus } from '../context.js';
import { state, beat, rand, pick, lerp, register, midiToHz, random } from '../../state.js';
import { createVoice } from '../transport.js';
import { logNote } from '../notes.js';
import { harmony } from '../harmony.js';
import { osc, gain, filter, send } from '../synth.js';
import { barIndex, inBar, step16 } from '../meter.js';
import { production } from '../production.js';

// House chord stab: a short, plucky minor-seventh chord on the off-beats and
// syncopations -- the organ/M1 stab of deep house and garage. Every stab is
// the chord's four tones (root, third, fifth, seventh), voice-led like the
// pads so the hand barely moves between chords. Each note is a pair of saws
// a few cents apart plus a square an octave down for body, through a lowpass
// whose envelope snaps shut with the amp: bright on the hit, dark on the tail.
// Into the tempo echo, which is what makes a stab sound like a record.
//
// Sixteen steps a bar; '.' rests. A pattern holds for a phrase (four bars),
// and a new phrase sometimes picks another.
const PATTERNS = [
  '..x...x...x...x.', // straight off-beats
  '...x..x....x..x.', // deep house syncopation
  '..x..x....x..x..', // push-pull
  'x.....x...x...x.', // on the one, then off-beats
  '...x...x..x...x.', // garage skip
];

// For the newer composers, each genre's own stabs: these five were every
// genre's, techno and afro house stabbing like deep house.
const GENRE_PATTERNS = {
  house: PATTERNS,
  // Deep house: two or three a bar and the echo in between.
  deep: [
    '...x..x.........', '......x......x..', '...x......x.....', '..x..x..........',
    'x.....x.........', '..........x..x..', '..x.......x.....', '...x..x......x..',
  ],
  // Dub techno: few stabs, far apart, for the echo to fill.
  techno: [
    '..x.......x..x..',
    '...x......x.....',
    '.x....x....x....',
    '......x.......x.',
  ],
  // UK garage: skippy, swung 2-step.
  garage: [
    '...x..x.x..x...x',
    '.x..x...x.x..x..',
    '..x.x...x..x.x..',
    '...x...x..x.x...',
  ],
  // Nu-disco: up-beats and sixteenth pushes.
  disco: [
    '..x...x...x.x.x.',
    'x..x..x.x..x..x.',
    '..x.x.x...x.x.x.',
  ],
  // Afro house: the tresillo and its answers.
  afro: [
    'x..x..x...x..x..',
    '..x..x....x..x..',
    'x..x....x..x..x.',
  ],
  // Reggae and dub: the off-beats, for the echo to throw around.
  reggae: [
    '..x...x...x...x.',
    '..x.......x.....',
    '..x...x...x..x..',
  ],
};
const PATTERNS_FOR = {
  'DEEP HOUSE': 'deep', AURA: 'deep', TECHNO: 'techno', 'MELODIC TECHNO': 'techno', 'UK GARAGE': 'garage',
  'NU-DISCO': 'disco', 'AFRO HOUSE': 'afro', AMAPIANO: 'afro', AFROBEATS: 'afro',
  REGGAE: 'reggae', DUBSTEP: 'techno', 'TRIP-HOP': 'techno', JUNGLE: 'techno',
};
const patterns = () => (state.composer >= 2 ? GENRE_PATTERNS[PATTERNS_FOR[state.language] ?? 'house'] : PATTERNS);

let pattern = null; // chosen on the first stab, see onReset
let patternFor = null; // the language it was chosen for
let phrase = -1;
let prev = null;

function play(t, b) {
  const p = Math.floor(barIndex(b) / 4);
  if (p !== phrase) {
    phrase = p;
    if (!pattern || (state.composer < 2 && random() < 0.35)) { pattern = pick(patterns()); patternFor = state.language; }
  }
  // A genre chosen while it plays: its stabs straight away.
  if (state.composer >= 2 && patternFor !== state.language) { pattern = pick(patterns()); patternFor = state.language; }
  const step = step16(inBar(b));
  if (pattern[step] === '.') return 0.25;

  const seg = state.composer >= 2 ? harmony.pushed(b) : harmony.at(b);
  const pcs = harmony.pcs(seg.degree, 4);
  const v   = harmony.voice(pcs, prev, register(62, 28, 79));
  prev = v;

  const bus   = getVoiceBus('stab').dry;
  const len   = beat() * lerp(0.35, 0.6, state.density); // short, a little longer when dense
  const peak  = rand(0.05, 0.06) * 4 / v.length;
  const end   = t + len + 0.25;
  for (const m of v) logNote('stab', t, m, len, 0.8);

  const top = lerp(1800, 6500, state.brightness);
  const lp = filter('lowpass', top, 2.2);
  lp.frequency.setValueAtTime(top, t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(300, top * 0.18), t + len);
  for (const midi of v) {
    const hz = midiToHz(midi);
    for (const d of [-7, 7]) osc('sawtooth', hz, t, end, d).connect(lp);
    const sq = osc('square', hz / 2, t, end), sqG = gain(0.35);
    sq.connect(sqG); sqG.connect(lp);
  }
  const env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(peak, t + 0.003);
  env.gain.setTargetAtTime(peak * 0.45, t + 0.003, len * 0.35);
  env.gain.setTargetAtTime(0, t + len, 0.04);
  lp.connect(env); env.connect(bus);
  send(env, audio.echoSend, production()?.echo?.stab ?? 0.32);
  send(env, audio.reverbSend, lerp(0.15, 0.45, state.spaciousness));
  return 0.25;
}

// Draws nothing on reset -- every voice is reset at the start of a session, playing or not,
// and a draw here would shift the shared random sequence under the voices that are playing.
export const stabVoice = createVoice('stab', play, {
  role: 'motion',
  onReset: () => { phrase = -1; prev = null; pattern = null; },
});
