import { audio, noise, voiceIn } from '../context.js';
import { state, beat } from '../../state.js';
import { createVoice } from '../transport.js';
import { song } from '../song.js';
import { harmony } from '../harmony.js';
import { barBeats, inBar } from '../meter.js';
import { gain, filter } from '../synth.js';
import { production, turned } from '../production.js';

// ─── Sweep ────────────────────────────────────────────────────────────────────
// The filter of French house and nu-disco: everything but the drums runs
// through a resonant lowpass that closes and opens again over a sixteen-bar
// cycle, so the groove keeps going while the music around it goes dark and
// then blooms back. Each cycle stays open for six bars, closes over two, then
// opens over eight -- slowly at first, rushing open at the end -- and lands
// fully open on the next cycle's downbeat, so the build arrives on the one.
//
// Depth sets how far it closes: at 1 down to about 220 Hz (the bass line and
// little else), at 0.5 about 2 kHz, at 0.25 a gentle darkening. The resonance
// rises as it closes, which is the "wah" in the sweep.
//
// It automates the filters of context.js's sweep stages (the voices' dry bus and
// their echo and hall sends). At sweep 0 it leaves them routed around at exactly
// unity and draws no random numbers, so nothing else moves.
const OPEN  = 20000; // Hz
const SHUT  = 220;   // Hz, at depth 1
const CYCLE = 64;    // beats: sixteen bars
const HOLD  = 24;    // beats fully open
const CLOSE = 8;     // beats closing; the rest of the cycle opens
const STEP  = 0.25;  // beats between automation points
const XFADE = 0.02;  // seconds, switching between the straight and filtered paths

// How far closed (0 open … 1 shut) the filter is at beat `b`.
export function closedAt(b) {
  const p = ((b % CYCLE) + CYCLE) % CYCLE;
  if (p < HOLD) return 0;
  if (p < HOLD + CLOSE) {
    const x = (p - HOLD) / CLOSE;
    return x * x * (3 - 2 * x);
  }
  const x = (p - HOLD - CLOSE) / (CYCLE - HOLD - CLOSE);
  return 1 - x * x;
}

// A song's build (see BUILDS in song.js) can take the filter over, whatever
// the depth: shut as far as the build says (0.7 is about 850 Hz, 0.9 about
// 350) at the start and opening, slowly and then in a rush, until it is fully
// open where the build ends -- the music brightening into the drop.
export function buildClosed(b) {
  const sec = song.sectionAt(b);
  if (!sec?.build?.filter) return null;
  const x = Math.min(1, (b - sec.start) / Math.max(1, sec.beats - sec.gap));
  return sec.build.filter * (1 - x * x);
}

// A genre's own slow turn (see production.js), where the SWEEP control is off: through
// each section from its top, or in a loop a whole number of times a pass, so it comes
// round where it began.
function turnAt(b) {
  const turn = production()?.turn;
  if (!turn || state.sweep > 0) return null;
  const sec = song.sectionAt(b), phrase = turn.bars * 4;
  if (sec) return turned(turn, b - sec.start, phrase);
  const pass = song.current ? 0 : harmony.cycleBeats();
  return turned(turn, b, pass ? pass / Math.max(1, Math.round(pass / phrase)) : phrase);
}

// The bed of air under a genre's chords, a bar at a time, each fading into the next.
const WASH_FADE = 0.25;
function wash(t, level) {
  const bar = barBeats() * beat(), n = noise(t, bar + WASH_FADE, 0.37), hp = filter('highpass', 700, 0), g = gain(0);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + WASH_FADE);
  g.gain.setValueAtTime(level, t + bar);
  g.gain.linearRampToValueAtTime(0, t + bar + WASH_FADE);
  n.connect(hp); hp.connect(g); g.connect(voiceIn(audio.pumped));
}

let active = false;

function play(t, b) {
  const air = production()?.wash;
  if (air && inBar(b, 1e-9) < 1e-6 && (!song.current || song.sectionAt(b)?.drums)) wash(t, air);
  const stages = audio.sweeps;
  const build = buildClosed(b);
  const turn = build === null ? turnAt(b) : null;
  if (state.sweep <= 0 && !build && turn === null) {
    if (active) {
      for (const s of stages) {
        s.direct.gain.setTargetAtTime(1, t, XFADE);
        s.wet.gain.setTargetAtTime(0, t, XFADE);
      }
      active = false;
    }
    return STEP;
  }
  const c  = build ?? turn ?? closedAt(b) * state.sweep;
  const hz = OPEN * (SHUT / OPEN) ** c;
  const q  = -3 + 9 * c; // dB (a lowpass's Q is a resonance in dB): flat open, +6 dB shut
  for (const s of stages) {
    if (!active) {
      s.lp.frequency.setValueAtTime(hz, t);
      s.lp.Q.setValueAtTime(q, t);
      s.direct.gain.setTargetAtTime(0, t, XFADE);
      s.wet.gain.setTargetAtTime(1, t, XFADE);
    } else {
      s.lp.frequency.exponentialRampToValueAtTime(hz, t);
      s.lp.Q.linearRampToValueAtTime(q, t);
    }
  }
  active = true;
  return STEP;
}

// Every session builds fresh stages, routed straight through.
export const sweepVoice = createVoice('sweep', play, { onReset: () => { active = false; } });
