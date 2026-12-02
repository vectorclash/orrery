import { audio, getVoiceBus } from '../context.js';
import { state, beat, rand, pick, lerp, register, midiToHz, random } from '../../state.js';
import { createVoice } from '../transport.js';
import { logNote } from '../notes.js';
import { createPhraser } from '../phrase.js';
import { gain, filter, send, lfo } from '../synth.js';
import { pulseWave, chipOsc, frames, decay, FPS } from '../chiptune.js';

// Chip lead: the sound chip's pulse channel as the topline (see chiptune.js). A
// song keeps one duty cycle, as a game's lead mostly did: 25% (bright, reedy) most
// often, 12.5% (thin, nasal) or 50% (hollow, the clarinet of the chip). The tricks
// game composers played on it, written into their note data a frame at a time:
//   - the volume: struck at full, falling a step a frame to where it holds, and
//     stepping out at the end of the note, the staircase you can hear;
//   - a slide up into a long note from a semitone or two under it, a few frames;
//   - vibrato, but only once the note has held a while;
//   - a run's notes slur: a new note while one sounds slides from its pitch.
// The echo the composers faked on a spare channel is the song's tempo echo.
const phraser = createPhraser({ name: 'chip', base: () => register(65, 28, 84), lead: true });
const DUTIES = [0.25, 0.25, 0.25, 0.125, 0.5];
const LEVEL = 0.185; // level-matched (K-weighted) to the synth lead

let duty = null; // drawn at the first note: a draw on reset would move other voices'
let last = null; // { env, hz, until }: the note still sounding

function play(t, b) {
  const ev = phraser.next(b);
  if (ev.midi === null) return ev.gap;
  duty ??= pick(DUTIES);

  const bus  = getVoiceBus('chip').dry;
  const hz   = midiToHz(ev.midi);
  const dur  = ev.dur * beat();
  const peak = LEVEL * ev.vel * lerp(0.7, 1, state.density);
  logNote('chip', t, ev.midi, dur, ev.vel);

  const legato = last && t < last.until;
  if (legato) {
    last.env.gain.cancelScheduledValues(t);
    last.env.gain.setTargetAtTime(0, t, 0.004);
  }
  const env = gain(0), hold = Math.round(lerp(9, 12, ev.vel));
  const attack = legato ? [hold] : [15, 14, 13, ...decay(12, hold)];
  const end = Math.max(t + dur, t + attack.length / FPS) + 0.15;
  const o = chipOsc(pulseWave(duty), hz, t, end);
  // Slurred from the note before, or a slide up into a long one: three frames either way.
  const slide = 3 / FPS;
  const from = legato && last.hz !== hz ? last.hz : dur > 0.3 && random() < 0.35 ? hz * 2 ** (-pick([1, 2]) / 12) : null;
  if (from) {
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(hz, t + Math.min(slide, dur * 0.4));
  }
  // Vibrato after a quarter of a second, a quarter-tone deep at most.
  if (dur > 0.3) lfo(rand(5.6, 6.4), 22, t, end, 0.25, 0.15).connect(o.detune);

  const stepped = frames(env.gain, t, attack, peak);
  // Out two steps a frame from the note's end, or as soon as the attack is done.
  const out = Math.max(stepped, t + dur);
  decay(hold - 2, 0).forEach((l, i) => env.gain.setTargetAtTime(peak * l / 15, out + i / FPS * 0.5, 0.0015));

  // A little of the chip's top, rounded with the Brightness control.
  const lp = filter('lowpass', lerp(5000, 13000, state.brightness), 0.6);
  o.connect(env); env.connect(lp); lp.connect(bus);
  send(lp, audio.echoSend, 0.32);
  send(lp, audio.reverbSend, lerp(0.15, 0.35, state.spaciousness));
  last = { env, hz, until: t + dur + 0.05 };
  return ev.gap;
}

export const chipVoice = createVoice('chip', play, {
  entry: 'bar', role: 'lead',
  onReset: () => { last = null; duty = null; phraser.reset(); },
});
