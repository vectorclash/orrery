import { audio } from '../context.js';
import { state, beat } from '../../state.js';
import { createVoice } from '../transport.js';
import { isFour, inBar, toPulse } from '../meter.js';
import { production } from '../production.js';

// ─── Pump ─────────────────────────────────────────────────────────────────────
// The sidechain "breathing" of house and EDM: everything but the drums dips on
// every beat, where the kick lands, and swells back before the next one. Real
// sidechain compression ducks to the kick's own level; this ducks to the beat
// grid, which is the same thing for four-on-the-floor and keeps the pump
// steady when a drum style leaves a beat empty.
//
// It schedules gain on audio.pumped (every voice bus and the bass, see
// context.js), and the same on audio.low, the bass's way round the slow filter. A genre
// can shape the swell and have the echoes pump with the rest (see production.js). At pump
// 0 it leaves the bus at exactly unity and draws no random numbers, so nothing else moves.
const MAX_DUCK = 0.8;   // the deepest dip, as a fraction of the level (about −14 dB)
const ATTACK   = 0.004; // seconds: fast, so the dip lands with the kick
const RELEASE  = 0.17;  // of a beat: the swell back

let ducking = false, echoing = false;

// To the next beat; in another meter, its next pulse, where its kick lands (meter.js).
// The deep bass ducks on the same beats (see bass.js).
export function nextKick(b) {
  if (isFour()) return 1;
  return toPulse(inBar(b, 1e-9));
}

function play(t, b) {
  const p = production()?.breathe, ducked = [audio.pumped.gain, audio.low.gain, ...(p ? [audio.echoes.gain] : [])];
  if (echoing && !p) audio.echoes.gain.setTargetAtTime(1, t, 0.03);
  echoing = !!p && state.pump > 0;
  if (state.pump <= 0) {
    if (ducking) {
      for (const g of [audio.pumped.gain, audio.low.gain, audio.echoes.gain]) g.setTargetAtTime(1, t, 0.03);
      ducking = false;
    }
    return nextKick(b);
  }
  ducking = true;
  for (const g of ducked) {
    g.setTargetAtTime(1 - MAX_DUCK * state.pump, t, ATTACK);
    g.setTargetAtTime(1, t + ATTACK * 4 + (p?.hold ?? 0), beat() * (p?.back ?? RELEASE));
  }
  return nextKick(b);
}

export const pumpVoice = createVoice('pump', play, { onReset: () => { ducking = false; echoing = false; } });
