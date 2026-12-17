import { audio, noise, voiceIn, cycleTime } from '../context.js';
import { state, beat, rand, pick, lerp, currentScale, midiToHz, random, fold } from '../../state.js';
import { createVoice } from '../transport.js';
import { logNote } from '../notes.js';
import { harmony, bassRoot } from '../harmony.js';
import { song } from '../song.js';
import { seeded, hashSeed, baseSeed } from '../../random.js';
import { osc, gain, filter, perc, ahr, lfo, pluckBuffer, playBuffer, shaper, settle } from '../synth.js';
import { triangleWave, chipOsc, FPS } from '../chiptune.js';
import { meter, isFour, barBeats, barIndex, barStart, inBar, step16, heldFor, toPulse } from '../meter.js';
import { nextKick } from './pump.js';
import { production } from '../production.js';

// ─── Bass ─────────────────────────────────────────────────────────────────────
// Every style is tied to the harmonic rhythm: the chord root lands on the
// arrival of each chord, no note is held across a chord change, and the last
// note before a change often *leads into* the next root (an approach tone) —
// that anticipation is most of what makes a bass line sound like a line.

const STYLES = ['sub', 'plucked', 'walking', 'synth', 'rumble'];
// The dance styles are chosen in Manual mode (or by a genre); Infinite mode's
// reroll keeps to STYLES above, so it sounds as it always has. The later ones
// (GROOVE_STYLES) draw from their own block, so the first three's sequence of
// draws is untouched by them.
const FIRST_DANCE_STYLES = ['deep', 'acid', 'rolling'];
const GROOVE_STYLES = ['disco', '808', 'reese', 'log', 'wobble', 'slap', 'chip', 'fm'];
export const DANCE_STYLES = [...FIRST_DANCE_STYLES, ...GROOVE_STYLES];
const LO = 26, HI = 59; // D1 … B3
// Where the bass goes: through the pump, and round the slow filter in a genre that has one
// (see production.js): the music goes dark and the ground stays.
const bassOut = () => (production()?.turn ? audio.low : audio.pumped);
// The deep bass lives an octave under the others, where house puts it: roots from E1
// to about D♯2, 41 to 78 Hz, felt as much as heard. In the others' register its typical
// note was an A2, 110 Hz, and the bottom octave of the mix was all kick. The Octave
// control could bring it down, but took the chords down with it.
const DEEP_LO = 28, DEEP_HI = 52, DEEP_HOME = 33;

// Plucked (finger bass): one-bar rhythms of [beats, note]. R root, F fifth,
// O octave, A approach into the next chord (a chord tone if none is coming).
const PLUCK_RHYTHMS = [
  [[1.5, 'R'], [0.5, 'R'], [1, 'F'], [1, 'A']],
  [[1, 'R'], [1, 'R'], [1, 'F'], [1, 'A']],
  [[0.75, 'R'], [0.75, 'R'], [0.5, 'O'], [1, 'F'], [1, 'A']],
  [[2, 'R'], [1.5, 'F'], [0.5, 'A']],
  [[1.5, 'R'], [1.5, 'F'], [1, 'A']],
];
// Plucked, for the newer composers: two-bar figures in each genre's bass language,
// the second bar turning toward the next. The five cells above all said the same
// thing -- root on one, fifth on three, an approach on four -- in every genre, and
// with one held for a section, a funk bass and a folk bass played the same line.
// Sixteenths, as the synth patterns below: a letter starts a note, '-' holds it, '.'
// rests. R root, O octave, F fifth, 3 and 7 the chord's third and seventh, 6 the
// sixth above the root (in the scale, or the fifth), A an approach into the next
// chord (a chord tone if none is coming), x a dead note: the string muted under the
// finger, a thump at the pitch before.
const FIGURES = {
  // Syncopated sixteenths, the one hit hard, octave pops and ghost notes.
  funk: [
    'R-.xR.O.x.R.7.O.' + 'R-.xR.O.x.F.3.A.',
    'R..R..x.O..R.7x.' + 'R..R..x.O..F.A-.',
    'R-xR.xO.R-xR.7O.' + 'R-xR.xO.F-x3.7A.',
    'R-..R-.xO-..R-7.' + 'R-..R-.xO-..F-A.',
  ],
  // The tresillo (3+3+2) and lines that leave the downbeat to the kick.
  afro: [
    'R--R--F-R--O--F-' + 'R--R--F-3--A----',
    '..R-..R-F-..R-..' + '..R-..R-3-..A-..',
    'R-..O-.R..F-R-..' + 'R-..O-.R..3-A-..',
    'R-.F..R-O-.R..7.' + 'R-.F..R-O-.3..A.',
  ],
  // Root and fifth on the beats, walking up into the changes.
  folk: [
    'R---F---R---F---' + 'R---F---R---3-A-',
    'R---R-F-R---F---' + 'R---R-F-R-3-A---',
    'R-------F-------' + 'R-------F---A---',
    'R---F-R-R---F-O-' + 'R---F-R-3---A---',
  ],
  // Boom bap: sparse and behind the beat, long notes and a pickup or two.
  lofi: [
    'R-------..R.F---' + 'R-------..R.7-A-',
    'R-----.R..F-----' + 'R-----.R..3---A-',
    'R--.....R-.F-...' + 'R--.....3-.A-...',
    'R-----R.....O-..' + 'R-----R...7-A-..',
  ],
  // Held roots and plain quarters: the orchestra's basses, and the slow genres.
  held: [
    'R---------------' + 'R-------F-------',
    'R---R---F---R---' + 'R---R---3---A---',
    'R-------R---F---' + 'R-------R---A---',
    'R-----------F-A-' + 'R-------F-------',
  ],
  // The boogie: root, third, fifth, sixth, seventh and back, in shuffled eighths.
  blues: [
    'R-3-F-6-7-6-F-3-' + 'R-3-F-6-7-6-F-A-',
    'R---F-6-R---F-6-' + 'R---F-6-7-6-F-A-',
    'R-.R3-.3F-.F6-.6' + 'R-.R3-.3F-.F7-.A',
    'R-------F---6---' + 'R---3---F---A---',
  ],
  // Reggae: heavy and melodic, with holes in it. The bass is the tune; it often leaves
  // the one to the drums' silence and answers in the gaps.
  reggae: [
    'R-.RF-..R-..3-F-' + 'R-.RF-..R-....A-',
    'R---..R-F-..3---' + 'R---..R-F-..A---',
    '..R-R-..3-F-..R-' + '..R-R-..3-F-A---',
    'R-R-..F-..3-R---' + 'R-R-..F-..3-A---',
  ],
  // New wave: picked eighths that never let up, root and octave, the turn on the fifth.
  newwave: [
    'R-R-R-R-R-R-R-R-' + 'R-R-R-R-F-F-A-A-',
    'R-R-O-R-R-R-O-R-' + 'R-R-O-R-F-F-A-O-',
    'R-R-R-R-O-O-R-R-' + 'R-R-R-R-F-F-3-A-',
    'R-RRR-R-R-RRR-R-' + 'R-RRR-R-F-FFA-A-',
  ],
  // Bossa nova: root and fifth, each pushed an eighth ahead of the beat it belongs to.
  bossa: [
    'R-----R-F-----F-' + 'R-----R-F---A---',
    'R-----F-R-----F-' + 'R-----F-R---3-A-',
    'R-----R-F-----R-' + 'R-----R-F-----A-',
  ],
  // Soul: the Motown bass, never still: syncopated, through the sixth, into the changes.
  soul: [
    'R-.RF-.F6-.FR-3-' + 'R-.RF-.F6-.7A-..',
    'R---.RF-6-F-3-R-' + 'R---.RF-6-F-A---',
    'R-R-..F-6---F-3-' + 'R-R-..F-7---A---',
    'R--R--F-R--R--3-' + 'R--R--F-6--F--A-',
  ],
  // Anything else: the old cells' shapes and a few that move more.
  any: [
    'R-----R-F---A---' + 'R-----R-F---3-A-',
    'R---R---F---A---' + 'R---R---O---F-A-',
    'R--R--O-F---A---' + 'R--R--O-3---A---',
    'R-------F-----A-' + 'R-------O---F-A-',
    'R-----F-----A---' + 'R-----F---7-A---',
    'R-.RO-.RF-.R3-.A' + 'R-.RO-.RF-.R7-.A',
  ],
};
const FIGURES_FOR = {
  FUNK: 'funk', 'NU-DISCO': 'funk',
  AFROBEATS: 'afro', 'AFRO HOUSE': 'afro', AMAPIANO: 'afro', REGGAETON: 'afro',
  FOLK: 'folk',
  'LO-FI': 'lofi', TRAP: 'lofi',
  ORCH: 'held', EPIC: 'held', AMBIENT: 'held', ZEN: 'held', AURA: 'held', DREAM: 'held', DARK: 'held',
  BLUES: 'blues',
  REGGAE: 'reggae', 'BOSSA NOVA': 'bossa', SOUL: 'soul', GOSPEL: 'soul', 'CITY POP': 'funk',
  'TRIP-HOP': 'lofi', PHONK: 'lofi', DUBSTEP: 'lofi', RAGA: 'held', 'NEW WAVE': 'newwave', CHIPTUNE: 'newwave',
  ROCK: 'newwave', 'POP-PUNK': 'newwave', VAPORWAVE: 'soul', HYPERPOP: 'newwave',
};
const figuresFor = language => FIGURES[FIGURES_FOR[language] ?? 'any'];
// The same, written for the songs in 3/4 and 6/8 (see meter.js): two bars of twelve
// sixteenths. The waltz's root on one and the chord on two and three, its turn on
// three; six-eight's two big beats, the root on the first and the fifth or a walk on
// the second. A figure plays the one in the same place in its family here, so a
// section keeps one line; a family without its own reads its 4/4 figure folded.
const METER_FIGURES = {
  '3/4': {
    folk: ['R---F---F---' + 'R---F---3-A-', 'R-------F-O-' + 'R-------3-A-', 'R---F-R-F---' + 'R---3---A---', 'R---F---O---' + 'R---3---A---'],
    held: ['R-----------' + 'R-------F---', 'R---R---F---' + 'R---R---A---', 'R-------F---' + 'R-------A---', 'R-----------' + 'R---F---A---'],
    any:  ['R---F---F---' + 'R---F---A---', 'R-------F---' + 'R---3---A---', 'R---O---F---' + 'R---F---A---', 'R-------F-A-' + 'R-------O-A-',
      'R-----F-----' + 'R-----F---A-', 'R-.RO-.RF-.R' + 'R-.R3-.RF-.A'],
  },
  '6/8': {
    folk:  ['R-----F-----' + 'R-----3---A-', 'R---F-R---F-' + 'R---F-3---A-', 'R-F-R-F-O-F-' + 'R-F-R-3-F-A-', 'R---R-F---F-' + 'R---R-3---A-'],
    held:  ['R-----------' + 'R-----F-----', 'R-----F-----' + 'R-----A-----', 'R---R-F---F-' + 'R---R-3---A-', 'R-----------' + 'R-----F---A-'],
    blues: ['R-3-F-6-F-3-' + 'R-3-F-6-7-A-', 'R---F-6---F-' + 'R---F-6-7-A-', 'R-.R3-F-.F6-' + 'R-.R3-F-.F7A', 'R-----F---6-' + 'R---3-F---A-'],
    any:   ['R-----F-----' + 'R-----F---A-', 'R---F-R---F-' + 'R---F-R---A-', 'R-F-R-F-R-F-' + 'R-F-R-F-3-A-', 'R-----O---F-' + 'R-----3---A-',
      'R---F-O---F-' + 'R---F-3---A-', 'R-.R-.F-.F-.' + 'R-.R-.3-.A-.'],
  },
  // Three and two: the root starting each group, the turn at the end of the two.
  '5/4': {
    held: ['R-----------F-------' + 'R-----------A-------', 'R-------R---F-------' + 'R-------F---A-------',
      'R-----------R---F---' + 'R-----------F---A---', 'R-------------------' + 'R-----------F-------'],
    any:  ['R-------F---R---F---' + 'R-------F---R---A---', 'R---R---F---R---O---' + 'R---R---F---3---A---',
      'R-----R-F---R-----A-' + 'R-----R-F---F-----A-', 'R--R--O-F---R--R--A-' + 'R--R--O-F---R--3--A-'],
  },
  // Two, two and three: a note on each group, the longest last.
  '7/8': {
    held: ['R-------F-----' + 'R-------A-----', 'R-------------' + 'R-------F-----',
      'R---R---F-----' + 'R---R---A-----', 'R-------R---F-' + 'R-------F---A-'],
    any:  ['R---F---R---F-' + 'R---F---R---A-', 'R-R-F-F-R-R-O-' + 'R-R-F-F-R-3-A-',
      'R--R--O-F---A-' + 'R--R--O-3---A-', 'R-------F---A-' + 'R-------O---A-'],
  },
};
// Figure `fig` of family `family`, as written for this meter, or null to fold it.
function meterFigure(fig, family) {
  const own = METER_FIGURES[meter().name]?.[family];
  if (!own) return null;
  const at = FIGURES[family].indexOf(fig);
  return own[(at < 0 ? 0 : at) % own.length];
}
let figure = FIGURES.any[0];
let figureFor = null; // the language `figure` was drawn for

