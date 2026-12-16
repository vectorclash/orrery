import { audio, getVoiceBus, voiceIn } from '../context.js';
import { state, beat, rand, pick, lerp, register, random } from '../../state.js';
import { createVoice } from '../transport.js';
import { logNote } from '../notes.js';
import { createPhraser } from '../phrase.js';
import { gain, lfo, pluckBuffer, playBuffer } from '../synth.js';
import { rig } from '../amp.js';

// Lead guitar: one string at a time through a rig driven far harder than the rhythm
// guitar's (see amp.js), so a note that would die away on a clean guitar sings: the
// clipping holds its level up as the string decays. What a guitarist does to a
// tune, and a keyboard can't:
//   - bends: a long note is often reached by pushing the string up a whole step (or
//     a half) from the note below, the pitch arriving a little after the pick;
//   - vibrato, the string shaken once the note has settled, wide, as rock players do;
//   - legato: the next note of a run is picked as the last is still sounding, and
//     the fretting hand stops the old one.
// Into the echo and the hall, as a solo always is.
const phraser = createPhraser({ name: 'leadgtr', base: () => register(62, 28, 79), lead: true });
const LEVEL = 0.6; // into the amp
const RIG = { gain: 30, tight: 140, mids: 1, level: 0.035 }; // level-matched (K-weighted) to the synth lead
// The blues: a small valve amp just breaking up, so a note picked hard bites and a soft
// one is nearly clean.
const VALVE = { gain: 2.2, tight: 90, mids: 4, level: 0.042 };

let last = null; // the note still sounding: its envelope and when it ends

const sends = new WeakMap();
function out() {
  const blues = state.language === 'BLUES', r = blues ? rig('leadgtr:valve', VALVE) : rig('leadgtr', RIG);
  if (!sends.has(r.output)) {
    const echo = gain(0.3), verb = gain(0);
    r.output.connect(echo); r.output.connect(verb);
    sends.set(r.output, { echo, verb });
  }
  const s = sends.get(r.output);
  // Asked for every note: a voice let go gets fresh ways into the mix.
  r.output.connect(getVoiceBus('leadgtr').dry);
  s.echo.connect(voiceIn(audio.echoSend));
  s.verb.connect(voiceIn(audio.reverbSend));
  s.verb.gain.value = lerp(0.18, 0.4, state.spaciousness);
  return r;
}

function play(t, b) {
  const ev = phraser.next(b);
  if (ev.midi === null) return ev.gap;
  const dur = ev.dur * beat();
  const ring = dur + 0.08;
  logNote('leadgtr', t, ev.midi, dur, ev.vel);
  const r = out(), blues = state.language === 'BLUES'; // the neck pickup, rounder

  if (last && t < last.until) {
    last.env.gain.cancelScheduledValues(t);
    last.env.gain.setTargetAtTime(0, t, 0.006);
  }
  // A bend, from below, on a long note: a whole step most often.
  const bend = dur > 0.35 && random() < 0.4 ? pick([200, 200, 100]) : 0;
  const src = playBuffer(pluckBuffer(ev.midi - bend / 100, {
    t60: 3.5, bright: rand(0.72, 0.85) - (blues ? 0.2 : 0), pick: rand(0.1, 0.16), stretch: 0.4, length: ring + 0.1, pickup: blues ? 0.24 : 0.14,
  }), t, t + ring + 0.1);
  if (bend) {
    src.detune.setValueAtTime(0, t);
    src.detune.setTargetAtTime(bend, t + 0.03, 0.05);
  }
  // Vibrato once the note has settled: a third of a semitone, a little over five a second.
  if (dur > 0.3) lfo(rand(5.2, 6), 32, t, t + ring + 0.1, bend ? 0.32 : 0.2, 0.15).connect(src.detune);

  const level = LEVEL * ev.vel * lerp(0.8, 1, state.density);
  const env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(level, t + 0.002);
  env.gain.setTargetAtTime(0, t + dur, 0.03);
  src.connect(env); env.connect(r.input);
  last = { env, until: t + dur + 0.05 };
  return ev.gap;
}

export const leadgtrVoice = createVoice('leadgtr', play, {
  entry: 'bar', role: 'lead',
  onReset: () => { last = null; phraser.reset(); },
});
