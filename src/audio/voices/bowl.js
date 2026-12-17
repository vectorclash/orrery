import { audio, getVoiceBus, noise } from '../context.js';
import { rand, pick, register, midiToHz, beat, random } from '../../state.js';
import { createVoice } from '../transport.js';
import { logNote } from '../notes.js';
import { barBeats } from '../meter.js';
import { osc, gain, filter, send, perc } from '../synth.js';

// Singing bowl. A bowl is never quite round, so each way it rings is really two, a
// fraction of a hertz apart, and they drift in and out of step: the slow wobble that
// makes it a bowl and not a bell. The higher ones wobble faster and die sooner, and the
// lowest rings on for ten seconds or more.
//
// A real bowl's second partial is somewhere near 2.7 times its first, between notes,
// and would ring out of key under a whole song. These are tuned to the twelfth and the
// third above the double octave, as a tuned bell's are (see bell.js).
//
// Mostly it's struck, with a soft mallet; now and then it's sung, the mallet drawn round
// the rim, and swells up out of nothing. It only ever plays the tonic or the fifth: one
// stroke lasts through two or three chords, and those two belong under all of them.
const PARTIALS = [ // ratio, level, decay (× the ring), wobble (Hz)
  [1, 1, 1, 0.45], [3, 0.3, 0.55, 1.3], [5, 0.07, 0.3, 2.6], [8, 0.035, 0.12, 4.1],
];
const APART = 10; // seconds between strokes, about

function play(t) {
  // The power of two bars nearest APART: one at a crawl, four or eight in a dance tempo.
  const bar = barBeats() * beat();
  const bars = 2 ** Math.max(0, Math.round(Math.log2(APART / bar)));
  const wait = bars * barBeats();
  const home = register(57, 45, 69);
  const midi = home + pick([0, 0, 0, 7, 7, 12]);
  const hz = midiToHz(midi), ring = rand(9, 13), sung = random() < 0.25;
  const peak = rand(0.22, 0.28) * (sung ? 0.75 : 1);
  logNote('bowl', t, midi, ring * 0.6, sung ? 0.5 : 0.75);
  const out = gain(1), wobble = rand(0.8, 1.25);

  for (const [ratio, level, decay, beats] of PARTIALS) {
    if (sung && ratio > 3) continue;
    const e = gain(0), length = ring * decay, swell = sung ? 2.4 : ratio > 3 ? 0.003 : 0.012;
    perc(e.gain, t, peak * level, length, swell);
    for (const [side, share] of [[-0.5, 0.62], [0.5, 0.38]]) {
      const o = osc('sine', hz * ratio + side * beats * wobble, t, t + swell + length + 0.05), g = gain(share);
      o.connect(g); g.connect(e);
    }
    e.connect(out);
  }
  if (!sung) { // the mallet's felt against the rim
    const n = noise(t, 0.09), lp = filter('lowpass', 900, 0.5), e = gain(0);
    perc(e.gain, t, peak * 0.5, 0.06, 0.002);
    n.connect(lp); lp.connect(e); e.connect(out);
  }

  out.connect(getVoiceBus('bowl').dry);
  send(out, audio.reverbSend, 0.6);
  return wait;
}

export const bowlVoice = createVoice('bowl', play, { entry: 'bar', role: 'air', release: 0.8 });