// Synth bass, for the newer composers: the same, in the synth bass's languages. It
// had four one-bar patterns for every genre that uses it, synthwave and techno,
// nu-disco and garage alike.
const SYNTH_FIGURES = {
  // Driving eighths and sixteenths on the root, the gallop, octaves: outrun.
  synthwave: [
    'R-R-R-R-R-R-R-R-' + 'R-R-R-R-F-F-A-A-',
    'RRRRRRRRRRRRRRRR' + 'RRRRRRRRFFFFRRRA',
    'R-RRR-RRR-RRR-RR' + 'R-RRR-RRF-FFA-AA',
    'R-O-R-O-R-O-R-O-' + 'R-O-R-O-F-O-A-O-',
  ],
  // One note, hypnotic, off the kick.
  techno: [
    '..R-..R-..R-..R-' + '..R-..R-..O-..A-',
    '..RR..RR..RR..RR' + '..RR..RR..RR..RA',
    '...R..R....R..R.' + '...R..R....O..A.',
    'R..R..R...R..R..' + 'R..R..R...O..A..',
  ],
  // Rolling sixteenths that move between the chord's tones.
  melodic: [
    '.ROR.ROR.ROR.ROR' + '.ROR.ROR.F3F.RAR',
    '..RO..RO..RO..RO' + '..RO..RO..F3..RA',
    '.R.R.R.R.R.R.R.O' + '.R.R.R.R.F.F.A.O',
  ],
  // House and EDM: the off-beat bass between the kicks.
  house: [
    '..R-..R-..R-..R-' + '..R-..R-..F-..A-',
    '..R...R...R...R.' + '..R...R...O...A.',
    '..R.R.R...R.R.R.' + '..R.R.R...F.F.A.',
  ],
  // UK garage: long, swung notes with gaps, 2-step.
  garage: [
    'R-----.R..R-----' + 'R-----.R..F---A-',
    'R--.R.....R-F-..' + 'R--.R.....3-A-..',
    '..R---R...R-....' + '..R---R...F-A...',
  ],
  // Nu-disco: octaves and sixteenth pushes.
  disco: [
    'R..RO.R.R..RO.R.' + 'R..RO.R.F..FO.A.',
    'R.O.R.O.R.O.R.O.' + 'R.O.R.O.F.O.A.O.',
    'R-.R.OR-.R.OR-.O' + 'R-.R.OR-.F.3A-.O',
  ],
  // A Moog funk line.
  funk: [
    'R-.RR.O..RR.7.O.' + 'R-.RR.O..FF.3.A.',
    'R..R..R.O..R.7R.' + 'R..R..R.O..F.A-.',
  ],
  afro: FIGURES.afro,
  lofi: FIGURES.lofi,
  // Electro and anything else: the four old patterns, each with a turn.
  any: [
    'R.O.R.O.R.O.R.O.' + 'R.O.R.O.F.O.A.O.',
    '..R-..R-..R-..R-' + '..R-..R-..F-..A-',
    'R-.R-.R-R-.R-.O-' + 'R-.R-.R-F-.3-.A-',
    'R-R-R-R-R-R-F-A-' + 'R-R-R-R-O-O-F-A-',
  ],
};
const SYNTH_FOR = {
  SYNTHWAVE: 'synthwave', TECHNO: 'techno', 'MELODIC TECHNO': 'melodic',
  EDM: 'house', TRANCE: 'house', 'FUTURE BASS': 'house', 'DEEP HOUSE': 'house',
  'UK GARAGE': 'garage', 'NU-DISCO': 'disco', FUNK: 'funk',
  AFROBEATS: 'afro', 'AFRO HOUSE': 'afro', AMAPIANO: 'afro', REGGAETON: 'afro',
  'LO-FI': 'lofi', TRAP: 'lofi',
  HOUSE: 'house', HARDSTYLE: 'house', 'CITY POP': 'disco', 'TRIP-HOP': 'lofi', PHONK: 'lofi', 'NEW WAVE': 'synthwave',
  CHIPTUNE: 'synthwave', ROCK: 'synthwave', 'POP-PUNK': 'synthwave', VAPORWAVE: 'disco', HYPERPOP: 'house',
};
const synthFiguresFor = language => SYNTH_FIGURES[SYNTH_FOR[language] ?? 'any'];
let synthFigure = SYNTH_FIGURES.any[0];
let synthFor = null;

// One sixteenth of a two-bar figure: `sound(t, midi, seconds)` plays a note; a dead
// note (x) goes to `dead(t, midi)`. Bars are counted from the section's first, so a
// figure's turn falls on its second.
// A figure written for the song's meter (`own`) is read as it is; a 4/4 one, in another
// meter, a bar at a time through its 4/4 bar (see meter.js).
function figureStep(fig, t, b, pos, sound, dead = null, own = false) {
  const from = song.current ? song.sectionAt(b).start : 0;
  const half = Math.floor((b - from) / barBeats() + 1e-9) % 2;
  const steps = meter().steps;
  const i = own ? Math.round(pos * 4) % steps : step16(pos), k = half * (own ? steps : 16) + i, ch = fig[k];
  if (ch === '.' || ch === '-') return 0.25;
  let n = 1;
  if (own) while (i + n < steps && fig[k + n] === '-') n++;
  else n = heldFor(fig, pos, half * 16);
  if (ch === 'x') { dead?.(t, prev ?? root(harmony.at(b))); return 0.25; }
  const midi = resolve(ch, b, n / 4);
  prev = midi;
  sound(t, midi, room(b, n / 4) * beat());
  return 0.25;
}

// Synth: sixteenth-note patterns. Letters start a note, '-' holds it, '.' rests.
const SYNTH_PATTERNS = [
  'R.O.R.O.R.O.R.O.', // octave bounce (disco / electro)
  '..R-..R-..R-..R-', // off-beat eighths (house / trance)
  'R-.R-.R-R-.R-.O-', // 3-3-2 syncopation with an octave pickup
  'R-R-R-R-R-R-F-A-', // driving eighths into the change
];

