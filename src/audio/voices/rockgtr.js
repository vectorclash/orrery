import { audio, getVoiceBus, voiceIn } from '../context.js';
import { state, beat, rand, pick, lerp, random } from '../../state.js';
import { createVoice } from '../transport.js';
import { logNote } from '../notes.js';
import { harmony } from '../harmony.js';
import { gain, pluckBuffer, playBuffer, settle } from '../synth.js';
import { rig } from '../amp.js';
import { barIndex, inBar, step16 } from '../meter.js';

// Rock guitar: power chords through a driven amp (see amp.js), double-tracked. A
// power chord is the root, the fifth and the octave, no third: distortion turns a
// third's beating against the root into mud, and the bare fifth into weight. Low on
// the neck, where the riffs are. Played two ways: let ring, a chord sustaining into
// the next, and palm-muted, the picking hand resting on the strings by the bridge
// so the root and fifth only chug, short and dark, the engine under a verse.
//
// Rock rhythm guitar is recorded twice, the same part played again, and the two
// takes panned hard left and right: they never quite agree, a few milliseconds and
// cents apart, and the difference is the width of a rock record. Each take here has
// its own strings, timing and tuning, through its own rig.
//
// Sixteen steps a bar: X an accented chord, x a chord, both ringing on through any
// '-' after them; m a palm-muted chug; '.' a rest (the fretting hand lets go).
const GENRE_PATTERNS = {
  rock: [
    'X-------X-------', // whole chords, ringing
    'X-----x-X-----x-', // with a push into the next
    'X-mmmmx-X-mmmmx-', // a chord, then chugging
    'mmmmmmmmX---X---', // chugs into chords
    'X--mX--mX-mmX---', // the 3-3-2
  ],
  // Pop-punk: down-picked eighths without a let-up, open or muted.
  punk: [
    'x-x-x-x-x-x-x-x-',
    'X-x-x-x-X-x-x-x-',
    'm-m-m-m-x-x-x-x-',
    'X-------m-m-m-m-',
  ],
  // Bitpop: big chords under the chip lead, or chugs under its runs.
  chip: [
    'X-------X-------',
    'X-mmX-mmX-mmX-mm',
    'x-x-x-x-x-x-x-x-',
  ],
  // Hyperpop: a wall of chord, now and then cut off.
  hyper: [
    'X-------X-------',
    'X---X---X---X---',
    'X-------X---.X--',
  ],
};
const PATTERNS_FOR = { 'POP-PUNK': 'punk', CHIPTUNE: 'chip', HYPERPOP: 'hyper', 'NEW WAVE': 'punk' };
const patterns = () => GENRE_PATTERNS[PATTERNS_FOR[state.language] ?? 'rock'];
const LEVEL = 0.5; // into the amp: how hard the strings drive it
const RIG = { gain: 10, tight: 170, mids: -2, level: 0.05 }; // level-matched (K-weighted) to 3 dB over the funk guitar: it carries a rock song, as a pad does others

let pattern = null, patternFor = null, phrase = -1;
let ringing = [null, null]; // each take's chord still sounding: its envelope

// The two takes into one stereo bus, made once a session.
const outs = new WeakMap();
function out() {
  if (!outs.has(audio.dry)) {
    const merge = audio.ctx.createChannelMerger(2), verb = gain(0);
    rig('rockgtr:L', RIG).output.connect(merge, 0, 0);
    rig('rockgtr:R', RIG).output.connect(merge, 0, 1);
    merge.connect(verb);
    outs.set(audio.dry, { merge, verb });
  }
  const o = outs.get(audio.dry);
  // The voice's way into the mix can change (a voice let go gets fresh ones), so it's
  // asked for every chord; connecting to the same one again does nothing.
  o.merge.connect(getVoiceBus('rockgtr').dry);
  o.verb.connect(voiceIn(audio.reverbSend));
  o.verb.gain.value = lerp(0.08, 0.2, state.spaciousness);
  return o;
}

// The power chord on the chord sounding at `b`: its root low on the neck (E2 up to
// E♭3), its own fifth (a diminished chord's is diminished: in key), the octave.
function powerChord(b) {
  const seg = state.composer >= 2 ? harmony.pushed(b) : harmony.at(b);
  const [r, , f] = harmony.pcs(seg.degree, 3);
  const root = 40 + ((r - 40 % 12 + 12) % 12);
  return { notes: [root, root + ((f - r + 12) % 12), root + 12], end: seg.end };
}

function strum(t, notes, seconds, kind) {
  const muted = kind === 'm';
  const strings = muted ? notes.slice(0, 2) : notes;
  const level = LEVEL * (kind === 'X' ? 1 : muted ? 0.55 : 0.85) * lerp(0.85, 1, state.density);
  const ring = muted ? Math.min(seconds, beat() * 0.22) : seconds;
  for (const m of strings) logNote('rockgtr', t, m, ring, kind === 'X' ? 1 : 0.8);
  out();
  [0, 1].forEach(take => {
    const at = t + (take ? rand(0.004, 0.014) : rand(0, 0.003));
    const cents = take ? rand(-4, 4) : rand(-1.5, 1.5);
    if (ringing[take]) {
      ringing[take].gain.cancelScheduledValues(at);
      ringing[take].gain.setTargetAtTime(0, at, 0.008);
    }
    const env = gain(0);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level, at + 0.002);
    env.gain.setTargetAtTime(0, at + ring, muted ? 0.02 : 0.03);
    strings.forEach((m, i) => {
      const s = at + i * 0.006; // a downstroke, low string first
      const src = playBuffer(pluckBuffer(m, {
        t60: muted ? 0.12 : 2.6, bright: muted ? 0.45 : rand(0.78, 0.88), pick: rand(0.08, 0.12),
        stretch: 0.4, length: ring + 0.1, pickup: take ? 0.1 : 0.13,
      }), s, s + ring + 0.1);
      settle(src, s, (muted ? 4 : 8) + cents, 0.04);
      src.connect(env);
    });
    env.connect(rig(`rockgtr:${take ? 'R' : 'L'}`, RIG).input);
    ringing[take] = env;
  });
}

function play(t, b) {
  const p = Math.floor(barIndex(b) / 4);
  if (p !== phrase) {
    phrase = p;
    if (!pattern || (state.composer < 2 && random() < 0.3)) { pattern = pick(patterns()); patternFor = state.language; }
  }
  if (patternFor !== state.language) { pattern = pick(patterns()); patternFor = state.language; }
  const i = step16(inBar(b)), ch = pattern[i];
  if (ch === '-') return 0.25;
  if (ch === '.') {
    for (const env of ringing) if (env) { env.gain.cancelScheduledValues(t); env.gain.setTargetAtTime(0, t, 0.01); }
    ringing = [null, null];
    return 0.25;
  }
  let n = 1;
  while (i + n < 16 && pattern[i + n] === '-') n++;
  const { notes, end } = powerChord(b);
  strum(t, notes, Math.min(n * 0.25, Math.max(0.25, end - b)) * beat() * 0.97, ch);
  return 0.25;
}

// Draws nothing on reset: every voice is reset at the start of a session, playing or not.
export const rockgtrVoice = createVoice('rockgtr', play, {
  entry: 'bar', role: 'motion',
  onReset: () => { pattern = null; patternFor = null; phrase = -1; ringing = [null, null]; },
});
