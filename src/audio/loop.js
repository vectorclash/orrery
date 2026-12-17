// ─── Loops ────────────────────────────────────────────────────────────────────
// A loop is a whole number of bars that plays the same every time round, as a
// song's chorus plays what the first one did: its chords and hook are drawn from
// its seed, and at the top of each time round (each *pass*) the clock reads beat 0
// again and every voice and random stream starts again from the same place (see
// conductLoop in scheduler.js). So what plays is what exports, a link to it plays it
// note for note, and its WAV repeats without a seam.
//
// It's made for picture: a loop is LENGTH seconds exactly (a 10 s clip under a
// 10 s animation), and whole bars of 4/4 (loops are always 4/4, see meter.js), so
// the tempo is whatever fits a whole number of bars into those seconds, as near the
// tempo asked for as it can be. In 10 s that's 72, 96, 120 or 144 BPM; in 30 s, a
// choice every 8 BPM; and it prefers a number of bars that plays its chord
// progression through whole (see fit).
//
// A loop is { seed, length }: length in whole seconds. Its shape (see loopShape) is
// worked out from that and the plan's feel, the same wherever it's asked for: in
// Edit, in the export renderer, and in a page opening a link.
import { SCALE_NAMES } from '../state.js';
import { seeded, hashSeed, within } from '../random.js';
import { freeForm, languageOf, intervalsFor } from './language.js';
import { writeMotif, lineOver } from './hook.js';
import { withMeter, FOUR } from './meter.js';
import { buildForm } from './harmony.js';
import { parseChord } from './chords.js';

export const BAR = 4;                   // beats to a loop's bar
export const TEMPO_MIN = 40, TEMPO_MAX = 180; // the BPM slider's range

// A loop's chords as harmony.setForm takes them: { prog, colours, beats, unit }.
// `beats`, the whole progression's length; `unit`, one statement of it (composer 1's
// and 2's are AABA: unit is the A). Drawn from the loop's own stream, so they're the
// same however often they're asked for.
function chordsOf(seed, st) {
  const r = seeded(hashSeed(seed, 'loop', 'chords'));
  const scale = SCALE_NAMES[st.scaleIdx];
  const len = st.chordBeats || 4;
  if ((st.composer ?? 1) >= 2) {
    const prog = freeForm(r, st.language, scale, st.harmonyLock, st.composer);
    const durs = prog.map(t => parseChord(t, scale).dur);
    const sum = list => list.reduce((s, d) => s + d, 0) * len;
    // AABA, as freeForm writes when its loop is four chords or more: the A is a quarter.
    const q = prog.length / 4;
    const aaba = prog.length >= 4 && Number.isInteger(q) && prog.slice(0, q).every((t, i) => t === prog[q + i] && t === prog[3 * q + i]);
    return { prog, colours: null, beats: sum(durs), unit: aaba ? sum(durs.slice(0, q)) : sum(durs) };
  }
  const prog = within(r, () => buildForm(scale));
  return { prog, colours: prog.map(() => r()), beats: prog.length * len, unit: 4 * len };
}

// The whole number of bars that fills `seconds` at a tempo as near `tempo` as can
// be, preferring bars that play the chords through whole: all of them, then whole
// statements of the A, then part of one (a two-chord vamp out of four), then whole
// chords, and an even number of bars over an odd one. In BPM terms, playing the
// progression through whole is worth about 9%: 10 s at 115 BPM is 5 bars at 120
// rather than 4 at 96, unless 4 bars is the progression and 5 isn't.
export function fit(seconds, tempo, chords, chordLen) {
  let best = null;
  for (let bars = 1; ; bars++) {
    const t = bars * BAR * 60 / seconds;
    if (t > TEMPO_MAX) break;
    if (t < TEMPO_MIN) continue;
    const beats = bars * BAR;
    const whole = beats % chords.beats === 0 ? 0
      : beats % chords.unit === 0 ? 0.02
      : chords.unit % beats === 0 ? 0.05
      : beats % chordLen === 0 ? 0.09 : 0.15;
    const cost = Math.abs(Math.log(t / tempo)) + whole + (bars > 1 && bars % 2 ? 0.03 : 0);
    if (!best || cost < best.cost - 1e-9) best = { bars, tempo: t, cost };
  }
  // Too short for even a bar at the slowest tempo can't happen (LENGTH is at least 5 s:
  // a bar at 48 BPM); too long for the fastest neither. But never nothing.
  return best ?? { bars: 1, tempo: BAR * 60 / seconds };
}

// Everything about a loop that its seed, length and feel decide:
// { seed, seconds, bars, beats, tempo, prog, colours }.
// `plan` is a plan (see applyPlan in scheduler.js) with a `loop`.
export function loopShape(plan) {
  const { seed, length } = plan.loop;
  const st = plan.state;
  const chords = chordsOf(seed, st);
  const { bars, tempo } = fit(length, st.tempo, chords, st.chordBeats || 4);
  return { seed, seconds: length, bars, beats: bars * BAR, tempo, prog: chords.prog, colours: chords.colours };
}

// The line a loop writes for its chords, from stream `r`, with feel `st`: it has no song
// to write it one.
export function loopLine(r, st, tokens) {
  const scale = SCALE_NAMES[st.scaleIdx], cb = st.chordBeats || 4;
  const motif = writeMotif(r, languageOf(st.language), tokens, scale, cb, st.harmonyLock, { spoken: intervalsFor(st.language, st.composer) });
  return lineOver(motif, tokens, scale, cb);
}

// A loop's line without playing it: what its first pass will write (see enterPass in
// scheduler.js, whose streams are the loop's own). Null for composer 1's, which has none.
export function lineOfLoop(plan) {
  if ((plan.state.composer ?? 1) < 2) return null;
  return withMeter(FOUR, () => loopLine(seeded(hashSeed(plan.loop.seed, 'loop', 'writing')), plan.state, loopShape(plan).prog));
}

// Two shapes that play the same.
export const sameShape = (a, b) => !!a && !!b && a.seed === b.seed && a.seconds === b.seconds && a.bars === b.bars
  && a.tempo === b.tempo && JSON.stringify([a.prog, a.colours]) === JSON.stringify([b.prog, b.colours]);