// Deep house: a round bass in syncopated sixteenths, each note held most of the way to
// the next: a low note needs the time, a sixteenth of one being five cycles. They ring
// through the kicks, which duck them (see deepBass).
const DEEP_PATTERNS = [
  '...R--R---.R--R-',
  'R-.R--R---R-R--.',
  '..R-..R-..R-.RA-',
  'R--R--R-R--R--O-',
];
// Rolling (trance / EDM): sixteenths that skip the beat, where the kick is.
const ROLLING_PATTERNS = [
  '.RRR.RRR.RRR.RRR',
  '.R.R.R.R.R.R.RRA',
  '..RR..RR..RR..RO',
];
let deepPattern = DEEP_PATTERNS[0];
// The same for the newer composers, as two-bar lines: the first bar states it, the
// second answers and turns towards the next chord. One of the four above, over and over,
// was a loop of a loop. Mostly root, as house bass is, with one or two other notes to
// make it a line; and each genre that uses the deep bass its own, since trip-hop and
// reggae were playing deep house's.
const DEEP_FIGURES = {
  // Syncopated round the kick, with room in it.
  deep: [
    '...R--R---.R--R-' + '...R--R---.F--A-',
    'R-.R--R---R-R--.' + 'R-.R--R---7-A--.',
    '..R-..R-..R-.RO-' + '..R-..R-..7-.FA-',
    'R--R--R-R--R--O-' + 'R--R--R-7--F--A-',
    'R-----.R--O-..7-' + 'R-----.R--F-..A-',
    '..R---.R--.R-...' + '..R---.3--.F-A--',
  ],
  // Deep house: one long note under each chord, the kick pulsing it, and a turn.
  held: [
    'R---------------' + 'R-----------F---',
    'R---------------' + 'R-------R---A---',
    'R-----------7---' + 'R-----------A---',
    '..R-------------' + '..R-------F-A---',
    'R-------------R-' + 'R-------F-------',
    'R-----R---------' + 'R-----R-----A---',
    'R---------O-----' + 'R-----------7-A-',
  ],
  // Chicago: off the beat and bouncing, octaves in it.
  house: [
    '..R-..R-..R-..O-' + '..R-..R-..F-..A-',
    'R--R--O---R-R---' + 'R--R--O---F-A---',
    '..RR..O-..RR..O-' + '..RR..O-..FF..A-',
    '...R--R---.R--R-' + '...R--O---.F--A-',
  ],
  // The tresillo and its answers, long notes under busy drums.
  afro: [
    'R-----R---..R---' + 'R-----R---..F-A-',
    'R--R--R---..O-..' + 'R--R--3---F-A-..',
    '..R---..R--R--..' + '..R---..F--F--A-',
  ],
  garage: SYNTH_FIGURES.garage,
  lofi: FIGURES.lofi,
  reggae: FIGURES.reggae,
};
const DEEP_FOR = { 'DEEP HOUSE': 'held', AURA: 'held', 'AFRO HOUSE': 'afro', AMAPIANO: 'afro', AFROBEATS: 'afro', REGGAETON: 'afro',
  'UK GARAGE': 'garage', 'TRIP-HOP': 'lofi', 'LO-FI': 'lofi', PHONK: 'lofi', TRAP: 'lofi', REGGAE: 'reggae',
  HOUSE: 'house', EDM: 'house', 'NU-DISCO': 'house', TRANCE: 'house', TECHNO: 'held', 'MELODIC TECHNO': 'held', 'FUTURE BASS': 'held', 'LIQUID DNB': 'held', JUNGLE: 'held' };
const deepFiguresFor = language => DEEP_FIGURES[DEEP_FOR[language] ?? 'deep'];
let deepFigure = DEEP_FIGURES.deep[0];
let deepFor = null;
let rollPattern = ROLLING_PATTERNS[0];

