import { audio, getVoiceBus, noise } from '../context.js';
import { state, beat, rand, pick, register, midiToHz, currentScale, random } from '../../state.js';
import { createVoice } from '../transport.js';
import { logNote } from '../notes.js';
import { production } from '../production.js';
import { harmony } from '../harmony.js';
import { osc, gain, filter, send, perc, shaper } from '../synth.js';
import { barBeats, barIndex, inBar, foldHits } from '../meter.js';

// Electric piano comping. The tone is two-operator FM, the standard way to
// synthesise a tine piano: a 1:1 modulator whose depth follows velocity gives
// the "bark" of a hard hit and decays to a mellow sustain, and a 14:1
// modulator adds the metallic tine ping. It plays chords the way a keyboard
// player comps — rootless voicings (3-5-7-9, the bass has the root) in
// syncopated rhythms, anticipating a chord change by an eighth note — through
// the Suitcase's stereo auto-pan.
//
// Three things a real one has that the bare FM lacked. No two tines are tuned
// alike: each note sits a cent or two off, always the same way, so a chord
// shimmers a little instead of locking like one oscillator. The chord goes
// through the piano's own preamp and speakers: a gentle, lopsided saturation
// (the pickup and the amp both bend one way more than the other, which is where
// the warm second harmonic and a hard chord's growl come from) and the cabinet's
// roll-off above 5 kHz. And when the keys lift, the felt dampers land on the tines.
const tuning = hz => ((Math.sin(hz * 12.9898) * 43758.5453) % 1) * 2.5; // cents, fixed per note
const CAB_DRIVE = 1.4;
const LEVEL = 0.77; // matched to the old voice's loudness
const COMPS = [
  [[0, 1.5], [1.5, 2.5]],             // Charleston
  [[0, 2], [2.5, 1.5]],
  [[0, 4]],
  [[0, 1], [1.5, 0.5], [2.5, 1.5]],
  [[0.5, 1], [2, 1], [3.5, 0.5]],     // off-beat stabs (last one anticipates)
  [[1, 0.5], [3, 0.5]],               // backbeat stabs
];
// For the newer composers, each genre comps in its own rhythm (one bar of
// [beat, length]): the jazz comps above were every genre's, a deep house track
// and a lo-fi one comping the same Charleston.
export const GENRE_COMPS = {
  jazz: COMPS,
  // House: chords on the off-beats, or held like an organ with a push.
  house: [
    [[0.5, 0.5], [1.5, 0.5], [2.5, 0.5], [3.5, 0.5]],
    [[0, 1.5], [1.75, 0.75], [3, 1]],
    [[0.75, 0.5], [2.25, 0.75], [3.5, 0.5]],
    [[0, 3.5]],
  ],
  // Amapiano: jazzy chords with room around them, pushed a sixteenth.
  amapiano: [
    [[0, 0.75], [1.5, 0.5], [2.75, 1.25]],
    [[0.75, 0.75], [2.5, 0.5], [3.25, 0.75]],
    [[0, 2], [2.75, 1.25]],
    [[0.5, 1], [2, 0.5], [3, 1]],
  ],
  // Lo-fi: lazy, held, a late hit before the next bar.
  lofi: [
    [[0, 2.5], [3.5, 0.5]],
    [[0, 4]],
    [[0, 1.5], [2.5, 1.5]],
    [[0.5, 3.5]],
    [[0, 2], [2.5, 1.5]],
  ],
  // Deep house: a chord or two a bar, left to ring into the echo.
  deep: [
    [[0.75, 0.5], [1.5, 1]],
    [[0, 1.5], [2.5, 0.5]],
    [[1.5, 2]],
    [[0.5, 0.5], [2.75, 1]],
    [[0, 2.5]],
    [[0.75, 1.5], [3.25, 0.5]],
  ],
  // Liquid drum & bass: long chords over the breaks.
  dnb: [
    [[0, 4]],
    [[0, 2], [2, 2]],
    [[0, 3], [3.5, 0.5]],
    [[0, 1.5], [1.5, 2.5]],
  ],
  // Funk: short sixteenth stabs, ghosting the groove.
  funk: [
    [[0, 0.25], [0.75, 0.25], [1.5, 0.5], [2.75, 0.25], [3.5, 0.5]],
    [[0.25, 0.25], [1, 0.5], [2.25, 0.25], [3, 0.5]],
    [[0, 0.5], [1.75, 0.25], [2.5, 0.5], [3.75, 0.25]],
    [[0.5, 0.25], [1.5, 0.25], [2, 0.5], [3.25, 0.5]],
  ],
  // UK garage: 2-step stabs.
  garage: [
    [[0.75, 0.5], [2.25, 0.5], [3.5, 0.5]],
    [[0, 0.5], [1.75, 0.5], [3, 0.5]],
    [[0.5, 0.5], [1.75, 0.5], [3.25, 0.5]],
  ],
  // Nu-disco: sixteenth pushes into the beat, and the up-beat answer.
  disco: [
    [[0.5, 0.25], [1, 0.5], [2.5, 0.25], [3, 0.5]],
    [[0, 0.5], [0.75, 0.5], [2, 0.5], [2.75, 0.5]],
    [[0.25, 0.25], [0.75, 0.75], [2.25, 0.25], [2.75, 0.75]],
  ],
  // Afrobeats: the tresillo, twice a bar, or answering off-beats.
  afro: [
    [[0, 0.75], [0.75, 0.75], [1.5, 0.5], [2, 0.75], [2.75, 0.75], [3.5, 0.5]],
    [[0.5, 0.5], [1.25, 0.5], [2.5, 0.5], [3.25, 0.5]],
  ],
  // Bossa nova: the partido alto, two-bar clave feel in one bar, short and dry.
  bossa: [
    [[0, 0.5], [1.5, 0.5], [2.5, 0.5], [3.5, 0.5]],
    [[0, 0.75], [1, 0.5], [2.5, 0.5], [3, 0.75]],
    [[0.5, 0.5], [1.5, 0.5], [3, 0.5], [3.5, 0.5]],
    [[0, 1], [1.5, 1], [3, 0.5]],
  ],
  // Reggae: the skank on every off-beat, or the organ's bubble around it.
  reggae: [
    [[0.5, 0.25], [1.5, 0.25], [2.5, 0.25], [3.5, 0.25]],
    [[0.5, 0.25], [0.75, 0.25], [1.5, 0.25], [2.5, 0.25], [2.75, 0.25], [3.5, 0.25]],
    [[0.5, 0.4], [1.5, 0.4], [2.5, 0.4], [3.5, 0.4]],
  ],
  // Soul: the backbeat chop with the guitar, or held chords with a push.
  soul: [
    [[1, 0.5], [3, 0.5]],
    [[0, 1.5], [1.5, 0.5], [3, 1]],
    [[0, 0.75], [1, 0.5], [2.5, 0.5], [3, 0.5]],
    [[0, 2], [2.5, 0.5], [3, 1]],
  ],
  // Gospel: big held chords, the push into the next bar, a quick walk-up.
  gospel: [
    [[0, 2], [2, 1.5], [3.5, 0.5]],
    [[0, 1.5], [1.5, 1.5], [3, 0.5], [3.5, 0.5]],
    [[0, 1], [1, 1], [2, 1], [3, 0.5], [3.5, 0.5]],
    [[0, 3], [3, 0.5], [3.5, 0.5]],
  ],
  // House piano: the Italo and Chicago riffs, syncopated stabs that never land twice the same.
  piano_house: [
    [[0, 0.5], [0.75, 0.5], [1.5, 0.5], [2.5, 0.5], [3.25, 0.5]],
    [[0, 0.75], [0.75, 0.75], [1.5, 0.5], [2.5, 0.75], [3.25, 0.75]],
    [[0.5, 0.5], [1.25, 0.5], [2, 0.5], [2.75, 0.5], [3.5, 0.5]],
    [[0, 0.5], [0.75, 0.25], [1.5, 0.5], [2.25, 0.25], [3, 0.5], [3.5, 0.5]],
  ],
  // City pop: sixteenth pushes and a held chord to answer them.
  citypop: [
    [[0, 0.75], [0.75, 0.75], [2, 0.5], [2.75, 1.25]],
    [[0, 1.5], [1.75, 0.25], [2.5, 0.5], [3.5, 0.5]],
    [[0.5, 0.5], [1.5, 0.5], [2, 0.75], [3.25, 0.75]],
    [[0, 2], [2.75, 0.25], [3.5, 0.5]],
  ],
};
export const COMPS_FOR = {
  JAZZ: 'jazz', BLUES: 'jazz',
  'DEEP HOUSE': 'deep', 'AFRO HOUSE': 'house', AMAPIANO: 'amapiano', 'LO-FI': 'lofi',
  'LIQUID DNB': 'dnb', FUNK: 'funk', 'UK GARAGE': 'garage', 'NU-DISCO': 'disco', AFROBEATS: 'afro',
  'BOSSA NOVA': 'bossa', REGGAE: 'reggae', HOUSE: 'house', 'TRIP-HOP': 'lofi', JUNGLE: 'dnb',
  SOUL: 'soul', GOSPEL: 'gospel', 'CITY POP': 'citypop', DUBSTEP: 'dnb', PHONK: 'lofi',
  VAPORWAVE: 'citypop', AURA: 'deep',
};
// What a comp is drawn from: the old list for the first composer, note for note.
const comps = () => (state.composer >= 2 ? GENRE_COMPS[COMPS_FOR[state.language] ?? 'jazz'] : COMPS);

