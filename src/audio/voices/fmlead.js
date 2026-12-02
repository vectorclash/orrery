import { audio, getVoiceBus } from '../context.js';
import { state, beat, rand, lerp, register, midiToHz } from '../../state.js';
import { createVoice } from '../transport.js';
import { logNote } from '../notes.js';
import { createPhraser } from '../phrase.js';
import { osc, gain, filter, send, lfo } from '../synth.js';

// FM lead: the sound of the 16-bit consoles' music, which came from an FM chip
// (four sine operators a voice, modulating one another) rather than the pulse and
// noise of the 8-bit ones (see chiptune.js), and of the digital synths of the late
// eighties. Its brass: a sine carrier, and a modulator at the same pitch whose
// depth rises with the note, so it swells from a muted start into a bright, buzzy
// tone (FM's index climbing is a brass player's lips buzzing harder) and settles
// back a little. A second modulator an octave up adds the edge. Two of them a few
// cents apart, as those patches were doubled, and vibrato once the note has held.
const phraser = createPhraser({ name: 'fmlead', base: () => register(63, 28, 82), lead: true });
const LEVEL = 0.099; // level-matched (K-weighted) to the synth lead

let last = null;

function play(t, b) {
  const ev = phraser.next(b);
  if (ev.midi === null) return ev.gap;
  const hz = midiToHz(ev.midi);
  const dur = ev.dur * beat();
  const end = t + dur + 0.3;
  logNote('fmlead', t, ev.midi, dur, ev.vel);

  if (last && t < last.until) {
    last.env.gain.cancelScheduledValues(t);
    last.env.gain.setTargetAtTime(0, t, 0.01);
  }
  const bright = lerp(0.7, 1.2, state.brightness) * (0.75 + 0.25 * ev.vel);
  const swell = Math.min(0.06, dur * 0.4);
  const vib = dur > 0.35 ? lfo(rand(5.4, 6), 12, t, end, 0.28, 0.2) : null;
  const sum = gain(1);
  for (const cents of [-5, 5]) {
    const car = osc('sine', hz, t, end, cents);
    // The swell: index from 0.8 to 2.6 over the attack, settling to 1.9.
    const mod = osc('sine', hz, t, end, cents), amt = gain(0);
    amt.gain.setValueAtTime(hz * 0.8 * bright, t);
    amt.gain.linearRampToValueAtTime(hz * 2.6 * bright, t + swell);
    amt.gain.setTargetAtTime(hz * 1.9 * bright, t + swell, 0.12);
    mod.connect(amt); amt.connect(car.frequency);
    const edge = osc('sine', hz * 2, t, end, cents), eAmt = gain(0);
    eAmt.gain.setValueAtTime(hz * 0.6 * bright, t);
    eAmt.gain.setTargetAtTime(hz * 0.25 * bright, t + swell, 0.2);
    edge.connect(eAmt); eAmt.connect(car.frequency);
    if (vib) for (const o of [car, mod, edge]) vib.connect(o.detune);
    car.connect(sum);
  }
  const peak = LEVEL * ev.vel * lerp(0.7, 1, state.density);
  const env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(peak, t + swell);
  env.gain.setTargetAtTime(peak * 0.82, t + swell, 0.15);
  env.gain.setTargetAtTime(0, t + dur, 0.05);
  const top = filter('lowpass', lerp(5000, 11000, state.brightness), 0.5);
  sum.connect(env); env.connect(top); top.connect(getVoiceBus('fmlead').dry);
  send(top, audio.reverbSend, lerp(0.15, 0.35, state.spaciousness));
  send(top, audio.echoSend, 0.22);
  last = { env, until: t + dur + 0.05 };
  return ev.gap;
}

export const fmleadVoice = createVoice('fmlead', play, {
  entry: 'bar', role: 'lead',
  onReset: () => { last = null; phraser.reset(); },
});