// Disco: octaves -- the root and the root an octave up, back and forth in
// eighths, the sound of every disco record and most of nu-disco.
const DISCO_PATTERNS = [
  'R.O.R.O.R.O.R.O.', // the octave bounce
  'R-O-R-O-R-O-R-OA', // legato octaves, an approach into the change
  'R..OR.O.R..OR.O.', // syncopated octaves
  'R.O.F.O.R.O.F.OA', // octaves and the fifth
];
// 808 (trap): long, sliding notes under a sparse kick. '-' holds a note.
const PATTERNS_808 = [
  'R---------R-----',
  'R-------R-R---O-',
  'R------R--R-----',
  'R---------O--R--',
  'R-----R-------R-',
  'R--R------R---F-',
  'R---------------',
  'R-----R---7---R-',
  'R.....R-..R-....',
];
// Reese (drum & bass): long notes, two bars of movement at most.
const REESE_PATTERNS = [
  'R-----------R-A-',
  'R-------R-------',
  'R-----R-------A-',
  'R-----------F-A-',
];
// Log drum (amapiano): a syncopated, melodic riff of pitched hits.
const LOG_PATTERNS = [
  '..R..R..R.O...R.',
  'R..R..O...R..F..',
  '...R..R.O..R..A.',
  'R.....R..R..O.R.',
  'R-----..R..O..R.',
  '..R-..O..R-.....',
  'R--R--O-....F-R-',
  '....R-..R.O.R---',
  'R-....7-..R-..O-',
];
// Composer 5 writes the log drum instead of choosing it. It's as much an amapiano song's
// tune as its hook is, and with nine patterns for every song there was, any two songs
// with one most likely shared a riff somewhere. So a song has a riff of its own, two
// bars long, from its seed: hits two to four sixteenths apart, mostly off the beat, on
// the root, its octave, the fifth and now and then the seventh, about as many as the
// patterns above have, with the second bar answering the first and leading into the next
// chord. The letters are the patterns'.
const LOG_STARTS = [0, 0, 0, 0, 2, 2, 3, 3, 4];
const LOG_GAPS   = [2, 2, 3, 3, 3, 4, 4, 5, 6];
const LOG_NOTES  = ['R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'O', 'O', 'O', 'F', 'F', '7'];
function writeLog(r) {
  const of = a => a[Math.floor(r() * a.length)];
  // Hits from step `at` to the end of the bar: [step, letter].
  const hits = at => {
    const out = [];
    for (; at < 16; at += of(LOG_GAPS)) out.push([at, of(LOG_NOTES)]);
    return out;
  };
  const sound = bar => bar.length >= 4 && bar.length <= 6 && bar.filter(([, c]) => c === 'R').length >= 2
    && bar.some(([at]) => at % 4) && bar.some(([, c]) => c !== 'R')
    && bar.every(([, c], i) => c === 'R' || c !== bar[i - 1]?.[1]); // it leaves the root and comes back
  const draw = make => { let bar; for (let i = 0; i < 40; i++) if (sound(bar = make())) break; return bar; };
  const one = draw(() => { const bar = hits(of(LOG_STARTS)); bar[0][1] = 'R'; return bar; });
  // The answer: the first bar up to somewhere past its middle, then its own way out.
  const turn = of([6, 8, 8, 10]);
  const two = r() < 0.75
    ? draw(() => { const kept = one.filter(([at]) => at < turn); return [...kept, ...hits((kept.at(-1)?.[0] ?? -2) + of(LOG_GAPS))]; })
    : draw(() => hits(of(LOG_STARTS)));
  if (two.at(-1)[0] >= 12 && r() < 0.6) two.at(-1)[1] = 'A';
  const held = new Map(), all = [...one, ...two.map(([at, c]) => [at + 16, c])];
  all.forEach(([at], i) => {
    const gap = (all[i + 1]?.[0] ?? 32) - at;
    if (gap >= 3 && r() < 0.5) held.set(at, gap - (r() < 0.5 ? 1 : 0));
  });
  const out = new Array(32).fill('.');
  for (const [at, c] of all) {
    out[at] = c;
    for (let k = 1; k < (held.get(at) ?? 1) && (at + k) % 16; k++) out[at + k] = '-';
  }
  return out.join('');
}
// Two hits in the first bar and one in the second left out, never the one it starts on.
function thinLog(r, riff) {
  const out = [...riff];
  for (const [bar, n] of [[0, 2], [1, 1]]) {
    for (let k = 0; k < n; k++) {
      const at = out.map((c, i) => i).filter(i => i >> 4 === bar && i % 16 && !'.-'.includes(out[i]));
      if (at.length < 3) break;
      let i = at[Math.floor(r() * at.length)];
      out[i++] = '.';
      while (out[i] === '-') out[i++] = '.';
    }
  }
  return out.join('');
}
// What this section plays: the riff where the hook is, the riff or a thinner one
// elsewhere, as the hook itself goes. The same every time that kind of section comes.
function logFor(sec) {
  const riff = writeLog(seeded(hashSeed(baseSeed(), 'log')));
  if (!sec || sec.hook || sec.build?.tease) return riff;
  const r = seeded(hashSeed(baseSeed(), 'log', sec.kind));
  return r() < 0.4 ? riff : thinLog(r, riff);
}
let logRiff = null; // this section's, worked out when it first plays

// Wobble (dubstep): the bass is the lead, and it talks. Not a pattern of notes but a
// four-bar phrase of sounds (see dubBass): each event is { len (sixteenths), code (the
// note, as the patterns' letters), sound, rate (the wobble, in cycles a beat: 1 a slow
// "wub" a beat long, 2 eighths, 3 triplets, 4 sixteenths, 6 and 8 a growl; 0 a plain
// hit), ratio (a growl's FM ratio) }. Drawn for a section, one of two ways:
//   orderly -- one sound, long notes, the wobble changing speed from note to note:
//              the half-step of early dubstep
//   chaotic -- call and response: a long growl, then a scramble of short stabs in
//              other sounds, screeches an octave up, triplets, gaps; no two beats alike
// Either way bars one and three are the same and bar four turns, so it's a phrase,
// not noise. WOBBLE_PATTERNS only gives the style a pattern to hold, as the others do.
const WOBBLE_PATTERNS = ['phrase'];
const DUB_ORDERLY = [[8, 8], [8, 4, 4], [12, 4], [16], [6, 6, 4], [4, 4, 8]];
function makeDub() {
  const orderly = random() < 0.35;
  const main = orderly ? pick(['wub', 'wub', 'growl', 'grind']) : pick(['growl', 'growl', 'grind', 'wub']);
  const ratio = pick([1, 1, 2, 3, 0.5]);
  const others = ['growl', 'grind', 'screech', 'wub', 'screech'].filter(x => x !== main);
  const calm = () => {
    const out = [];
    for (const len of pick(DUB_ORDERLY)) out.push({ len, code: 'R', sound: main, rate: pick([1, 2, 2, 3, 4, 4, 6]), ratio });
    return out;
  };
  // From `at` sixteenths into the bar: short events in any sound, a rest now and then.
  const scramble = at => {
    const out = [];
    while (at < 16) {
      const len = Math.min(16 - at, pick([1, 1, 2, 2, 2, 3, 4]));
      if (random() < 0.18) out.push({ len, rest: true });
      else {
        const sound = random() < 0.4 ? main : pick(others);
        out.push({
          len, sound, code: sound === 'screech' ? 'R' : pick(['R', 'R', 'R', 'R', 'O', 'F']),
          rate: len >= 3 ? pick([3, 4, 6, 8, 2]) : pick([0, 0, 8, 6]), ratio: pick([ratio, ratio, 1, 2, 3]),
        });
      }
      at += len;
    }
    return out;
  };
  const wild = () => {
    const call = pick([4, 6, 6, 8]);
    return [{ len: call, code: 'R', sound: main, rate: pick([2, 3, 4, 6]), ratio }, ...scramble(call)];
  };
  const barA = orderly ? calm() : wild(), barB = orderly ? calm() : wild();
  // Bar four: bar two's first half, then a fill. An orderly phrase turns too, a little.
  const half = [];
  let at = 0;
  for (const e of barB) { if (at + e.len > 8) break; half.push(e); at += e.len; }
  if (at < 8) { half.push({ ...barB[half.length], len: 8 - at }); }
  const turn = orderly && random() < 0.5 ? [{ len: 4, code: 'R', sound: main, rate: 4, ratio }, { len: 4, code: 'A', sound: main, rate: 8, ratio }] : scramble(8);
  const seq = new Array(64).fill(null);
  [barA, barB, barA, [...half, ...turn]].forEach((bar, n) => {
    let k = n * 16;
    for (const e of bar) { if (!e.rest) seq[k] = e; k += e.len; }
  });
  return seq;
}
let dubSeq = null;

// Slap (city pop, funk): the thumb on the root and the finger's pop an octave up, in
// sixteenths with air between.
const SLAP_PATTERNS = [
  'R..RO..R..R.O.A.',
  'R.R.O..R.R..O.R.',
  'R..R.O.R..RO..A.',
  'R-.RO.R-.R.O.RA.',
];
// Chip (chiptune): the sound chip's triangle channel, the bass of game music. Busy and
// melodic, since it had the whole low end to itself: octaves bouncing in eighths, the
// gallop, root-fifth-octave climbs into the change.
const CHIP_PATTERNS = [
  'R.O.R.O.R.O.R.O.', // the octave bounce
  'R-RRO-RRR-RRO-FA', // the gallop, with a turn
  'R-R-F-O-R-R-F-A-', // up the chord
  'R.RRO.R.R.RRF.A.', // pushed sixteenths
  'R-.RO-.RR-.RO-.A', // the 3-3-2 with octaves
];
// FM (the 16-bit consoles, the late-eighties synths): a slap of a bass, busy and
// syncopated, octaves and pushes, the lines of a platform game's second level.
const FM_PATTERNS = [
  'R.ROR.R.R.ROR.FA',
  'R-.R.R.OR-.R.ROA',
  'R..R..R.O..R.FR.',
  'RRO.RRO.RRO.RFOA',
];
const GROOVE_PATTERNS = { fm: FM_PATTERNS, chip: CHIP_PATTERNS, disco: DISCO_PATTERNS, '808': PATTERNS_808, reese: REESE_PATTERNS, log: LOG_PATTERNS, wobble: WOBBLE_PATTERNS, slap: SLAP_PATTERNS };
let groovePattern = null; // chosen at the first bar of a groove style
let held808 = null;       // { midi, until } -- the 808 still sounding, for slides

// Acid (TB-303): a two-bar sixteenth sequence of notes, accents and slides
// that repeats like a sequencer and mutates a little each phrase. Notes are
// chord tones and their octaves, as a 303 line mostly is.
let acidSeq = [];
function makeAcid() {
  const seq = [];
  for (let i = 0; i < 32; i++) {
    if (random() < (i % 4 === 0 ? 0.2 : 0.38)) { seq.push(null); continue; }
    seq.push({
      code: pick(['R', 'R', 'R', 'O', 'O', 'F', '3', '7']),
      accent: random() < 0.28,
      slide: random() < 0.22,
    });
  }
  return seq;
}
function mutateAcid(seq) {
  return seq.map(s => (random() < 0.15 ? makeAcid()[0] : s));
}

let style  = 'sub';
let prev   = null; // last bass note (MIDI) — keeps root motion smooth
let curBar = -1;
let cell   = PLUCK_RHYTHMS[0];
let pattern = SYNTH_PATTERNS[0];

const inRange = m => (isLow() ? fold(m, DEEP_LO, DEEP_HI) : Math.max(LO, Math.min(HI, m)));
const inScale = m => currentScale().includes((((m - state.rootMidi) % 12) + 12) % 12);

// The deep bass's roots are always in the one octave, E1 to D♯2, whatever the key and
// wherever its line has been, where the others settle round the tonic and follow the note
// before (see bassRoot): in D or E♭ that was an octave's worth higher than in E, and an
// octave jump in the line carried the roots after it up too.
function deepRoot(degree) {
  const up = state.octaveShift > 0 ? 12 : 0; // no room for an octave down
  return fold(harmony.degreeNear(degree, DEEP_HOME + up), DEEP_LO + up, DEEP_LO + 11 + up);
}
// The log drum is amapiano's sub as much as its tune, and lives there too; so do the 808
// and the reese.
const LOW_STYLES = new Set(['deep', 'log', '808', 'reese']);
const isLow  = () => LOW_STYLES.has(style);
const rootOf = degree => (isLow() ? deepRoot(degree) : bassRoot(degree, prev, LO, HI));
function root(seg)     { return rootOf(seg.degree); }
function nextRoot(seg) { return rootOf(seg.next); }
function fifth(r)      { return r + 7 <= HI ? r + 7 : r - 5; }

// Lead into `target` from `from`: a chromatic half step (most common), a
// diatonic neighbour, or the target's own fifth (a dominant approach).
function approach(target, from) {
  const dir = from > target ? 1 : -1; // come in from the side we're already on
  // The deep bass leads in by a note of the key, always: held that long, with that much
  // weight, one from outside it sounds like a mistake.
  const inKey = isLow() && state.composer >= 2;
  const r = inKey ? 0.45 + 0.55 * random() : random();
  if (r < 0.45) return inRange(target + dir);
  const dominant = target + (dir > 0 ? 7 : -5);
  if (r < 0.8 || (inKey && !inScale(dominant))) {
    for (let d = 1; d <= 2; d++) if (inScale(target + dir * d)) return inRange(target + dir * d);
  }
  return inRange(dominant);
}

// Composer 2's chord knows its own fifth (a diminished chord's isn't a perfect one),
// and a chord with another note in the bass stays on that note: the fifth above it
// would be a different chord.
function fifthOf(seg, r) {
  const c = seg.degree;
  if (typeof c !== 'object') return fifth(r);
  if (c.bass !== c.root) return r;
  const up = c.tones[2] % 12;
  if (up !== 6 && up !== 7 && up !== 8) return fifth(r);
  return r + up <= HI ? r + up : r + up - 12;
}

// How long a note of `beats` can last at `b`: composer 2's chords can change inside
// a bar, and a held note mustn't ring over the change. Composer 1's only change on
// bar lines, where a pattern's notes already stop.
const room = (b, beats) => (state.composer >= 2 ? Math.min(beats, harmony.at(b).end - b) : beats);

// The deep bass takes its fifths, sixths and sevenths from under the root where there's
// room, so a line turns without leaving the low octave: the seventh a step below.
function resolve(code, b, len) {
  const m = resolveNote(code, b, len);
  if (!isLow() || state.composer < 2) return m;
  const seg = harmony.at(b);
  const under = 'F67'.includes(code) || (code === 'A' && b + len < seg.end - 1e-6); // an A there is a fifth
  return under && m > root(seg) && m - 12 >= DEEP_LO ? m - 12 : m;
}
function resolveNote(code, b, len) {
  const seg = harmony.at(b);
  const r   = root(seg);
  if (b - seg.start < 1e-6) return r; // chord arrival always gets the root
  if (code === 'A') return b + len >= seg.end - 1e-6 ? approach(nextRoot(seg), prev ?? r) : fifthOf(seg, r);
  if (code === 'F') return fifthOf(seg, r);
  if (code === 'O') return r + 12 <= HI + 5 ? r + 12 : r;
  if (code === '3' || code === '7') return resolveAcid(code, b);
  if (code === '6') {
    for (const up of [9, 8]) if (inScale(r + up) && r + up <= HI + 5) return r + up;
    return fifthOf(seg, r);
  }
  return r;
}

// Acid notes: root, octave, fifth, and the chord's third and seventh.
function resolveAcid(code, b) {
  const seg = harmony.at(b);
  const r = root(seg);
  if (code === 'O') return r + 12 <= HI + 5 ? r + 12 : r;
  if (code === 'F') return fifthOf(seg, r);
  if (code === '3' || code === '7') {
    const pcs = harmony.pcs(seg.degree, 4);
    const pc = pcs[code === '3' ? 1 : 3];
    let m = r;
    while ((((m - pc) % 12) + 12) % 12 !== 0) m++;
    return inRange(m);
  }
  return r;
}

// Walking bass: steady quarters. Root on the chord's arrival, an approach
// note on the last beat before a change, and in between chord tones (on
// strong beats) or scale steps that head toward the next root without
// reaching it early.
// A walking bass's step, from `b`: a beat, or to the meter's next pulse (see meter.js):
// six-eight's big beats, seven-eight's two, two and three.
const walkStep = b => {
  if (isFour()) return 1;
  return toPulse(inBar(b, 1e-9));
};

function walkNote(b) {
  const seg = harmony.at(b);
  const k = b - seg.start, left = seg.end - b;
  if (k < 1e-6 || prev === null) return root(seg);
  const target = nextRoot(seg);
  if (left <= walkStep(b) + 1e-6) return approach(target, prev);
  const pcs = harmony.voiced(seg);
  const options = [];
  for (let m = prev - 5; m <= prev + 5; m++) {
    if (m === prev || m < LO || m > HI) continue;
    const chordTone = pcs.includes(m % 12);
    if (!chordTone && !inScale(m)) continue;
    let w = chordTone ? (Math.round(k) % 2 === 0 ? 4 : 2) : 1;
    if (Math.abs(target - m) < Math.abs(target - prev)) w += 1.5;
    if (m === target) w = 0.2;
    options.push([m, w]);
  }
  let total = options.reduce((s, [, w]) => s + w, 0), r = random() * total;
  for (const [m, w] of options) if ((r -= w) <= 0) return m;
  return root(seg);
}

// ─── Sounds ───────────────────────────────────────────────────────────────────
function subBass(t, midi, dur) {
  logNote('bass', t, midi, dur, 0.8);
  const hz = midiToHz(midi), end = t + dur + 0.1;
  const lp = filter('lowpass', 320, 0.7);
  osc('sine', hz, t, end).connect(lp);
  const tri = osc('triangle', hz, t, end), triG = gain(0.5);
  tri.connect(triG); triG.connect(lp);
  if (hz / 2 >= 35) { // a sub-octave only where it's still audible
    const s = osc('sine', hz / 2, t, end), sG = gain(0.5);
    s.connect(sG); sG.connect(lp);
  }
  const env = gain(0);
  ahr(env.gain, t, rand(0.09, 0.12), 0.03, dur - 0.06, 0.05);
  lp.connect(env); env.connect(voiceIn(bassOut()));
}

// The two string basses. Each was a bare Karplus–Strong string behind a fixed
// 1.8 kHz lowpass: a low string makes so few passes a second that its overtones
// barely died, so every note stayed as bright as its pluck, and the lowpass that
// tamed it left one flat tone. A real bass string loses its brightness within a
// few hundred milliseconds and blooms into a round note, which `damp` gives
// (see pluckBuffer); then each gets what makes it an instrument.

// Electric bass, played with the fingers: a long roundwound string heard through
// a magnetic pickup a fifth of the way from the bridge (the comb that gives the
// midrange its growl), whose coil and cable resonate around 2.5–4 kHz with the
// TONE control. Two polarisations for the two-stage decay of a real string, and
// the pluck stretches it a few cents sharp for a moment.
const FINGER_POL = { cents: 0.6, t60: 0.6, mix: 0.3 };
const FINGER_TRIM = 0.55; // each level-matched (K-weighted) to the old string bass
const FINGER_PUSH = 2.5;
function fingerBass(t, midi, dur, { level, t60 = 2.4 }) {
  logNote('bass', t, midi, dur, 0.85);
  const ring = dur + 0.2;
  const src = playBuffer(pluckBuffer(midi, {
    t60, bright: 0.45, pick: 0.2, length: ring, damp: { hz: 1100, t60: 0.38 }, pol: FINGER_POL, pickup: 0.2, soft: 7,
  }), t, t + ring);
  settle(src, t, 6, 0.04);
  stringOut(t, src, filter('lowpass', lerp(2400, 3800, state.brightness), 1.3), dur, level, 300, FINGER_PUSH);
}

// Double bass, pizzicato: a gut-toned string plucked over the end of the
// fingerboard, its pluck the body's response (the air mode near 60 Hz, the wood
// around 100–140, see BODIES), losing its highs fast into the woody "thoom" of a
// jazz bass. The pluck pulls it sharper than a bass guitar's, and it settles
// more slowly. Heard through a microphone, so only a gentle lowpass.
const UPRIGHT_POL = { cents: 1, t60: 0.45, mix: 0.35 };
const UPRIGHT_TRIM = 1.22;
const UPRIGHT_PUSH = 2.4;
function uprightBass(t, midi, dur, { level, t60 = 1.6 }) {
  logNote('bass', t, midi, dur, 0.85);
  const ring = dur + 0.2;
  const src = playBuffer(pluckBuffer(midi, {
    t60, bright: 0.3, pick: 0.32, length: ring, damp: { hz: 700, t60: 0.26 }, body: 'upright', pol: UPRIGHT_POL, soft: 9,
  }), t, t + ring);
  settle(src, t, 12, 0.06);
  stringOut(t, src, filter('lowpass', lerp(2600, 4200, state.brightness), 0.7), dur, level, 180, UPRIGHT_PUSH);
}

// A string bass's note: its tone filter, cut when the note ends, and the
// finger's thump under the attack (lowpassed at `thumpHz`). Then into the desk
// the way recorded basses go, through a little tube-style saturation, unity gain
// for quiet signals: a round bass carries its weight in the fundamental, whose
// peaks used the master's headroom up (the old buzz had none to round off), and
// the harmonics the saturation adds are what lets a bass be heard on a phone.
// `push` is how hard a note's peaks drive it.
function stringOut(t, src, tone, dur, level, thumpHz, push) {
  const env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(level, t + 0.004);
  env.gain.setTargetAtTime(0, t + dur, 0.03);
  const pre = gain(push), drive = shaper(1), post = gain(Math.tanh(1) / push);
  src.connect(tone); tone.connect(env); env.connect(pre); pre.connect(drive); drive.connect(post); post.connect(voiceIn(bassOut()));
  const th = noise(t, 0.03), thLp = filter('lowpass', thumpHz), thE = gain(0);
  perc(thE.gain, t, level * 0.5, 0.02, 0.001);
  th.connect(thLp); thLp.connect(thE); thE.connect(voiceIn(bassOut()));
}

function synthBass(t, midi, dur) {
  logNote('bass', t, midi, dur, 0.85);
  const hz = midiToHz(midi), end = t + dur + 0.1;
  const peak = rand(0.085, 0.11);
  for (const detune of [-8, 8]) {
    const o = osc('sawtooth', hz, t, end, detune);
    const lp = filter('lowpass', 80, 6);
    lp.frequency.setValueAtTime(80, t);
    lp.frequency.exponentialRampToValueAtTime(600 + 500 * state.brightness, t + 0.03);
    lp.frequency.exponentialRampToValueAtTime(180, t + Math.max(0.06, dur * 0.8));
    const env = gain(0);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.006);
    env.gain.setTargetAtTime(0, t + dur, 0.02);
    o.connect(lp); lp.connect(env); env.connect(voiceIn(bassOut()));
  }
}

