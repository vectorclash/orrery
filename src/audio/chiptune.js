import { audio, cycleTime } from './context.js';

// ─── The sound chip ───────────────────────────────────────────────────────────
// What chiptune is made of: the sound chips of the eighties' game consoles and home
// computers, played as instruments in pop songs. Such a chip had a few fixed
// channels -- two pulse waves, a triangle, a noise generator -- each with a 4-bit
// volume the music program wrote once a video frame, sixty times a second. Its
// sound is those limits:
//
//   pulse     a square wave with an adjustable duty cycle: 50% hollow, 25% bright
//             and reedy, 12.5% thin and nasal. The leads and the arpeggios.
//   triangle  the bass, built from a 32-step staircase rather than a smooth ramp,
//             with no volume control at all: on or off. The steps are its buzz.
//   noise     a 15-bit shift register clocked at one of a few rates: long mode is
//             a hiss (snares, hats, crashes), short mode a 93-step loop that rings
//             with a metallic pitch.
//   frames    volume moves in sixteen steps, one step a frame: an envelope is a
//             staircase you can just about hear, and a chord on one channel is its
//             notes taken in turn, a frame or two each (see chiparp.js).
//
// The waves here are band-limited (Web Audio builds them per octave), which the
// chips weren't: this is that sound as a modern record has it, the character kept and
// the grit that made it tiring at length gone.
export const FPS = 60;

const waves = new WeakMap(); // a PeriodicWave belongs to its context
function cached(key, make) {
  const ctx = audio.ctx;
  if (!waves.has(ctx)) waves.set(ctx, new Map());
  const cache = waves.get(ctx);
  if (!cache.has(key)) cache.set(key, make(ctx));
  return cache.get(key);
}

// A pulse wave of `duty` (0.125, 0.25 or 0.5), ±0.5 about its mean: +1 for the
// first `duty` of the cycle, −1 for the rest, as Fourier series.
const HARMONICS = 160;
export function pulseWave(duty) {
  return cached(`pulse${duty}`, ctx => {
    const re = new Float32Array(HARMONICS + 1), im = new Float32Array(HARMONICS + 1);
    for (let n = 1; n <= HARMONICS; n++) {
      const a = 2 * Math.PI * n * duty, k = 1 / (n * Math.PI);
      re[n] = k * Math.sin(a);
      im[n] = k * (1 - Math.cos(a));
    }
    return ctx.createPeriodicWave(re, im, { disableNormalization: true });
  });
}

// The triangle channel's staircase: 15 down to 0 and back up, 32 steps a cycle,
// ±0.5. Its Fourier series, step by step: a smooth triangle's odd harmonics, and
// the images of the staircase around the 32nd, which is the buzz.
const TRI_STEPS = [...Array(16)].map((_, i) => 15 - i).concat([...Array(16)].map((_, i) => i));
export function triangleWave() {
  return cached('triangle', ctx => {
    const N = 96, re = new Float32Array(N + 1), im = new Float32Array(N + 1);
    for (let n = 1; n <= N; n++) {
      let a = 0, b = 0;
      TRI_STEPS.forEach((v, k) => {
        const x = v / 15 - 0.5, t0 = k / 32, t1 = (k + 1) / 32, w = 2 * Math.PI * n;
        a += x * (Math.sin(w * t1) - Math.sin(w * t0)) / w;
        b += x * (Math.cos(w * t0) - Math.cos(w * t1)) / w;
      });
      re[n] = 2 * a; im[n] = 2 * b;
    }
    return ctx.createPeriodicWave(re, im, { disableNormalization: true });
  });
}

export function chipOsc(wave, hz, t, stop) {
  const o = audio.ctx.createOscillator();
  o.setPeriodicWave(wave);
  o.frequency.value = hz;
  o.start(t);
  o.stop(stop);
  return o;
}

// The noise channel: a 15-bit linear-feedback shift register stepped `rate` times a
// second, ±1. Feedback from bit 1 (long mode, 32,767 steps before it repeats: a
// hiss) or bit 6 (short mode, 93 steps: a metallic tone at rate / 93). One second
// of it per rate and mode, made once; no draws, so it moves nothing in the music.
const buffers = new Map();
function lfsrBuffer(rate, short) {
  const sr = audio.ctx.sampleRate, key = `${rate}|${short}|${sr}`;
  if (!buffers.has(key)) {
    const buf = audio.ctx.createBuffer(1, sr, sr), d = buf.getChannelData(0);
    const tap = short ? 6 : 1, step = rate / sr;
    let reg = 1, phase = 0;
    for (let i = 0; i < d.length; i++) {
      d[i] = reg & 1 ? -1 : 1;
      phase += step;
      while (phase >= 1) {
        phase -= 1;
        reg = (reg >> 1) | (((reg ^ (reg >> tap)) & 1) << 14);
      }
    }
    buffers.set(key, buf);
  }
  return buffers.get(key);
}
// Noise from `t` for `dur` seconds. It starts somewhere in the loop fixed by `t`, so
// hits differ from each other as the running register's would, and still draw nothing.
export function chipNoise(t, dur, rate, short = false) {
  const src = audio.ctx.createBufferSource();
  src.buffer = lfsrBuffer(rate, short);
  src.loop = true;
  src.start(t, ((cycleTime(t) * 7.31) % 1 + 1) % 1);
  src.stop(t + dur);
  return src;
}

// Volume as the chip had it: `levels` (0–15), one a frame from `t`, each times
// `peak` / 15. A step lands in a millisecond and a half, not at once: the
// staircase is heard, the clicks at each corner aren't. Returns the end.
export function frames(param, t, levels, peak, fps = FPS) {
  param.setValueAtTime(0, t);
  levels.forEach((l, i) => param.setTargetAtTime(peak * l / 15, t + i / fps, 0.0015));
  return t + levels.length / fps;
}

// The hardware's decay: from `from` down to `to`, one step every `per` frames.
export function decay(from, to, per = 1) {
  const out = [];
  for (let l = from; l >= to; l--) for (let i = 0; i < per; i++) out.push(l);
  return out;
}
