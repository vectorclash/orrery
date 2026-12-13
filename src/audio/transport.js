import { state, LOOKAHEAD } from '../state.js';
import { within, stream } from '../random.js';
import { asVoice, letGo } from './context.js';
import { barBeats, barOrigin } from './meter.js';

// ─── Transport: the shared musical clock ──────────────────────────────────────
// Voices schedule in *beats* and convert to audio time here, so bar lines,
// chord changes and drum steps all land on one grid. A tempo change re-anchors
// the clock at the current position instead of rescaling past beats, so the
// grid stays continuous when the BPM moves mid-playback.
let anchorTime = 0; // audio time at which the clock read `anchorBeat`
let anchorBeat = 0;
let bpm        = 120;

// A loop's passes each count from beat 0 (see conductLoop in scheduler.js), so a
// moment just before a pass began has another beat than the new count gives it.
// What's heard is behind what's scheduled -- by the output's latency, two seconds
// over AirPlay -- so the clocks before the last few restarts are kept for it.
const before = []; // { from: audio time it ran from, anchorTime, anchorBeat, bpm }, newest last
let since = 0;     // audio time the current count runs from
let counts = 0;    // how many counts there have been: a beat means something only within one
const KEEP = 4;

export const transport = {
  // Beat `from` (0, the start) = audio time `t`.
  start(t, from = 0) {
    anchorTime = t;
    anchorBeat = from;
    bpm        = state.tempo;
    before.length = 0;
    since = -Infinity;
    counts++;
  },

  // Which count the beats are in: it moves on at every start and restart, so a beat
  // kept from an earlier count can be told apart (see pending.js).
  get count() { return counts; },

  // From audio time `t` the count starts again at beat 0, at the state's tempo: the
  // next pass of a loop. The count up to `t` is kept for heardBeatAt.
  restartAt(t) {
    before.push({ from: since, anchorTime, anchorBeat, bpm });
    if (before.length > KEEP) before.shift();
    since = t;
    counts++;
    anchorTime = t;
    anchorBeat = 0;
    bpm        = state.tempo;
  },

  // The beat at audio time `t` as it was counted then, for whoever reads what's
  // being heard rather than what's being scheduled (the visuals): before a loop's
  // pass began, the count it ended. beatAt carries the current count back instead,
  // as scheduling needs: everything it asks about is still to come.
  heardBeatAt(t) {
    if (t >= since) return this.beatAt(t);
    for (let i = before.length - 1; i >= 0; i--) {
      const c = before[i];
      if (t >= c.from || i === 0) return c.anchorBeat + (t - c.anchorTime) * c.bpm / 60;
    }
    return this.beatAt(t);
  },

  // Returns true when the tempo changed since the last tick.
  tick(now) {
    if (state.tempo === bpm) return false;
    anchorBeat = this.beatAt(now);
    anchorTime = now;
    bpm        = state.tempo;
    return true;
  },

  beatAt(t) { return anchorBeat + (t - anchorTime) * bpm / 60; },
  timeAt(b) { return anchorTime + (b - anchorBeat) * 60 / bpm; },

  // First beat position at or after audio time `t` on a `div`-beat grid counted from
  // beat `from`.
  nextBeat(t, div = 1, from = 0) { return Math.ceil((this.beatAt(t) - from) / div - 1e-6) * div + from; },
};

// ─── Voice scheduling loop ────────────────────────────────────────────────────
// `play(t, beat)` schedules whatever starts at audio time `t` (musical position
// `beat`) and returns how many beats until it wants to run again.
//
// A voice that hasn't played yet, or sat idle while the clock moved on (it was
// out of the active set, or the tab's timers were throttled), rejoins on the
// next `entry`-beat grid line rather than replaying every missed note at once.
//
// `horizon` lets the scheduler stop every voice exactly at a chord change,
// switch key, then carry on — so no note straddles the old and new key.
//
// A voice plays and resets in its own random stream (see random.js), so what
// it draws doesn't depend on how its notes fall across ticks.
// `entry` 'bar' is the bar line, however long the song's bars are (see meter.js).
export function createVoice(name, play, { entry = 1, role = null, onReset = null, release = 0.2 } = {}) {
  let next = null; // beat position of the next event
  const grid = () => (entry === 'bar' ? barBeats() : entry);
  const from = () => (entry === 'bar' ? barOrigin() : 0);
  const voice = {
    name,
    role,
    entry,
    tick(now, horizon = now + LOOKAHEAD) {
      if (next === null || transport.timeAt(next) < now) next = transport.nextBeat(now, grid(), from());
      if (!(transport.timeAt(next) < horizon)) return;
      within(stream(name), () => asVoice(name, () => {
        while (transport.timeAt(next) < horizon) {
          const step = play(transport.timeAt(next), next);
          next += step > 0 ? step : 0.25; // a zero/NaN step would spin forever
        }
      }));
    },
    // Lets go of everything the voice has scheduled, from audio time `t` (see
    // letGo in context.js), with a release of time constant `release`. A voice
    // that was holding a note past `t` -- a pad's chord -- comes back on its
    // next `entry` line, as a voice joining then would.
    release(t) {
      letGo(name, t, release);
      if (next !== null) next = Math.min(next, transport.nextBeat(t, grid(), from()));
    },
    // `atBeat` restarts the voice at a specific position (a loop's top);
    // voices holding long notes use it to release them at that moment.
    reset(atBeat = null) {
      next = atBeat;
      if (onReset) voice.draw(() => onReset(atBeat));
    },
    // Runs `fn` in this voice's stream: for a voice's own methods that draw
    // (bass and drums choosing a style's patterns).
    draw(fn) { return within(stream(name), fn); },
  };
  return voice;
}