function rumbleBass(t, midi, dur) {
  logNote('bass', t, midi, dur, 0.7);
  const hz = midiToHz(midi), end = t + dur + 0.6;
  const peak = rand(0.07, 0.09);
  const lp = filter('lowpass', 300, 1.5);
  osc('square', hz, t, end).connect(lp);
  if (hz / 2 >= 35) osc('sine', hz / 2, t, end).connect(lp);
  const env = gain(0);
  ahr(env.gain, t, peak, 0.2, dur - 0.1, 0.5);
  const trem = osc('sine', rand(3, 6), t, end), tremG = gain(peak * 0.3);
  trem.connect(tremG); tremG.connect(env.gain);
  lp.connect(env); env.connect(voiceIn(bassOut()));
}

// Deep house bass, in two layers, as the records build theirs. The sub: a plain sine,
// 41 to 78 Hz, felt more than heard, and not there at all on a small speaker. Over it the
// body, an octave up, where a bass is heard: a round organ tone (the M1's, a sine and its
// overtones) and a saw through a 24 dB lowpass that opens on the hit and closes into the
// hold. The sub alone, however loud, only made the mix thinner: what one hears as a deep
// bass is warmth between 90 and 250 Hz with weight under it.
//
// The sub shares its octave with the kick, so it gets out of the way: on top of the pump
// that everything takes, a dip of its own on each beat, scaled with the pump (none in a
// genre that has none). `b` is the beat the note starts on.
const DEEP_SUB   = 0.14;
const DEEP_BODY  = 0.12;
const DEEP_PUSH  = 2.2; // how hard the body's peaks drive its saturation, unity for quiet ones
const KICK_HOLD  = 0.05; // seconds the dip holds, while the kick's body sounds
const KICK_BACK  = 0.15; // of a beat: the time constant it comes back with
function deepBass(t, midi, dur, b) {
  logNote('bass', t, midi, dur, 0.85);
  const hz = midiToHz(midi), end = t + dur + 0.25, touch = rand(0.94, 1.06);

  const sub = osc('sine', hz, t, end), subE = gain(0), duck = gain(1);
  subE.gain.setValueAtTime(0, t);
  subE.gain.linearRampToValueAtTime(DEEP_SUB * touch, t + 0.008);
  subE.gain.setTargetAtTime(0, t + dur, 0.03);
  duckForKick(duck.gain, t, b, end);
  sub.connect(subE); subE.connect(duck); duck.connect(voiceIn(bassOut()));

  const sum = gain(1);
  for (const [k, lvl] of [[2, 1], [4, 0.3], [6, 0.12]]) {
    const o = osc('sine', hz * k, t, end), g = gain(lvl);
    o.connect(g); g.connect(sum);
  }
  const low = 190 + 260 * state.brightness, open = 700 + 1300 * state.brightness;
  const lp1 = filter('lowpass', low, 0), lp2 = filter('lowpass', low, 2);
  for (const lp of [lp1, lp2]) {
    lp.frequency.setValueAtTime(low, t);
    lp.frequency.linearRampToValueAtTime(open, t + 0.012);
    lp.frequency.setTargetAtTime(low, t + 0.012, 0.09);
  }
  const saw = osc('sawtooth', hz * 2, t, end), sawG = gain(0.4);
  saw.connect(sawG); sawG.connect(lp1); lp1.connect(lp2); lp2.connect(sum);
  const peak = DEEP_BODY * touch, env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(peak, t + 0.005);
  const long = Math.min(1, Math.max(0, (dur - 0.5) / 1.5)); // a long note settles slower, and less
  env.gain.setTargetAtTime(peak * (0.6 + 0.1 * long), t + 0.005, 0.14 + 0.16 * long);
  env.gain.setTargetAtTime(0, t + dur, 0.03);
  const pre = gain(DEEP_PUSH), drive = shaper(1), post = gain(Math.tanh(1) / DEEP_PUSH);
  sum.connect(env); env.connect(pre); pre.connect(drive); drive.connect(post); post.connect(voiceIn(bassOut()));
}