let comp = COMPS[0], curBar = -1, prev = null, panRate = 4.5;
let compFor = null; // the language `comp` was drawn for

function tine(t, hz, vel, dur, out) {
  const end = t + dur + 0.6;
  const cents = tuning(hz);
  const car = osc('sine', hz, t, end, cents);
  const mod = osc('sine', hz, t, end, cents), modAmt = gain(0);
  modAmt.gain.setValueAtTime(hz * (0.5 + 2.3 * vel * vel), t);
  modAmt.gain.setTargetAtTime(hz * 0.22, t, 0.2);
  mod.connect(modAmt); modAmt.connect(car.frequency);
  const ping = osc('sine', hz * 14, t, t + 0.2), pingAmt = gain(0);
  perc(pingAmt.gain, t, hz * 1.4 * vel, 0.07, 0.001);
  ping.connect(pingAmt); pingAmt.connect(car.frequency);

  const env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(vel, t + 0.003);
  env.gain.setTargetAtTime(0, t + 0.003, 0.6 + 1.6 * Math.sqrt(220 / hz));
  env.gain.setTargetAtTime(0, t + dur, 0.09);
  car.connect(env); env.connect(out);
  // The damper: a fixed place in the noise, so it takes no draw from the voice's stream.
  const thud = noise(t + dur, 0.04, (hz * 0.0137) % 1), thLp = filter('lowpass', 650), thE = gain(0);
  perc(thE.gain, t + dur, vel * 0.05, 0.025, 0.002);
  thud.connect(thLp); thLp.connect(thE); thE.connect(out);
}

