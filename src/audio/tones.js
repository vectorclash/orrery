// ─── Solfeggio tones ──────────────────────────────────────────────────────────
// AURA's home notes. Each of its songs picks one of the nine solfeggio tones: the key is
// the note nearest it, and the whole band is tuned up or down by the few cents between
// them (half a semitone at most), so the home note, in one octave or another, is exactly
// that many hertz and everything is in tune with everything else.
//
// The tone isn't kept anywhere: it follows from the key, so a link carries it and Edit's
// KEY moves it. 417 and 852 are both nearest G♯; a mode with a major third gets 852, the
// others 417. D, E, A and A♯ have no tone near them, and play at ordinary pitch.
const TONES = [[174, 5], [285, 1], [396, 7], [417, 8], [528, 0], [639, 3], [741, 6], [852, 8], [963, 11]]
  .map(([hz, root]) => ({ hz, root }));
const MAJOR_THIRD = new Set([4, 5, 6, 7]); // places in SCALES: major pentatonic, lydian, mixolydian, major

export const SOLFEGGIO = 'AURA'; // the language that's tuned to them
export const TONE_ROOTS = [...new Set(TONES.map(t => t.root))]; // semitones above C

const mod12 = n => ((n % 12) + 12) % 12;

// A rising song can climb to the next tone for its last drop, as others lift their key.
// Only where the next one is a key change a song would make: up one to three semitones.
const CLIMBS = new Set([396, 528, 639, 741]);
const after = tone => TONES[TONES.indexOf(tone) + 1];

// The tone of the key on `rootMidi` in mode `scaleIdx`, or null; `shift` semitones into
// a song that has climbed, the tone it climbed to.
export function toneOf(rootMidi, scaleIdx, shift = 0) {
  const at = root => {
    const here = TONES.filter(t => t.root === root);
    return here[MAJOR_THIRD.has(scaleIdx) ? here.length - 1 : 0] ?? null;
  };
  const home = at(mod12(rootMidi));
  if (!shift) return home;
  const next = home && CLIMBS.has(home.hz) ? after(home) : null;
  const root = mod12(rootMidi + shift);
  return next?.root === root ? next : at(root);
}

// How far up, in semitones, the next tone is from this key's, or 0 if it isn't a climb.
export function climbFrom(rootMidi, scaleIdx) {
  const home = toneOf(rootMidi, scaleIdx);
  return home && CLIMBS.has(home.hz) ? mod12(after(home).root - home.root) : 0;
}

// What the band's pitch is multiplied by for that tone: the ratio from the nearest note
// to it, whatever the octave.
export function pitchOf(tone) {
  if (!tone) return 1;
  const x = Math.log2(tone.hz / 440) - (tone.root - 9) / 12;
  return 2 ** (x - Math.round(x));
}