// Dips `param` on every beat a kick lands on from `t` (beat `b`) to `end`, starting from
// wherever the dip of the beat before has got back to.
function duckForKick(param, t, b, end) {
  const floor = 1 - Math.min(0.75, 1.5 * state.pump);
  if (floor > 1 - 1e-6) return;
  let kick = barStart(b, 1e-9);
  while (kick + nextKick(kick) <= b + 1e-6) kick += nextKick(kick);
  const back = KICK_BACK * beat(), since = (b - kick) * beat() - KICK_HOLD;
  param.setValueAtTime(since > 0 ? 1 - (1 - floor) * Math.exp(-since / back) : floor, t);
  param.setTargetAtTime(1, Math.max(t, t - since), back);
  for (let k = kick + nextKick(kick); ; k += nextKick(k)) {
    const at = t + (k - b) * beat();
    if (at >= end) return;
    param.setTargetAtTime(floor, at, 0.005);
    param.setTargetAtTime(1, at + KICK_HOLD, back);
  }
}

// TB-303: one sawtooth (sometimes square) through a resonant lowpass whose
// envelope is the squelch. An accent opens it further and plays louder; a
// slide glides into the next note without restarting the envelope. The
// cutoff also wanders slowly over bars -- the hand on the knob.
let acidWave = 'sawtooth';
function acidNote(t, midi, dur, accent, toMidi) {
  logNote('bass', t, midi, dur, accent ? 1 : 0.75);
  const hz = midiToHz(midi), end = t + dur + 0.08;
  const o = osc(acidWave, hz, t, end);
  if (toMidi !== null) {
    o.frequency.setValueAtTime(hz, t + dur - 0.06);
    o.frequency.exponentialRampToValueAtTime(midiToHz(toMidi), t + dur);
  }
  const knob = 0.5 + 0.5 * Math.sin(transport_bars(t) * Math.PI / 4);
  const base = lerpN(180, 900, 0.4 * knob + 0.6 * state.brightness);
  const lp = filter('lowpass', base, accent ? 16 : 11);
  lp.frequency.setValueAtTime(base * (accent ? 7 : 4), t);
  lp.frequency.setTargetAtTime(base, t, accent ? 0.09 : 0.06);
  const drive = shaper(2.2);
  const peak = accent ? 0.21 : 0.155; // level-matched to the other bass styles
  const env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(peak, t + 0.003);
  env.gain.setTargetAtTime(peak * 0.7, t + 0.003, 0.1);
  env.gain.setTargetAtTime(0, t + dur, 0.015);
  o.connect(lp); lp.connect(drive); drive.connect(env); env.connect(voiceIn(bassOut()));
}
const lerpN = (a, b, x) => a + (b - a) * x;
const transport_bars = t => cycleTime(t) / (beat() * 4); // in a loop, from the top of its pass

// Disco: a Moog-style bass -- a saw and a square through a resonant lowpass
// that snaps open on every note, short and bouncy.
function discoBass(t, midi, dur) {
  logNote('bass', t, midi, dur, 0.85);
  const hz = midiToHz(midi), end = t + dur + 0.08;
  const sum = gain(1);
  osc('sawtooth', hz, t, end).connect(sum);
  const sq = osc('square', hz, t, end, 6), sqG = gain(0.45);
  sq.connect(sqG); sqG.connect(sum);
  const top = 450 + 900 * state.brightness;
  const lp = filter('lowpass', top, 5);
  lp.frequency.setValueAtTime(top * 2.4, t);
  lp.frequency.setTargetAtTime(top * 0.7, t, 0.06);
  const peak = rand(0.1, 0.115); // level-matched to the other bass styles
  const env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(peak, t + 0.003);
  env.gain.setTargetAtTime(peak * 0.7, t + 0.003, 0.09);
  env.gain.setTargetAtTime(0, t + dur, 0.02);
  sum.connect(lp); lp.connect(env); env.connect(voiceIn(bassOut()));
}

// 808: a sine with a fast pitch drop (the punch), saturated so it is heard on
// a phone speaker, held for as long as the note. A note that follows one still
// sounding glides up or down into its pitch -- the 808 slide.
const HYPER_808 = 0.09;
function bass808(t, midi, dur, fromMidi) {
  logNote('bass', t, midi, dur, 0.9);
  const hz = midiToHz(midi), end = t + dur + 0.15;
  const o = osc('sine', hz, t, end);
  if (fromMidi !== null) {
    o.frequency.setValueAtTime(midiToHz(fromMidi), t);
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.09);
  } else {
    o.frequency.setValueAtTime(hz * 1.6, t);
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.03);
  }
  // Hyperpop's 808 is clipped flat, a buzzing square of a bass you hear on a phone.
  const hyper = state.language === 'HYPERPOP';
  const drive = shaper(hyper ? 6 : 1.8);
  const peak = (hyper ? HYPER_808 : 0.128) * (production()?.bass ?? 1); // level-matched to the other bass styles
  const env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(peak, t + 0.004);
  env.gain.setTargetAtTime(peak * 0.7, t + 0.004, 0.35);
  env.gain.setTargetAtTime(0, t + dur, 0.04);
  if (hyper) {
    const pre = gain(2.5), tone = filter('lowpass', 2400, 0.7);
    o.connect(pre); pre.connect(drive); drive.connect(tone); tone.connect(env);
  } else o.connect(drive);
  if (!hyper) drive.connect(env);
  env.connect(voiceIn(bassOut()));
}

// Reese: two saws a few cents apart, beating slowly against each other (the
// phasing that is the sound), through a lowpass that drifts, over a sine sub.
function reeseBass(t, midi, dur) {
  logNote('bass', t, midi, dur, 0.8);
  const hz = midiToHz(midi), end = t + dur + 0.12;
  const saws = gain(1);
  for (const d of [-14, 14]) osc('sawtooth', hz, t, end, d).connect(saws);
  const base = 260 + 600 * state.brightness;
  const lp = filter('lowpass', base, 3);
  lfo(rand(0.15, 0.4), base * 0.45, t, end, 0, 0.1).connect(lp.frequency);
  const sub = osc('sine', hz, t, end), subG = gain(0.9);
  const peak = 0.075 * (production()?.bass ?? 1); // level-matched to the other bass styles
  const env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(peak, t + 0.01);
  env.gain.setTargetAtTime(0, t + dur, 0.05);
  saws.connect(lp); lp.connect(env);
  sub.connect(subG); subG.connect(env);
  env.connect(voiceIn(bassOut()));
}

// Log drum: the amapiano bass -- a hollow, pitched knock. A sine that drops
// into its pitch, a little saturation, a woody click, and a lowpass that
// closes behind the hit; it rings briefly rather than holding.
function logDrum(t, midi, dur) {
  logNote('bass', t, midi, dur, 0.9);
  const hz = midiToHz(midi), ring = Math.min(dur, 0.8), end = t + ring + 0.4;
  const o = osc('sine', hz * 2.2, t, end);
  o.frequency.setValueAtTime(hz * 2.2, t);
  o.frequency.exponentialRampToValueAtTime(hz, t + 0.03);
  const h = osc('triangle', hz * 2, t, end), hG = gain(0.25);
  const sum = gain(1);
  o.connect(sum); h.connect(hG); hG.connect(sum);
  const lp = filter('lowpass', 2400, 2);
  lp.frequency.setValueAtTime(2400, t);
  lp.frequency.setTargetAtTime(380 + 400 * state.brightness, t, 0.05);
  const drive = shaper(1.6);
  const peak = 0.2; // level-matched to the other bass styles
  const env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(peak, t + 0.002);
  env.gain.setTargetAtTime(peak * 0.45, t + 0.002, 0.12);
  env.gain.setTargetAtTime(0, t + ring, 0.06);
  sum.connect(lp); lp.connect(drive); drive.connect(env); env.connect(voiceIn(bassOut()));
  const knock = noise(t, 0.02), bp = filter('bandpass', 750, 1.5), kG = gain(0);
  perc(kG.gain, t, peak * 0.5, 0.015, 0.0005);
  knock.connect(bp); bp.connect(kG); kG.connect(voiceIn(bassOut()));
}

