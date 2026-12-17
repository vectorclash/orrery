import { audio, voiceIn } from '../context.js';
import { state, midiToHz, clamp, lerp } from '../../state.js';
import { createVoice, transport } from '../transport.js';
import { song } from '../song.js';
import { harmony } from '../harmony.js';
import { SOLFEGGIO } from '../tones.js';
import { osc, gain } from '../synth.js';

// ─── Binaural beat ────────────────────────────────────────────────────────────
// Under an AURA song, a soft low home note that isn't quite the same in both ears: a
// few hertz lower in the left than the right. On headphones each ear hears a steady tone
// and the beating between them is made in your head; on speakers they meet in the air,
// and it's a faint shimmer. The gap follows the music: about four hertz where it's
// stillest, ten at the top of a song that rises.
//
// It has to reach each ear untouched, so it joins the mix after the stage that folds the
// low end to mono and rides the width (see stereoImage in context.js), which would put
// some of each side in the other. Not an instrument: it comes with the genre, as
// VAPORWAVE's tape does, and draws no random numbers.
//
// One pair of tones for a section, or for a loop's pass, crossing into the next. Each
// turns a whole number of times in that stretch (a nudge of a hundredth of a hertz or
// so), so the pair fading out and the one fading in are in step, and nothing dips.
const LEVEL = 0.025;
const FADE = 2; // seconds
const GAP = [4, 10]; // Hz
const NONE = 1, REST = 64; // beats until it looks again: with nothing to play, and once a song's over

const gapAt = e => lerp(...GAP, clamp(e, 0, 1));

function play(t, b) {
  if (state.language !== SOLFEGGIO) return NONE;
  let beats, lift; // how long it holds, and how lively it is at each end (0–1)
  if (song.current) {
    const sec = song.sectionAt(b);
    if (!sec) return REST;
    beats = sec.start + sec.beats - b;
    const full = clamp(0.45 + song.base.density, 0, 1); // a still song's top isn't a rising one's
    lift = [b, sec.start + sec.beats].map(x => song.energyAt(sec, x) * full);
  } else {
    beats = harmony.cycleBeats() ? harmony.toCycleEnd(b) : REST;
    lift = [state.density, state.density];
  }
  const secs = transport.timeAt(b + beats) - t, end = t + secs;
  const hz = midiToHz(state.rootMidi), gaps = lift.map(gapAt), middle = (gaps[0] + gaps[1]) / 2;
  const out = audio.ctx.createChannelMerger(2), env = gain(0);
  const level = LEVEL * lerp(1, 0.7, (lift[0] + lift[1]) / 2);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(level, t + Math.min(FADE, secs));
  env.gain.setValueAtTime(level, end);
  env.gain.linearRampToValueAtTime(0, end + FADE);
  [-0.5, 0.5].forEach((side, ear) => {
    const mean = hz + side * middle, nudge = Math.round(mean * secs) / secs - mean;
    const o = osc('sine', hz + side * gaps[0] + nudge, t, end + FADE);
    o.frequency.setValueAtTime(hz + side * gaps[0] + nudge, t);
    o.frequency.linearRampToValueAtTime(hz + side * gaps[1] + nudge, end);
    o.connect(out, 0, ear);
  });
  out.connect(env);
  env.connect(voiceIn(audio.ears));
  return beats;
}

export const binauralVoice = createVoice('binaural', play);