function strike(t, b, lenBeats) {
  // Anticipation: a hit within an eighth of a chord change voices the new chord.
  const cur = harmony.at(b);
  const seg = b + 0.5 >= cur.end - 1e-6 ? harmony.at(cur.end) : cur;
  let pcs = harmony.pcs(seg.degree, 3);
  if (currentScale().length === 7 || typeof seg.degree === 'object') {
    const [root, , , , ninth] = harmony.pcs(seg.degree, 5);
    pcs = harmony.pcs(seg.degree, 4).slice(1);          // 3rd, 5th, 7th
    if ((ninth - root + 12) % 12 !== 1) pcs.push(ninth); // skip a ♭9 (avoid note)
    // Composer 4: the chord's own notes, and colour only where the tune agrees with it.
    if (state.composer >= 4) {
      const own = harmony.voiced(seg);
      pcs = pcs.filter(pc => own.includes(pc) || harmony.fits(pc, seg));
    }
  }
  const v = harmony.voice(pcs, prev, register(60, 28, 77), { name: 'rhodes', from: b, to: b + lenBeats });
  prev = v;
  for (const m of v) logNote('rhodes', t, m, lenBeats * beat(), 0.75);

  const bus = getVoiceBus('rhodes').dry;
  const pan = audio.ctx.createStereoPanner();
  const panLfo = osc('sine', panRate, t, t + lenBeats * beat() + 0.8), panAmt = gain(0.45);
  panLfo.connect(panAmt); panAmt.connect(pan.pan);
  const out = gain(0.055 * 4 / v.length);
  const vel = rand(0.65, 0.95);
  for (const m of v) tine(t + rand(0, 0.012), midiToHz(m), vel * rand(0.9, 1), lenBeats * beat() * 0.95, out);
  // Preamp and cabinet.
  const pre = gain(CAB_DRIVE / out.gain.value * 0.2), amp = shaper(1.3, 0.2), cab = filter('lowpass', 5200, 0.7);
  const post = gain(out.gain.value / (CAB_DRIVE * 0.2) * LEVEL);
  out.connect(pre); pre.connect(amp); amp.connect(cab); cab.connect(post);
  post.connect(pan); pan.connect(bus);
  send(post, audio.reverbSend, 0.3);
  send(post, audio.echoSend, production()?.echo?.rhodes ?? 0);
}

function play(t, b) {
  const B = barBeats(), bar = barIndex(b, 1e-9), pos = inBar(b, 1e-9);
  if (bar !== curBar) {
    curBar = bar;
    if (bar % 2 === 0 && random() < 0.5) comp = pick(comps());
  }
  // A genre chosen while it plays: its comping from the next hit.
  if (state.composer >= 2 && compFor !== state.language) { comp = pick(comps()); compFor = state.language; }
  // A comp is a 4/4 bar's: in another meter, folded into its bar (see meter.js).
  const hits = foldHits(comp);
  const hit = hits.find(([p]) => Math.abs(p - pos) < 1e-6);
  if (hit) strike(t, b, hit[1]);
  const next = hits.find(([p]) => p > pos + 1e-6);
  return (next ? next[0] : B) - pos;
}

export const rhodesVoice = createVoice('rhodes', play, {
  entry: 'bar', role: 'motion',
  onReset: () => { curBar = -1; prev = null; comp = pick(comps()); compFor = state.language; panRate = rand(3.5, 5.5); },
});