// Dubstep's bass: four sounds over one sub, each a machine with a wobble (`rate`
// cycles a beat) driving the part of it that moves. What they share is what makes it
// dubstep rather than a filtered synth: everything above the sub is clipped hard after
// it's shaped, so the movement is heard as a change of grain, not of loudness, and
// under it a plain sine holds the low end dead still.
//   wub     -- saws and a square through a resonant lowpass the wobble opens and shuts
//   growl   -- FM: a sine bent by another at `ratio` times its pitch, the wobble on the
//              depth, clipped, then through two formants that slide against each other,
//              which is what makes it sound like a mouth ("yoi", "wow")
//   grind   -- saws quantised to a few levels (a bit-crusher: digital, on purpose) and
//              mixed with themselves a millisecond or two late, the wobble on the
//              delay: a comb whose teeth sweep through the note, metal on metal
//   screech -- two octaves up, falling, through a narrow band that falls faster: the
//              answer to the growl's call
let crushCurve = null;
function crusher() {
  if (!crushCurve) {
    crushCurve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) crushCurve[i] = Math.round((i / 1023 * 2 - 1) * 4) / 4;
  }
  const ws = audio.ctx.createWaveShaper();
  ws.curve = crushCurve; // not oversampled: the aliasing is the sound
  return ws;
}
const DUB_PEAK = { wub: 0.048, growl: 0.05, grind: 0.045, screech: 0.034 }; // each level-matched to the other bass styles
function dubBass(t, midi, dur, { sound = 'wub', rate = 2, ratio = 1 } = {}) {
  logNote('bass', t, midi, dur, 0.9);
  const hz = midiToHz(midi), end = t + dur + 0.1;
  const bright = lerp(0.65, 1.2, state.brightness);
  // The wobble, as a signal of ±depth to add to a parameter; nothing for a plain hit.
  const wobble = (depth, shape = 'sine') => {
    const g = gain(depth);
    if (rate) osc(shape, rate / beat(), t, end).connect(g);
    return g;
  };
  const tone = gain(1);
  if (sound === 'growl') {
    const car = osc('sine', hz, t, end), mod = osc('sine', hz * ratio, t, end), idx = gain(hz * 2.4);
    wobble(hz * 2, 'triangle').connect(idx.gain);
    mod.connect(idx); idx.connect(car.frequency);
    const pre = gain(4), clip = shaper(5);
    car.connect(pre); pre.connect(clip);
    const f1 = filter('bandpass', 650 * bright, 4), f2 = filter('bandpass', 1750 * bright, 5), body = filter('lowpass', 420, 0.7);
    wobble(380 * bright, 'triangle').connect(f1.frequency);
    wobble(-750 * bright, 'triangle').connect(f2.frequency);
    for (const [f, level] of [[f1, 1.3], [f2, 1], [body, 0.5]]) { const g = gain(level); clip.connect(f); f.connect(g); g.connect(tone); }
  } else if (sound === 'grind') {
    const src = gain(0.38);
    for (const d of [-18, 18]) osc('sawtooth', hz * 2, t, end, d).connect(src);
    const sq = osc('square', hz, t, end), sqG = gain(0.7);
    sq.connect(sqG); sqG.connect(src);
    const crush = crusher(), late = audio.ctx.createDelay(0.02), lateG = gain(0.9);
    late.delayTime.value = 0.0024;
    wobble(0.0017).connect(late.delayTime);
    const lp = filter('lowpass', 2600 + 2400 * bright, 1);
    src.connect(crush); crush.connect(lp); crush.connect(late); late.connect(lateG); lateG.connect(lp);
    lp.connect(tone);
  } else if (sound === 'screech') {
    const f = hz * 4, fall = Math.max(0.05, dur * 0.8);
    const src = gain(0.6);
    for (const [type, cents] of [['square', 0], ['sawtooth', 14]]) {
      const o = osc(type, f, t, end, cents);
      o.frequency.setValueAtTime(f * 1.33, t);
      o.frequency.exponentialRampToValueAtTime(f, t + fall);
      o.connect(src);
    }
    const bp = filter('bandpass', 3000 * bright, 6);
    bp.frequency.setValueAtTime(3000 * bright, t);
    bp.frequency.exponentialRampToValueAtTime(800, t + fall);
    wobble(300).connect(bp.frequency);
    const pre = gain(5);
    src.connect(bp); bp.connect(pre); pre.connect(tone);
  } else {
    const src = gain(1);
    for (const d of [-9, 9]) osc('sawtooth', hz * 2, t, end, d).connect(src);
    const sq = osc('square', hz, t, end), sqG = gain(0.6);
    sq.connect(sqG); sqG.connect(src);
    const lo = 140, hi = 900 + 1900 * state.brightness;
    const lp = filter('lowpass', (lo + hi) / 2, 7);
    wobble((hi - lo) / 2).connect(lp.frequency); // each note starts half open and opening
    src.connect(lp); lp.connect(tone);
  }
  const peak = DUB_PEAK[sound] ?? DUB_PEAK.wub;
  const drive = shaper(3), top = filter('lowpass', 7000, 0.7), env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(peak, t + 0.004);
  env.gain.setTargetAtTime(0, t + dur, 0.012); // cut, not faded: the gaps are part of the rhythm
  tone.connect(drive); drive.connect(top); top.connect(env);
  // The sub: steady while everything above it moves.
  const sub = osc('sine', hz, t, end), subSat = shaper(1.2), subG = gain(0);
  subG.gain.setValueAtTime(0, t);
  subG.gain.linearRampToValueAtTime(0.09, t + 0.006);
  subG.gain.setTargetAtTime(0, t + dur, 0.02);
  sub.connect(subSat); subSat.connect(subG);
  env.connect(voiceIn(bassOut())); subG.connect(voiceIn(bassOut()));
}

// Slap bass: the electric bass (see fingerBass) struck with the thumb's knuckle, so
// the string hits the frets: all attack, bright and clanking, then choked short. A
// pop (`pop`), the finger snapping a string against the neck from underneath, is
// brighter and shorter still. A newer string, a pickup nearer the bridge.
function slapBass(t, midi, dur, pop) {
  logNote('bass', t, midi, dur, 0.9);
  const ring = dur + 0.15;
  const src = playBuffer(pluckBuffer(midi, {
    t60: pop ? 1 : 1.8, bright: pop ? 0.95 : 0.85, pick: 0.09, length: ring, damp: { hz: 2600, t60: pop ? 0.3 : 0.5 }, pol: FINGER_POL, pickup: 0.13,
  }), t, t + ring);
  settle(src, t, pop ? 14 : 9, 0.03);
  stringOut(t, src, filter('lowpass', lerp(3600, 6200, state.brightness), 2), dur, (pop ? 0.38 : 0.45) * FINGER_TRIM, 1200, 3);
}

// Chip bass: the staircase triangle (see chiptune.js). The channel had no volume
// control, only on and off, so every note is the same level, cut dead at its end.
// Notes start with a kick a frame long, the pitch an octave up dropping into the
// note, as a game's bass often did to sound its own drum. A little drive, so its
// low notes show up on a phone's speaker.
const CHIP_LEVEL = 0.227; // level-matched (K-weighted) to the synth bass
function chipBass(t, midi, dur) {
  logNote('bass', t, midi, dur, 0.85);
  const hz = midiToHz(midi), len = Math.max(dur, 2 / FPS), end = t + len + 0.02;
  const o = chipOsc(triangleWave(), hz * 2, t, end);
  o.frequency.setValueAtTime(hz * 2, t);
  o.frequency.exponentialRampToValueAtTime(hz, t + 1 / FPS);
  const env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(CHIP_LEVEL, t + 0.002);
  env.gain.setValueAtTime(CHIP_LEVEL, t + len);
  env.gain.linearRampToValueAtTime(0, t + len + 0.004);
  const drive = shaper(1.4);
  o.connect(env); env.connect(drive); drive.connect(voiceIn(bassOut()));
}

// FM bass: a sine carrier and a modulator at its own pitch whose depth starts high
// and falls in a tenth of a second, the twang of a slapped string (or a thumbed
// rubber band) over a round, pure note: the bass of the FM chips and of every late
// eighties synth with one. Harder in a brighter mix. A little drive.
const FM_LEVEL = 0.121; // level-matched (K-weighted) to the synth bass
function fmBass(t, midi, dur) {
  logNote('bass', t, midi, dur, 0.85);
  const hz = midiToHz(midi), end = t + dur + 0.08;
  const car = osc('sine', hz, t, end), mod = osc('sine', hz, t, end), amt = gain(0);
  const index = hz * lerp(2.6, 4.2, state.brightness);
  amt.gain.setValueAtTime(index, t);
  amt.gain.setTargetAtTime(index * 0.22, t, 0.045);
  mod.connect(amt); amt.connect(car.frequency);
  const env = gain(0);
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(FM_LEVEL, t + 0.002);
  env.gain.setTargetAtTime(FM_LEVEL * 0.65, t + 0.002, 0.25);
  env.gain.setTargetAtTime(0, t + dur, 0.02);
  const drive = shaper(1.3);
  car.connect(env); env.connect(drive); drive.connect(voiceIn(bassOut()));
}

// ─── Scheduling ───────────────────────────────────────────────────────────────
// A build's pedal (see BUILDS in song.js): the chord's root in the style's
// own sound, coming in halfway on the beat and then in eighths for the last
// quarter, driving into the drop. Short notes, so the build stays under the
// drop it leads to.
function pedal(t, b, sec) {
  const off = b % 1 > 0.25, x = (b - sec.start) / sec.beats;
  if (x < 0.5 || (off && x < 0.75)) return 0.5;
  const midi = root(harmony.at(b));
  const dur = beat() * 0.5 * 0.6;
  prev = midi;
  if (style === 'acid') acidNote(t, midi, dur, off, null);
  else if (style === 'deep') deepBass(t, midi, dur, b);
  else if (style === 'disco') discoBass(t, midi, dur);
  else if (style === 'reese') reeseBass(t, midi, dur);
  else if (style === 'log') logDrum(t, midi, dur);
  else if (style === 'wobble') dubBass(t, midi, dur, { sound: 'growl', rate: off ? 8 : 4 });
  else if (style === 'slap') slapBass(t, midi, dur, false);
  else if (style === 'chip') chipBass(t, midi, dur);
  else if (style === 'fm') fmBass(t, midi, dur);
  else if (style === '808') bass808(t, midi, dur, null);
  else if (style === 'sub') subBass(t, midi, dur);
  else if (style === 'rumble') rumbleBass(t, midi, dur);
  else if (style === 'plucked') fingerBass(t, midi, dur, { t60: 1.2, level: (off ? 0.46 : 0.38) * FINGER_TRIM });
  else if (style === 'walking') uprightBass(t, midi, dur, { t60: 1.2, level: (off ? 0.46 : 0.38) * UPRIGHT_TRIM });
  else synthBass(t, midi, dur);
  return 0.5;
}

function play(t, b) {
  const sec = song.sectionAt(b), build = sec?.build;
  if (build?.kickOut && b >= sec.start + sec.beats - sec.gap - build.kickOut - 1e-6) return 0.25; // out with the kick
  if (build?.pedal) return pedal(t, b, sec);
  const B = barBeats(), bar = barIndex(b, 1e-9), pos = inBar(b, 1e-9);
  if (bar !== curBar) {
    curBar = bar;
    if (state.composer >= 2) {
      // A bass figure holds for its section, note for note: that's most of what made
      // the log drum on the song that prompted this a riff. An acid line still evolves,
      // which is what an acid line does, but over eight bars, not two.
      if (GROOVE_STYLES.includes(style) && !groovePattern) groovePattern = pick(GROOVE_PATTERNS[style]);
      if (style === 'acid') {
        if (!acidSeq.length) acidSeq = makeAcid();
        else if (bar % 8 === 0 && random() < 0.5) acidSeq = mutateAcid(acidSeq);
      }
    } else if (GROOVE_STYLES.includes(style)) {
      if (!groovePattern || (bar % 4 === 0 && random() < 0.3)) groovePattern = pick(GROOVE_PATTERNS[style]);
    } else if (FIRST_DANCE_STYLES.includes(style)) {
      // The dance styles draw only here, so the classic styles' draws are untouched.
      if (bar % 4 === 0 && random() < 0.3) deepPattern = pick(DEEP_PATTERNS);
      if (bar % 4 === 0 && random() < 0.3) rollPattern = pick(ROLLING_PATTERNS);
      if (!acidSeq.length) acidSeq = makeAcid();
      else if (bar % 2 === 0 && random() < 0.5) acidSeq = mutateAcid(acidSeq);
    } else {
      if (random() < 0.3) cell = pick(PLUCK_RHYTHMS);
      if (random() < 0.15) pattern = pick(SYNTH_PATTERNS);
    }
  }
  if (style === 'acid') {
    const i = step16(pos), k = (bar % 2) * 16 + i;
    const s = acidSeq[k];
    if (!s) return 0.25;
    const midi = resolveAcid(s.code, b);
    const nextStep = acidSeq[(k + 1) % 32];
    const slideTo = s.slide && nextStep ? resolveAcid(nextStep.code, b + 0.25) : null;
    prev = midi;
    acidNote(t, midi, beat() * 0.25 * (slideTo !== null ? 1.02 : 0.6), s.accent, slideTo);
    return 0.25;
  }
  if (style === 'deep' && state.composer >= 2) {
    if (deepFor !== state.language) { deepFigure = pick(deepFiguresFor(state.language)); deepFor = state.language; }
    return figureStep(deepFigure, t, b, pos, (at, midi, sec) => deepBass(at, midi, sec * 0.92, b));
  }
  if (style === 'deep' || style === 'rolling') {
    const pat = style === 'deep' ? deepPattern : rollPattern;
    const i = step16(pos), ch = pat[i];
    if (ch !== '.' && ch !== '-') {
      const n = heldFor(pat, pos);
      const midi = resolve(ch, b, n / 4);
      prev = midi;
      if (style === 'deep') deepBass(t, midi, room(b, n / 4) * beat() * 0.92, b);
      else synthBass(t, midi, room(b, n / 4) * beat() * 0.7);
    }
    return 0.25;
  }

  if (style === 'wobble') {
    dubSeq ??= makeDub();
    const from = song.current ? song.sectionAt(b).start : 0;
    const e = dubSeq[(Math.floor((b - from) / B + 1e-9) % 4) * 16 + step16(pos)];
    if (!e) return 0.25;
    const beats = Math.min(e.len / 4, harmony.at(b).end - b, B - pos);
    const midi = resolve(e.code, b, e.len / 4);
    dubBass(t, midi, beats * beat() * (e.len > 2 ? 0.97 : 0.8), e);
    prev = midi;
    return 0.25;
  }

  if (style === 'log' && state.composer >= 5) {
    logRiff ??= logFor(sec);
    return figureStep(logRiff, t, b, pos, (at, midi, sec) => logDrum(at, midi, sec));
  }

  if (GROOVE_STYLES.includes(style)) {
    // A groove style chosen mid-bar, while playing, hasn't reached the bar line that
    // draws its pattern. Without this it throws on every tick until it does, and takes
    // every voice after it in the tick with it.
    groovePattern ??= pick(GROOVE_PATTERNS[style]);
    const pat = groovePattern, i = step16(pos), ch = pat[i];
    if (ch === '.' || ch === '-') return 0.25;
    const n = heldFor(pat, pos);
    const seg = harmony.at(b);
    const beats = Math.min(n / 4, seg.end - b); // never held across a chord change
    const midi = resolve(ch, b, n / 4);
    if (style === 'disco') discoBass(t, midi, beats * beat() * 0.88);
    else if (style === 'reese') reeseBass(t, midi, beats * beat() * 0.96);
    else if (style === 'log') logDrum(t, midi, beats * beat());
    else if (style === 'slap') slapBass(t, midi, beats * beat() * 0.7, ch === 'O');
    else if (style === 'chip') chipBass(t, midi, beats * beat() * 0.85);
    else if (style === 'fm') fmBass(t, midi, beats * beat() * 0.85);
    else {
      // Slide from the 808 still sounding, if there is one and it is another note.
      const from = held808 && held808.until >= t - 1e-3 && held808.midi !== midi && random() < 0.6 ? held808.midi : null;
      bass808(t, midi, beats * beat(), from);
      held808 = { midi, until: t + beats * beat() };
    }
    prev = midi;
    return 0.25;
  }

  if (style === 'sub' || style === 'rumble') {
    const seg = harmony.at(b), len = seg.end - b;
    prev = root(seg);
    (style === 'sub' ? subBass : rumbleBass)(t, prev, len * beat());
    return len;
  }

  if (style === 'walking') {
    const step = walkStep(b);
    prev = walkNote(b);
    uprightBass(t, prev, beat() * 0.95 * step, { level: 0.5 * UPRIGHT_TRIM });
    return step;
  }

  if (style === 'plucked' && state.composer >= 2) {
    // A genre chosen while a loop plays brings its own bass line straight away.
    if (figureFor !== state.language) { figure = pick(figuresFor(state.language)); figureFor = state.language; }
    const own = meterFigure(figure, FIGURES_FOR[state.language] ?? 'any');
    return figureStep(own ?? figure, t, b, pos,
      (at, midi, sec) => fingerBass(at, midi, sec * 0.9, { level: 0.42 * FINGER_TRIM }),
      // A dead note: the finger lands on a muted string.
      (at, midi) => fingerBass(at, midi, beat() * 0.12, { level: 0.42 * FINGER_TRIM * 0.45, t60: 0.08 }), !!own);
  }

  if (style === 'synth' && state.composer >= 2) {
    if (synthFor !== state.language) { synthFigure = pick(synthFiguresFor(state.language)); synthFor = state.language; }
    return figureStep(synthFigure, t, b, pos, (at, midi, sec) => synthBass(at, midi, sec * 0.9));
  }

  if (style === 'plucked') {
    let acc = 0;
    for (const [len, code] of cell) {
      if (Math.abs(acc - pos) < 1e-6) {
        const midi = resolve(code, b, len);
        prev = midi;
        fingerBass(t, midi, room(b, len) * beat() * 0.9, { level: 0.42 * FINGER_TRIM });
        return len;
      }
      if (acc > pos) return acc - pos;
      acc += len;
    }
    return B - pos;
  }

  // synth: one sixteenth step at a time
  const i = step16(pos), ch = pattern[i];
  if (ch !== '.' && ch !== '-') {
    const n = heldFor(pattern, pos);
    const midi = resolve(ch, b, n / 4);
    prev = midi;
    synthBass(t, midi, room(b, n / 4) * beat() * 0.9);
  }
  return 0.25;
}

const voice = createVoice('bass', play, {
  onReset: () => {
    prev = null; curBar = -1; groovePattern = null; logRiff = null; held808 = null; dubSeq = null;
    // Only a dance style draws here, so a classic style's sequence of draws is untouched.
    if (FIRST_DANCE_STYLES.includes(style)) { acidSeq = makeAcid(); acidWave = random() < 0.7 ? 'sawtooth' : 'square'; }
  },
});

export const bassVoice = {
  ...voice,
  get style() { return style; },
  reroll() { style = pick(STYLES); cell = pick(PLUCK_RHYTHMS); pattern = pick(SYNTH_PATTERNS); },
  // A song's section: the patterns the styles keep from bar to bar drawn
  // afresh, not carried over from whatever played before, so the section
  // plays the same every time.
  newSection() {
    dubSeq = null; // drawn when it next plays, from the section's stream
    logRiff = null;
    voice.draw(() => {
      if (state.composer >= 2) { figure = pick(figuresFor(state.language)); figureFor = state.language; } else cell = pick(PLUCK_RHYTHMS);
      if (state.composer >= 2) { synthFigure = pick(synthFiguresFor(state.language)); synthFor = state.language; } else pattern = pick(SYNTH_PATTERNS);
      if (state.composer >= 2) { deepFigure = pick(deepFiguresFor(state.language)); deepFor = state.language; } else deepPattern = pick(DEEP_PATTERNS);
      rollPattern = pick(ROLLING_PATTERNS);
    });
  },
  setStyle(s) { style = s; },
};
