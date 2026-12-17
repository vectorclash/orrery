import { producedAs } from './production.js';
import { SOLFEGGIO, climbFrom } from './tones.js';
import { SCALE_NAMES, LOOKAHEAD } from '../state.js';
import { seeded, hashSeed } from '../random.js';
import { progressionsFor } from './harmony.js';
import { languageFor, writeProgressions, holdsFor, intervalsFor } from './language.js';
import { loopLength } from './chords.js';
import { writeMotif, lineOver, lineOfHook, thinned, harmonised, counterLine } from './hook.js';
import { carriersIn, isAir } from './lines.js';
import { METERS, FOUR, METER_GENRES, METER_DRUMS, METER_CHANCE, BOLD_CHANCE, GENTLE_METERS, BOLD_METERS, meterSource, gridSource, withMeter, chordBeats } from './meter.js';

// ─── Songs ────────────────────────────────────────────────────────────────────
// A song keeps what makes it itself -- key, tempo, instruments, chord
// progressions, the hook -- and changes its arrangement from section to
// section: who plays, how hard the drums hit, how bright and full it is. That
// is what an intro, a verse, a chorus or a drop *is*; rerolling everything at
// once sounds like a different record.
//
// A song is composed from a plan (see applyPlan in scheduler.js) and a seed,
// as plain data, so the export renderer composes the same song from the same
// plan. The scheduler's conductor plays it: at each section it sets the chords
// and the instruments, and every beat it sets the feel from the section's
// energy. Every section of a kind is seeded alike (see reseedStreams), so a
// second chorus plays what the first one played.
//
// Four forms:
//   song    -- intro, verses, choruses (the hook), a bridge, an outro
//   club    -- dance music: grooves, builds (see BUILDS), drops, breakdowns
//   ambient -- no beat to speak of: a theme, swells and drifts
//   rise    -- AURA's dance songs: out of an ambient piece, up into club music, and back

// What each kind of section is for. `energy` is where it starts and ends
// (0 the barest, 1 everything at full tilt); the conductor sets density,
// brightness, space and pump from it. `bars` is a length at a moderate tempo,
// scaled to the song's tempo and length; an intro's or outro's is set in
// seconds instead (see EDGES).
//   roles  -- how many voices of each role play (9: all of them), then
//             whether the bass plays and the drums' level: 'pulse' (kick and
//             time), 'light' (the beat without its accents), 'full', or null
//   hook   -- the leads keep one motif all section, the same in every hook section
//   prog   -- which of the song's progressions it plays
const KINDS = {
  // song
  intro:     { label: 'INTRO',                energy: [0.22, 0.36], prog: 'verse' },
  verse:     { label: 'VERSE',      bars: 16, energy: [0.48, 0.52], prog: 'verse' },
  pre:       { label: 'PRE-CHORUS', bars: 8,  energy: [0.56, 0.74], prog: 'pre' },
  chorus:    { label: 'CHORUS',     bars: 16, energy: [0.88, 0.92], prog: 'chorus', hook: true },
  bridge:    { label: 'BRIDGE',     bars: 8,  energy: [0.42, 0.62], prog: 'bridge' },
  outro:     { label: 'OUTRO',                energy: [0.4, 0.16],  prog: 'chorus' },
  // club
  open:      { label: 'INTRO',                energy: [0.3, 0.45],  prog: 'main' },
  groove:    { label: 'GROOVE',     bars: 16, energy: [0.58, 0.64], prog: 'main' },
  build:     { label: 'BUILD',      bars: 8,  energy: [0.5, 0.86],  prog: 'main' },
  drop:      { label: 'DROP',       bars: 16, energy: [0.98, 1],    prog: 'main', hook: true },
  breakdown: { label: 'BREAKDOWN',  bars: 16, energy: [0.26, 0.34], prog: 'break', hook: true },
  close:     { label: 'OUTRO',                energy: [0.5, 0.2],   prog: 'main' },
  // ambient
  dawn:      { label: 'INTRO',                energy: [0.15, 0.3],  prog: 'theme' },
  theme:     { label: 'THEME',      bars: 16, energy: [0.42, 0.5],  prog: 'theme' },
  swell:     { label: 'SWELL',      bars: 16, energy: [0.62, 0.8],  prog: 'theme', hook: true },
  drift:     { label: 'DRIFT',      bars: 16, energy: [0.34, 0.3],  prog: 'drift' },
  dusk:      { label: 'OUTRO',                energy: [0.32, 0.12], prog: 'theme' },
  // the last chord, held while everything else has stopped
  end:       { label: 'END',        bars: 0,  energy: [0.12, 0.08] },
  // or, in a song that ends on a button or a stop (see ENDINGS), struck by the band
  button:    { label: 'END',        bars: 0,  energy: [0.6, 0.2] },
};

// Who plays in each kind of section. A function of the composer's draw, so a
// recipe can vary from song to song; the result is stored with the section.
const RECIPES = {
  intro:     r => ({ bed: 1, air: 9, motion: r() < 0.5 ? 1 : 0, lead: 0, bass: false, drums: r() < 0.25 ? 'pulse' : null }),
  verse:     r => ({ bed: 1, air: 0, motion: 1, lead: r() < 0.6 ? 1 : 0, bass: true, drums: 'light' }),
  pre:       () => ({ bed: 9, air: 1, motion: 9, lead: 1, bass: true, drums: 'light' }),
  chorus:    () => ({ bed: 9, air: 9, motion: 9, lead: 9, bass: true, drums: 'full' }),
  bridge:    r => ({ bed: 9, air: 1, motion: r() < 0.5 ? 1 : 0, lead: 1, bass: r() < 0.6, drums: r() < 0.5 ? 'light' : null }),
  outro:     () => ({ bed: 1, air: 9, motion: 1, lead: 0, bass: false, drums: null }),
  open:      r => ({ bed: 0, air: 0, motion: r() < 0.5 ? 1 : 0, lead: 0, bass: r() < 0.5, drums: 'pulse' }),
  groove:    r => ({ bed: r() < 0.5 ? 1 : 0, air: 0, motion: 9, lead: 0, bass: true, drums: 'light' }),
  build:     () => ({ bed: 1, air: 0, motion: 9, lead: 0, bass: false, drums: 'light' }), // the drop brings the low end back (but see BUILDS)
  drop:      () => ({ bed: 9, air: 9, motion: 9, lead: 9, bass: true, drums: 'full' }),
  breakdown: () => ({ bed: 9, air: 9, motion: 0, lead: 9, bass: false, drums: null }),
  close:     r => ({ bed: 0, air: 1, motion: 1, lead: 0, bass: r() < 0.5, drums: 'pulse' }),
  dawn:      () => ({ bed: 1, air: 1, motion: 0, lead: 0, bass: false, drums: null }),
  theme:     r => ({ bed: 9, air: 1, motion: 1, lead: r() < 0.5 ? 1 : 0, bass: true, drums: 'light' }),
  swell:     () => ({ bed: 9, air: 9, motion: 9, lead: 9, bass: true, drums: 'full' }),
  drift:     () => ({ bed: 1, air: 9, motion: 0, lead: 1, bass: false, drums: null }),
  dusk:      () => ({ bed: 1, air: 9, motion: 0, lead: 0, bass: false, drums: null }),
  end:       () => ({ bed: 9, air: 0, motion: 0, lead: 0, bass: false, drums: null }),
  button:    () => ({ bed: 9, air: 0, motion: 0, lead: 0, bass: true, drums: 'crash' }),
};

// Forms, picked by weight and then varied.
const FORMS = {
  song: [
    [3, ['intro', 'verse', 'chorus', 'verse', 'chorus', 'bridge', 'chorus', 'outro']],
    [3, ['intro', 'verse', 'pre', 'chorus', 'verse', 'pre', 'chorus', 'bridge', 'chorus', 'outro']],
    [2, ['intro', 'verse', 'verse', 'chorus', 'bridge', 'chorus', 'outro']],
    [1, ['intro', 'chorus', 'verse', 'chorus', 'bridge', 'chorus', 'outro']],
  ],
  club: [
    [3, ['open', 'build', 'drop', 'breakdown', 'build', 'drop', 'close']],
    [3, ['open', 'groove', 'build', 'drop', 'breakdown', 'build', 'drop', 'groove', 'close']],
    [2, ['open', 'groove', 'breakdown', 'build', 'drop', 'groove', 'close']],
    [1, ['open', 'build', 'drop', 'groove', 'breakdown', 'build', 'drop', 'close']],
  ],
  ambient: [
    [2, ['dawn', 'theme', 'swell', 'theme', 'drift', 'swell', 'dusk']],
    [2, ['dawn', 'theme', 'drift', 'swell', 'dusk']],
    [1, ['dawn', 'drift', 'theme', 'swell', 'drift', 'dusk']],
  ],
  rise: [
    [3, ['dawn', 'drift', 'groove', 'build', 'drop', 'breakdown', 'build', 'drop', 'drift', 'dusk']],
    [2, ['dawn', 'drift', 'groove', 'breakdown', 'build', 'drop', 'drift', 'dusk']],
    [2, ['dawn', 'drift', 'build', 'drop', 'breakdown', 'build', 'drop', 'groove', 'dusk']],
  ],
};

// Lengths in seconds, for a song not given one (Infinite mode's).
const LENGTH = { song: [150, 230], club: [190, 280], ambient: [170, 260], rise: [210, 300] };

// The shortest a song can be at a tempo, in seconds: its lead-in and least ring
// (see RING_LEAST), and SHORTEST_BEATS -- an intro of a bar, a hook of a phrase,
// its last chord, in the longest bars and phrases a song can have (five-four,
// eight-beat chords). Measured: every song asked for this long comes out this
// long, from 40 BPM to 180. A song asked for less is longer than it was asked.
const SHORTEST_BEATS = 33;
export const shortestSong = tempo => Math.ceil(LOOKAHEAD + RING_LEAST + SHORTEST_BEATS * 60 / tempo);

// The shortest this song can be, in whole seconds: asked for less, a song is cut
// to its shortest form (see CUTS), so that's where to start; then a second at a
// time until it comes out the length it's asked for. Never more than the
// shortest song at its tempo, which every song fits.
export function shortestOf(plan, roleOf) {
  const most = shortestSong(plan.state.tempo);
  const fits = L => composeSong({ ...plan, song: { ...plan.song, length: L } }, roleOf).seconds <= L + 1e-6;
  const least = composeSong({ ...plan, song: { ...plan.song, length: 1 } }, roleOf).seconds;
  let L = Math.max(1, Math.floor(least));
  while (L < most && !fits(L)) L++;
  return L;
}

// The last chord is held for HOLD beats (or a chord's length, if that's
// longer), then rings out for RING seconds -- in a short song, no more than
// its share of it: HOLD_SHARE of the song held (but at least two beats), and
// RING_SHARE ringing (but at least RING_LEAST seconds). A thirty-second song
// that spends ten of them on its last chord is mostly an ending.
const HOLD = 4, HOLD_SHARE = 0.06;
const RING = 4, RING_SHARE = 0.07, RING_LEAST = 2.5;

// Intros and outros don't grow with the song: a few bars to set it up and a
// few to wind it down, however long it is. Their length in seconds is a share
// of the song's, at least EDGE_LEAST and at most `most`, then the nearest
// whole number of bars from EDGE_BARS that is no longer than `most`. Now and
// then (one in LONG_EDGE) one takes its time: twice the share, twice the most.
const EDGES = {
  intro: { share: 0.05, most: 12 }, outro: { share: 0.06, most: 16 },
  open:  { share: 0.06, most: 16 }, close: { share: 0.07, most: 18 },
  dawn:  { share: 0.06, most: 16 }, dusk:  { share: 0.07, most: 20 },
};
const EDGE_LEAST = 5;
const LONG_EDGE  = 7;
const EDGE_BARS = [1, 2, 4, 8, 16];
// No intro takes more than INTRO_SHARE of the song from what's left over (but
// it can always have two bars): a thirty-second song is not half intro.
const INTRO_SHARE = 0.2;

// How a song ends, drawn for each song (see endingFor):
//   outro  -- it winds down through an outro, then the last chord, held
//   long   -- the same, taking its time: twice the outro, and the bars left over
//   button -- no outro: the last chorus or drop goes straight to the last chord,
//             struck by the band on a crash, bass and all, held a moment, let ring
//   stop   -- no outro: the band hits the last chord and lets go of it
//   held   -- an ambient piece's: no dusk, the last swell straight to the chord held
// A short song nearly always ends on a button or a stop -- there's been too little
// of it to wind down from -- and a long one most often has its outro; neither is
// ruled out at any length. ENDING_SPAN is where the chance of an outro goes from
// its least to its most, in seconds.
const ENDING_SPAN = [30, 210];
const OUTRO_CHANCE = { band: [0.04, 0.75], ambient: [0.2, 0.9] };
const LONG_CHANCE  = [0.05, 0.3]; // of an outro, that it's a long one
const BUTTON_CHANCE = 0.6;        // of no outro, a button rather than a stop

// Drawn from a stream of its own, so the rest of a song is the same whichever way
// it ends.
function endingFor(seed, form, target) {
  const r = seeded(hashSeed(seed, 'ending'));
  const x = Math.min(1, Math.max(0, (target - ENDING_SPAN[0]) / (ENDING_SPAN[1] - ENDING_SPAN[0])));
  const at = ([lo, hi]) => lo + (hi - lo) * x;
  const fades = form === 'ambient' || form === 'rise';
  const outro = at(OUTRO_CHANCE[fades ? 'ambient' : 'band']);
  const a = r(), b = r();
  if (a < outro) return b < at(LONG_CHANCE) ? 'long' : 'outro';
  if (fades) return 'held';
  return b < BUTTON_CHANCE ? 'button' : 'stop';
}

// What a song too short for its form does without, in order: a run of kinds
// of section, cut while there are more than `keep` of its first. The earliest
// goes first, so a song keeps its last chorus or drop, the one it builds to.
const CUTS = {
  song:    [[['bridge'], 0], [['pre'], 0], [['chorus'], 2], [['verse'], 1], [['chorus'], 1]],
  club:    [[['groove'], 0], [['breakdown'], 0], [['build', 'drop'], 1], [['drop'], 1]],
  ambient: [[['drift'], 0], [['swell'], 1], [['theme'], 1], [['theme'], 0]],
  rise:    [[['groove'], 0], [['drift'], 1], [['breakdown'], 0], [['build', 'drop'], 1], [['drift'], 0], [['drop'], 1]],
};

// Section lengths in bars: phrases of four and eight, as songs are written.
const NICE_BARS = [4, 8, 16, 24, 32, 48, 64];
// Except that a twelve-bar blues wants twelves.
const TWELVE_BARS = [12, 24, 36, 48, 72, 96];
// A song too short for whole loops takes what it can: see composeSong.
const ANY_BARS = [4, 8, 12, 16, 24, 32, 36, 48, 64, 72, 96];
// What a section's length should be a whole number of, so it starts its chords from
// the top and its hook comes round whole: the loops' common length, when there is a
// sensible one.
function writtenUnit(progs, scale, cb, B) {
  let unit = 4 * B;
  for (const p of new Set(Object.values(progs))) {
    const beats = loopLength(p, scale) * cb;
    // Whole beats; half beats too where the bar is (7/8), since its bars are.
    if (Number.isInteger(B % 1 ? beats * 2 : beats)) unit = lcm(unit, beats);
  }
  return unit <= 24 * B ? unit : 4 * B;
}
// Which kinds of section take up the slack first when a song is short of its
// length: the ones it's about.
const GROW = ['chorus', 'drop', 'verse', 'swell', 'theme', 'groove', 'breakdown', 'drift',
  'bridge', 'pre', 'build'];

// Drum styles whose music is built in builds and drops.
const CLUB_DRUMS = new Set([
  'house', 'deep_house', 'techno', 'trance', 'big_room', 'disco', 'afro_house', 'amapiano',
  'garage', 'dnb', 'jungle', 'breakbeat', 'four_four', 'hardstyle', 'dubstep',
]);
// ─── Builds ───────────────────────────────────────────────────────────────────
// A build is where a dance track's genre could most easily go missing: the
// bass and the lead step out, and what's left is the roll and the riser. So
// a song builds the way its kit's music does, one of:
//   roll    -- the backbeat (the kit's own snare, clap or rim) rolls, quarters
//              to sixteenths, under a riser and the filter opening (trance, EDM)
//   filter  -- no roll: the groove, bass and all, keeps playing through the
//              filter as it opens, then the kick and bass drop out for the
//              last bars, so the drop still lands (house, disco)
//   kick    -- the kick itself rolls into the drop (big room, techno)
//   perc    -- the congas (or toms) roll in place of the snare (afro house)
//   strip   -- the beat drops out and the bass holds a pedal, the roll alone
//              coming back for the last bars (drum & bass, jungle)
// Then, drawn per song: how long the roll is, how far the filter shuts, which
// riser (noise, a pitched glide, a reversed cymbal), whether the bass holds
// the chord's root in eighths (a pedal), whether the lead teases the hook
// under the filter, and whether the last bars hold one chord of tension that
// the drop resolves. Every build in a song is the same build.
const BUILDS = {
  roll:   { roll: 'backbeat', drums: 'light', filter: [0, 0.5, 0.7], risers: { noise: 3, pitch: 2, cymbal: 1 }, pedal: 0.35 },
  filter: { roll: null,       drums: 'light', filter: [0.85, 0.9],   risers: { cymbal: 2, noise: 1, pitch: 1 }, pedal: 0, bass: true },
  kick:   { roll: 'kick',     drums: 'light', filter: [0.5, 0.7],    risers: { pitch: 2, noise: 2, cymbal: 1 }, pedal: 0.4 },
  perc:   { roll: 'perc',     drums: 'light', filter: [0.5, 0.6],    risers: { noise: 2, cymbal: 2, pitch: 1 }, pedal: 0.35 },
  strip:  { roll: 'backbeat', drums: 'roll',  filter: [0, 0.4],      risers: { pitch: 2, noise: 2, cymbal: 1 }, pedal: 1 },
};
// How likely each build is, by drum style.
const BUILD_WEIGHTS = {
  house:      { filter: 3, roll: 2, kick: 1 },
  deep_house: { filter: 4, roll: 1, perc: 1 },
  techno:     { kick: 2, filter: 2, roll: 1, strip: 1 },
  trance:     { roll: 4, filter: 1, kick: 1 },
  big_room:   { kick: 3, roll: 2 },
  disco:      { filter: 4, perc: 1, roll: 1 },
  afro_house: { perc: 4, filter: 1, roll: 1 },
  amapiano:   { perc: 2, filter: 2, strip: 1 },
  garage:     { filter: 2, roll: 2, strip: 1 },
  dnb:        { roll: 3, strip: 2 },
  jungle:     { roll: 2, strip: 2 },
  breakbeat:  { roll: 2, strip: 1, filter: 1 },
  hardstyle:  { kick: 3, roll: 2 },
  dubstep:    { roll: 3, strip: 2, filter: 1 },
};
const ANY_BUILD = { roll: 2, filter: 1, perc: 1, strip: 1 };
// The chord a build can hold over its last bars, by scale (degrees, as in
// harmony.js): the one that pulls hardest toward the tonic.
const TENSION = {
  aeolian: [6, 4, 5], dorian: [3, 6], phrygian: [1, 6], lydian: [1, 4],
  mixolydian: [6, 3], major: [4, 3], minor_pent: [3, 4], major_pent: [3, 4],
};
const HOLD_BARS = 2;

function weighted(r, weights) {
  const entries = Object.entries(weights);
  let w = r() * entries.reduce((s, [, n]) => s + n, 0);
  for (const [k, n] of entries) if ((w -= n) <= 0) return k;
  return entries[0][0];
}

// The song's build, for the plan's kit: drawn from the song's seed alone, so
// a change of instruments mid-song (Edit mode) builds the same way for the
// same kit.
function buildFor(song, plan) {
  const r = seeded(hashSeed(song.seed, 'build'));
  const pick = a => a[Math.floor(r() * a.length)];
  const d = plan.voices.includes('drums') ? plan.drumStyle : null;
  const kind = weighted(r, d ? BUILD_WEIGHTS[d] ?? ANY_BUILD : { filter: 1 });
  const b = BUILDS[kind];
  const drop = song.sections.find(s => s.kind === 'drop');
  const scale = SCALE_NAMES[plan.state.scaleIdx];
  const tensions = plan.state.composer >= 2
    ? holdsFor(scale, languageFor(plan.state.language, plan.state.composer)).filter(t => t !== drop?.prog[0]?.split(/[*/]/)[0])
    : TENSION[scale].filter(t => t !== drop?.prog[0]);
  const filter = pick(b.filter);
  return {
    kind,
    roll:     b.roll,
    rollBars: kind === 'strip' ? 4 : pick([4, 8, 8]),
    drums:    b.drums,
    filter,
    kickOut:  kind === 'filter' ? pick([4, 8, 8]) : 0, // beats before the drop without the kick and bass
    riser:    weighted(r, b.risers),
    pedal:    r() < b.pedal,
    bass:     !!b.bass,
    tease:    filter >= 0.5 && r() < 0.35, // heard through the filter, then in full at the drop
    hold:     r() < 0.5 && tensions.length ? pick(tensions) : null,
  };
}

// Drums too quiet to carry a song form on their own.
const SOFT_DRUMS = new Set(['minimal', 'ghost']);

export function formFor(plan) {
  const d = plan.drumStyle;
  const aura = plan.state.language === SOLFEGGIO;
  if (d && CLUB_DRUMS.has(d)) return aura ? 'rise' : 'club';
  if (!d || (SOFT_DRUMS.has(d) && (aura || plan.state.density < 0.45))) return 'ambient';
  return 'song';
}

// ─── Meter ────────────────────────────────────────────────────────────────────
// The song's meter (see meter.js): now and then (METER_CHANCE) a waltz or a six-eight,
// more rarely (BOLD_CHANCE) five-four or seven-eight, where its genre plays in one and
// its drums can; always one of them, where it can, with RHYTHM set to ODD; never with
// PLAIN or CROSS (cross-rhythms are against a 4/4 bar), or SHIFT, which changes meter
// within a 4/4 song (see changeFor). Drawn
// from the seed that writes the song, so MORE LIKE THIS keeps its meter with its hook
// (if its kit can play it). A song given another's hook plays in that hook's meter;
// composer 1 is always in 4/4.
export function meterFor(plan) {
  const { rhythm = 'auto', composer = 1, language } = plan.state;
  if (plan.song?.hook) return METERS[plan.song.hook.meter] ?? FOUR;
  if (!plan.song || composer < 2 || rhythm === 'plain' || rhythm === 'cross' || rhythm === 'shift') return FOUR;
  const drums = plan.voices.includes('drums') ? plan.drumStyle : null;
  const fits = m => METER_GENRES[m].includes(language) && (!drums || METER_DRUMS[m].includes(drums));
  const gentle = GENTLE_METERS.filter(fits), bold = BOLD_METERS.filter(fits);
  if (!gentle.length && !bold.length) return FOUR;
  const r = seeded(hashSeed((plan.song.writing ?? plan.song.seed) >>> 0, 'meter'));
  const chance = r(), g = r(), b = r();
  if (rhythm === 'odd') { const all = [...gentle, ...bold]; return METERS[all[Math.floor(g * all.length)]]; }
  if (gentle.length && chance < METER_CHANCE) return METERS[gentle[Math.floor(g * gentle.length)]];
  const from = gentle.length ? METER_CHANCE : 0;
  if (bold.length && chance >= from && chance < from + BOLD_CHANCE) return METERS[bold[Math.floor(b * bold.length)]];
  return FOUR;
}

// A change of meter in a 4/4 song, now and then (CHANGE_CHANCE), always with RHYTHM set
// to SHIFT, never with PLAIN, CROSS or ODD. The ones songs make:
//   short  -- the section before a chorus drops the last two beats of its last bar,
//             a bar of 2/4, and the chorus comes in early
//   long   -- that bar gains two beats, a bar of 6/4, the chord held over them
//   bridge -- the bridge in 3/4 or 6/8, where the genre and kit play in one
// Every section before a chorus does it, the same each time. Song form only, and only
// composers 2 and up: composer 1's tunes are transcribed (see transcribe.js) on 4/4
// bars. Drawn from the seed that writes the song, so MORE LIKE THIS keeps it.
const CHANGE_CHANCE = 0.1;
const CHANGE_BEFORE = new Set(['verse', 'pre', 'bridge']); // the sections a short or long bar ends
function changeFor(plan, form, kinds, meter) {
  const { rhythm = 'auto', composer = 1, language } = plan.state;
  if (form !== 'song' || meter !== FOUR || plan.song.hook || composer < 2) return null;
  if (rhythm !== 'auto' && rhythm !== 'shift') return null;
  const drums = plan.voices.includes('drums') ? plan.drumStyle : null;
  const bridges = !kinds.includes('bridge') ? []
    : GENTLE_METERS.filter(m => METER_GENRES[m].includes(language) && (!drums || METER_DRUMS[m].includes(drums)));
  const options = ['short', 'long', ...(bridges.length ? ['bridge'] : [])];
  const r = seeded(hashSeed((plan.song.writing ?? plan.song.seed) >>> 0, 'change'));
  const chance = r(), k = r(), m = r();
  if (rhythm === 'auto' && chance >= CHANGE_CHANCE) return null;
  const kind = options[Math.floor(k * options.length)];
  return kind === 'bridge' ? { kind, meter: METERS[bridges[Math.floor(m * bridges.length)]] } : { kind };
}

const CLIMB_CHANCE = 0.55; // of the rising songs on a tone with another to climb to

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => a * b / gcd(a, b);

// ─── Writing a song (composer 2) ──────────────────────────────────────────────
// A song's chords and lines, from its language and its seed, drawn from their own
// stream. Which line a kind of section plays, as a hook section does or a thinner
// memory of it, or one of its own. An intro only sometimes gives the game away.
//
// The seed they're drawn from can be another song's (`plan.song.writing`): the same
// chords and the same hook, with this song's own form, arrangement and players. MORE
// LIKE THIS in Infinite mode. With no writing seed, the song's own seed writes it.
//
// Or the song can be given them, as notes (`plan.song.hook`, see transcribe.js): another
// song's chords and hook, which no seed could write, because a composer 1 song wrote them
// or another genre's language is writing this one. Its chords then play all through, the
// hook in the sections that have it and its bones in the others.
const SECTION_LINE = {
  intro: 'hint', verse: 'verse', pre: 'pre', chorus: 'hook', bridge: 'bridge', outro: 'thin',
  open: 'hint', groove: 'hook', build: 'thin', drop: 'hook', breakdown: 'hook', close: 'thin',
  dawn: null, theme: 'verse', swell: 'hook', drift: 'thin', dusk: 'thin',
};

// The same loop for every part of a song.
function everywhere(chords) {
  return Object.fromEntries(['main', 'chorus', 'verse', 'theme', 'pre', 'bridge', 'break', 'drift'].map(k => [k, chords]));
}

function writeSong(plan, seed, form, change = null) {
  const r     = seeded(hashSeed(seed, 'writing'));
  const scale = SCALE_NAMES[plan.state.scaleIdx];
  const cb    = chordBeats(plan.state.chordBeats || 4);
  const lock  = plan.state.harmonyLock;
  const lang  = languageFor(plan.state.language, plan.state.composer);
  const spoken = intervalsFor(plan.state.language, plan.state.composer);
  const given = plan.song.hook;
  const progs = given ? everywhere(given.chords) : writeProgressions(r, lang, scale, lock);
  if (given?.notes) {
    const line = lineOfHook(given, scale, cb), bones = thinned(line);
    const hints = r() < 0.5;
    const lineFor = kind => {
      const use = SECTION_LINE[kind];
      return use === 'hook' ? line : use === 'hint' ? (hints ? bones : null) : use ? bones : null;
    };
    return { progs, lineFor, hookLine: () => line, counter: () => null, scale, cb };
  }
  const hookProg = form === 'ambient' ? progs.theme : progs.main;

  // The hook, and the other parts' lines. A riff is the song's identity all through,
  // thinner where it should be; a sung hook has a verse of its own, lower down.
  const hook = writeMotif(r, lang, hookProg, scale, cb, lock, { spoken });
  const riff = hook.kind === 'riff';
  const verse  = riff ? null : writeMotif(r, lang, progs.verse, scale, cb, lock, { kind: 'topline', centres: [0, 2, 2, 4], spoken });
  const pre    = riff ? null : writeMotif(r, lang, progs.pre, scale, cb, lock, { kind: 'riff', centres: [4, 5, 7], spoken });
  // A bridge in another meter (see changeFor) is written in it, over its chords' length there.
  const bm = change?.kind === 'bridge' ? change.meter : null;
  const inBridge = fn => (bm ? withMeter(bm, fn) : fn());
  const bcb = bm ? chordBeats(plan.state.chordBeats || 4, bm) : cb;
  const bridge = inBridge(() => writeMotif(r, lang, progs.bridge, scale, bcb, lock, { kind: riff ? 'topline' : 'riff', palette: lang.hook.topline, centres: [2, 4, 5], spoken }));
  const hints  = r() < 0.5;

  const anchor = lineOver(hook, hookProg, scale, cb).mean; // where the hook sits, see `place` in lines.js
  const memo = new Map();
  const over = (motif, prog) => {
    const key = `${motif === hook ? 'h' : motif === verse ? 'v' : motif === pre ? 'p' : 'b'}|${prog.join(' ')}`;
    if (!memo.has(key)) memo.set(key, motif === bridge && bm
      ? inBridge(() => ({ ...lineOver(motif, prog, scale, bcb), anchor }))
      : { ...lineOver(motif, prog, scale, cb), anchor });
    return memo.get(key);
  };
  const lineFor = (kind, prog) => {
    switch (SECTION_LINE[kind]) {
      case 'hook':   return over(hook, prog);
      case 'thin':   return thinned(over(hook, prog));
      case 'hint':   return hints ? thinned(over(hook, prog)) : null;
      case 'verse':  return verse ? over(verse, prog) : thinned(over(hook, prog));
      case 'pre':    return pre ? over(pre, prog) : over(hook, prog);
      case 'bridge': return over(bridge, prog);
      default:       return null;
    }
  };
  return { progs, lineFor, hookLine: prog => over(hook, prog), counter: prog => counterLine(prog, scale, cb), scale, cb };
}

// Composes the song a plan describes: its form, every section's length,
// energy, chords and instruments. `roleOf` names a voice's role. The plan's
// song.length is how long it should be, in seconds; without one, the song
// draws its own.
export function composeSong(plan, roleOf) {
  const m = meterFor(plan);
  return withMeter(m, () => composeIn(plan, roleOf, m));
}

function composeIn(plan, roleOf, meter) {
  const seed = plan.song.seed >>> 0;
  const r    = seeded(hashSeed(seed, 'form'));
  const pick = a => a[Math.floor(r() * a.length)];
  const form = formFor(plan);

  // The sequence of sections: a weighted form, varied a little.
  const forms = FORMS[form];
  let w = r() * forms.reduce((s, [n]) => s + n, 0), kinds = forms[0][1];
  for (const [n, k] of forms) if ((w -= n) <= 0) { kinds = k; break; }
  kinds = [...kinds];
  if (form === 'song' && r() < 0.3) kinds.splice(kinds.lastIndexOf('chorus') + 1, 0, 'chorus'); // a double chorus to finish
  if (form === 'song' && r() < 0.15 && kinds.includes('bridge')) kinds.splice(kinds.indexOf('bridge'), 1);
  if (form === 'club' && r() < 0.3) kinds.splice(kinds.lastIndexOf('drop') + 1, 0, 'drop');

  // Chords: a progression per part of the song, distinct where it matters.
  // Composer 2 writes them from the language, with the song's lines.
  const change = changeFor(plan, form, kinds, meter);
  const writing = plan.state.composer >= 2 ? writeSong(plan, plan.song.writing ?? seed, form, change) : null;
  const progs = writing ? writing.progs : {};
  let colours = null;
  if (!writing) {
    const scale = SCALE_NAMES[plan.state.scaleIdx];
    const options = progressionsFor(scale);
    const other = (...not) => {
      const left = options.filter(p => !not.includes(p));
      return pick(left.length ? left : options);
    };
    progs.verse  = pick(options);
    progs.chorus = r() < 0.7 ? other(progs.verse) : progs.verse;
    progs.pre    = r() < 0.5 ? progs.verse : other(progs.verse, progs.chorus);
    progs.bridge = other(progs.verse, progs.chorus);
    progs.main   = progs.chorus;
    progs.break  = r() < 0.6 ? progs.main : other(progs.main);
    progs.theme  = progs.verse;
    progs.drift  = other(progs.theme);
    colours = new Map(Object.values(progs).map(p => [p, p.map(() => r())]));
  }

  // Who plays in each kind of section, and the silence before a drop: drawn
  // for the whole form before any of it is cut, so a song keeps them at any
  // length. The same for every section of a kind: they're the same section.
  const recipes = {};
  for (const kind of kinds) recipes[kind] ??= RECIPES[kind](r);
  const gap = r() < 0.6 ? pick([1, 1, 2]) : 0;
  const drawn = Math.round(LENGTH[form][0] + r() * (LENGTH[form][1] - LENGTH[form][0]));
  const target = plan.song.length ?? drawn;
  const long = {};
  for (const kind of kinds) if (EDGES[kind]) long[kind] = r() * LONG_EDGE < 1;
  // How it ends (see ENDINGS). Its recipe and the rest were drawn with the outro
  // still there, so a song without one is otherwise the song it would have been.
  let ending = endingFor(seed, form, target);
  let outro = ending === 'outro' || ending === 'long';
  let struck = ending === 'button' || ending === 'stop';
  if (!outro) kinds.pop();
  else if (ending === 'long') long[kinds.at(-1)] = true;

  // Lengths, in bars. A song is exactly its length, as an export has it: the
  // lead-in before its first downbeat (see render.js), the sections, and the
  // last chord, held and rung out. The intro and outro first (see EDGES).
  // Then the rest: the kinds' bars scaled to fill the song at this tempo, each
  // snapped to the nearest phrase length that is a whole number of units:
  // four bars, or the progression if it runs longer (eight bars of two-bar
  // chords), so a section starts its chords from the top.
  const B    = meter.beats;
  const cb   = chordBeats(plan.state.chordBeats || 4);
  const unit = writing ? writtenUnit(progs, writing.scale, cb, B) : lcm(4 * cb, 4 * B) <= 8 * B ? lcm(4 * cb, 4 * B) : 4 * B;
  const spb  = 60 / plan.state.tempo;
  const bar  = B * spb;
  const hold = ending === 'stop' ? Math.ceil(B / 4)
    : Math.max(2, Math.min(Math.max(HOLD * B / 4, cb), Math.floor(target * HOLD_SHARE / spb)));
  const ring = Math.min(RING, Math.max(RING_LEAST, target * RING_SHARE));
  const room = target - LOOKAHEAD - hold * spb - ring; // seconds for the sections
  const nearest = (options, want) => options.reduce((a, n) => (Math.abs(Math.log(n / want)) < Math.abs(Math.log(a / want)) ? n : a));
  const barsOffered = writing && (unit / B) % 3 === 0 ? TWELVE_BARS : NICE_BARS;
  let fits = barsOffered.filter(n => (n * B) % unit === 0);
  if (!fits.length) fits = barsOffered;
  const snap = want => nearest(fits, want);
  const bars = {};
  for (const kind of kinds) {
    if (!EDGES[kind]) continue;
    const x     = long[kind] ? 2 : 1;
    const most  = EDGES[kind].most * x;
    const short = EDGE_BARS.filter(n => n * bar <= most);
    const want  = Math.min(most, Math.max(EDGE_LEAST, target * EDGES[kind].share * x)) / bar;
    const opts  = short.length ? short : EDGE_BARS.slice(0, 1);
    // The outro takes what's left at the end (below), so it starts short.
    bars[kind] = kind === kinds.at(-1) ? opts.findLast(n => n <= want) ?? opts[0] : nearest(opts, want);
  }
  const total = () => kinds.reduce((sum, k) => sum + bars[k], 0) * bar;
  const fill = f => { for (const k of kinds) if (!EDGES[k]) bars[k] = snap(KINDS[k].bars * f); };
  // A form too long for the song, even with every section at half its
  // length, loses sections (see CUTS).
  for (const [run, keep] of CUTS[form]) {
    for (;;) {
      fill(0.5);
      if (total() <= room || kinds.filter(k => k === run[0]).length <= keep) break;
      const i = kinds.findIndex((_, j) => run.every((k, n) => kinds[j + n] === k));
      if (i < 0) break;
      kinds.splice(i, run.length);
    }
  }
  // Everything as short as it will go to fit, all kinds scaled alike; then,
  // one kind at a time, the parts that carry a song longer, while it still
  // fits, up to three times their bars.
  const shortest = () => {
    let f = 2.5;
    do {
      fill(f);
      f -= 0.05;
    } while (f > 0.1 && total() > room);
  };
  shortest();
  // Still too long (a short song, a slow tempo): sections of half an
  // eight-bar progression; then a shorter outro, then a shorter intro, down
  // to a bar each; then only the intro, the hook and the outro.
  if (total() > room) {
    fits = writing ? ANY_BARS : NICE_BARS;
    shortest();
  }
  for (const k of [kinds.at(-1), kinds[0]]) {
    while (EDGES[k] && bars[k] > 1 && total() > room) bars[k] = EDGE_BARS[EDGE_BARS.indexOf(bars[k]) - 1];
  }
  // Still too long with its outro down to a bar: it has no room to wind down, and
  // ends on a button instead (an ambient piece, on the chord held).
  if (total() > room && outro) {
    kinds.pop();
    ending = form === 'ambient' || form === 'rise' ? 'held' : 'button';
    outro = false;
    struck = ending === 'button';
  }
  if (total() > room) {
    const hook = kinds.findLastIndex(k => KINDS[k].hook);
    kinds = kinds.filter((k, i) => EDGES[k] || i === hook);
    shortest();
  }
  for (let grew = true; grew;) {
    grew = false;
    for (const k of GROW) {
      if (!kinds.includes(k)) continue;
      const longer = fits.find(n => n > bars[k]);
      if (!longer || longer > KINDS[k].bars * 3) continue;
      const was = bars[k];
      bars[k] = longer;
      if (total() > room) bars[k] = was;
      else grew = true;
    }
  }
  // What's left, section by section, so the song comes out exactly its
  // length: a unit at a time onto the sections a song stretches -- its last
  // chorus or drop first, then the others it's about -- up to twice their
  // length, then past it, in turn; the bars still left, fewer than a unit, a
  // bar at a time onto the intro, up to its most (see EDGES and INTRO_SHARE) or
  // past it while it's no longer than the whole ending -- the outro, the last
  // chord held and its ring -- and otherwise onto the outro: a song takes its
  // time beginning rather than ending, unless it ends on a long outro, which
  // takes them all. A song with no outro holds its last chord up to a bar
  // longer instead, and past that its intro takes the rest: its sections can't,
  // a hook's line comes round in fours. Less than a bar goes onto the last
  // chord, held whole beats longer and ringing the rest (a stop rings up to
  // half a bar of it: it doesn't hold, and a stop given a bar to hold is a button).
  const lens = kinds.map(k => bars[k]);
  let left = Math.floor((room - total()) / bar + 1e-9);
  const lastHook = kinds.findLastIndex(k => KINDS[k].hook);
  const stretch = kinds.map((k, i) => i)
    .filter(i => GROW.includes(kinds[i]))
    .sort((a, b) => (b === lastHook) - (a === lastHook) || GROW.indexOf(kinds[a]) - GROW.indexOf(kinds[b]) || b - a);
  for (let grew = true; grew;) {
    grew = false;
    for (const i of stretch) {
      if (left < unit / B || lens[i] + unit / B > 2 * bars[kinds[i]]) continue;
      lens[i] += unit / B;
      left -= unit / B;
      grew = true;
    }
  }
  for (let n = 0; stretch.length && left >= unit / B; n++) {
    lens[stretch[n % stretch.length]] += unit / B;
    left -= unit / B;
  }
  const introMost = Math.min(EDGES[kinds[0]].most * (long[kinds[0]] ? 2 : 1), Math.max(2 * bar, target * INTRO_SHARE));
  const endingSecs = last => lens[last] * bar + hold * spb + ring;
  let held = 0; // bars more on the last chord, with no outro to take them
  for (const last = lens.length - 1; left > 0; left--) {
    const intro = (lens[0] + 1) * bar;
    if (outro && ending === 'long') lens[last]++;
    else if (intro <= introMost || (outro && intro <= endingSecs(last))) lens[0]++;
    else if (outro) lens[last]++;
    else if (!held) held = 1; // its time stays in the spare, onto the hold below
    else lens[0]++;
  }
  if (ending === 'stop' && held) ending = 'button';
  const spare = Math.max(0, room - lens.reduce((a, n) => a + n, 0) * bar);
  let endBeats = hold + Math.floor(Math.max(0, spare - (ending === 'stop' ? bar / 2 : 0)) / spb + 1e-9);

  // A change of meter (see changeFor) is a few beats more than the 4/4 bars it
  // stands in for: a long bar's two, a bridge's own bars rounded up. They come off
  // the last chord's hold; where that hasn't them to give, off the intro or the
  // outro, a bar at a time; and with those down to a bar, the bridge rounds its
  // bars down, and the bars before a chorus are not lengthened. So a song with
  // one is its length too.
  const bridgeMeter = change?.kind === 'bridge' ? change.meter : null;
  let bridgeDown = false, longBar = change?.kind === 'long';
  const bridgeBars = n => Math.max(4, (bridgeDown ? Math.floor : Math.round)(n * B / bridgeMeter.beats / 4) * 4);
  const before = (kind, i) => kinds[i + 1] === 'chorus' && CHANGE_BEFORE.has(kind) && lens[i] >= 2;
  const extra = () => kinds.reduce((sum, kind, i) =>
    bridgeMeter && kind === 'bridge' ? sum + bridgeBars(lens[i]) * bridgeMeter.beats - lens[i] * B
      : longBar && before(kind, i) ? sum + 2 : sum, 0);
  while (endBeats - extra() < hold) {
    const last = lens.length - 1;
    if (lens[0] > 1) { lens[0]--; endBeats += B; }
    else if (outro && lens[last] > 1) { lens[last]--; endBeats += B; }
    else if (bridgeMeter && !bridgeDown) bridgeDown = true;
    else if (longBar) longBar = false;
    else break;
  }

  // A key change up for the last chorus, now and then.
  // Not for a song's only chorus: there's nothing to lift it from.
  let lift = form === 'song' && r() < 0.3 ? (r() < 0.75 ? 2 : 1) : 0;
  if (kinds.filter(k => k === 'chorus').length < 2) lift = 0;
  let lastChorus = kinds.lastIndexOf('chorus');
  // Composer 2 lifts a last drop too, and prepares a lift: the bar before it plays
  // the new key's dominant, so it arrives instead of just happening.
  if (writing && form === 'club' && kinds.filter(k => k === 'drop').length >= 2 && r() < 0.2) {
    lift = 2;
    lastChorus = kinds.lastIndexOf('drop');
  }
  // AURA's climbs to the next solfeggio tone, where that's a key change (see tones.js).
  if (writing && form === 'rise' && kinds.filter(k => k === 'drop').length >= 2 && seeded(hashSeed(seed, 'climb'))() < CLIMB_CHANCE) {
    lift = climbFrom(plan.state.rootMidi, plan.state.scaleIdx);
    lastChorus = kinds.lastIndexOf('drop');
  }

  const sections = [];
  const seen = {};
  let at = 0, shift = 0, barsSoFar = 0, changed = false;
  kinds.forEach((kind, i) => {
    const k = KINDS[kind];
    const next = kinds[i + 1];
    // A change of meter (see changeFor): a bridge in its own, as many bars of it as
    // come nearest the 4/4 bars it would have had, in fours; or two beats less or more
    // on the bar before a chorus, the 6/4 bar's last two holding its chord (extraFrom).
    let beats = lens[i] * B, own = null, extraFrom = null, bars = lens[i];
    if (change?.kind === 'bridge' && kind === 'bridge') {
      own = change.meter;
      bars = bridgeBars(lens[i]);
      beats = bars * own.beats;
      changed = true;
    } else if ((change?.kind === 'short' || longBar) && before(kind, i)) {
      if (change.kind === 'short') beats -= 2;
      else { extraFrom = at + beats; beats += 2; bars += 1; }
      changed = true;
    }
    if (i === lastChorus && lift) shift = lift;
    seen[kind] = (seen[kind] ?? 0) + 1;
    const final = kind === 'chorus' && i === lastChorus || kind === 'drop' && i === kinds.lastIndexOf('drop');
    sections.push({
      kind,
      label: k.label,
      n: seen[kind],
      start: at,
      beats,
      // A little more each time a chorus comes back.
      energy: k.energy.map(e => Math.min(1, e + (k.hook ? 0.03 * (seen[kind] - 1) : 0) + (final ? 0.02 : 0))),
      prog: progs[k.prog],
      colours: colours?.get(progs[k.prog]) ?? null,
      roles: recipes[kind],
      line: writing?.lineFor(kind, progs[k.prog]) ?? null,
      hookLine: writing && kind === 'build' ? writing.hookLine(progs[k.prog]) : null,
      counter: writing && k.hook ? writing.counter(progs[k.prog]) : null,
      final,
      turn: writing && lift && i === lastChorus - 1 ? `@${(lift + 7) % 12}^D7` : null,
      hook: !!k.hook,
      shift,
      // Transitions
      fill:     (!!next || struck) && form !== 'ambient',             // drum fill on the last bar
      gap:      kind === 'build' && next === 'drop' ? gap : 0,        // silence before the drop
      swell:    ((next === 'chorus' || next === 'swell') && kind !== 'chorus') || (form === 'rise' && next === 'groove'),
      impact:   kind === 'drop' || (kind === 'chorus' && final),
      downlift: kind === 'breakdown',
      crash:    kind === 'chorus' || kind === 'drop' || kind === 'swell',
      meter:    own,        // its own meter, or null for the song's
      bar0:     barsSoFar,  // the bars before it
      extraFrom,
    });
    at += beats;
    barsSoFar += bars;
  });

  // A fill lands on a crash.
  for (let i = 1; i < sections.length; i++) sections[i].crash ||= sections[i - 1].fill;

  // The end: the tonic, held (or struck: see ENDINGS). A change of meter's beats
  // come off its hold, as far as they can, so the song is still its length.
  const endHeld = Math.max(hold, endBeats - (at - lens.reduce((a, n) => a + n, 0) * B));
  const close = struck ? 'button' : 'end';
  sections.push({
    kind: 'end', label: KINDS[close].label, n: 1, start: at, beats: changed ? endHeld : endBeats, meter: null, bar0: barsSoFar, extraFrom: null,
    energy: KINDS[close].energy, prog: writing ? [lastTonic(progs.main)] : [0], colours: writing ? null : [1], roles: RECIPES[close](r), hook: false, shift,
    line: null, hookLine: null, counter: null, turn: null,
    fill: false, gap: 0, swell: false, impact: false, downlift: false, crash: struck,
  });
  at += changed ? endHeld : endBeats;

  // Exactly its length, unless even its shortest form is longer.
  const seconds = Math.max(target, LOOKAHEAD + at * spb + ring);
  const song = { seed, form, ending, sections, end: at, tempo: plan.state.tempo, target, seconds,
    ring: seconds - LOOKAHEAD - at * spb, meter, change: changed ? change : null };
  arrange(song, plan, roleOf);
  return song;
}

// The tonic, for the last chord: in the colour the song has given it, if it has.
function lastTonic(prog) {
  const t = prog.find(x => /^1(\^|\*|\/|$)/.test(x));
  return t ? t.split(/[*/]/)[0].replace('^sus4', '') : '1';
}

// Who plays a section's lines (composer 2): the kit's best carrier has the line, and
// plays in any section that has one, whatever the recipe says, since a hook only
// works if it's heard. A build that teases has the hook itself, through the filter.
// In a hook section the next carrier, if there is one, plays under it: a counter-
// melody, or the hook a third below on the last chorus or drop. Long ringing voices
// take a busy line's bones rather than running its notes together.
const busy = (line, B) => line.notes.length / (line.beats / B) > 4;

function assignLines(s, build, carriers, voices, B) {
  s.lines = {};
  const line = build?.tease ? s.hookLine : s.line;
  const [first, second] = carriers;
  if (!line || !first) return;
  const add = name => { if (!voices.includes(name)) voices.push(name); };
  const give = (name, l) => { s.lines[name] = isAir(name) && busy(l, B) ? thinned(l) : l; add(name); };
  give(first, line);
  if (s.counter && second) give(second, s.final ? harmonised(line) : s.counter);
}

// Voices that can say what the chord is, for a section that would have nothing else
// (see arrange).
const CHORD_VOICES = new Set(['rhodes', 'stab', 'guitar', 'pluck', 'harp', 'arpeggio', 'piano', 'epiano', 'chiparp', 'rockgtr']);

// Which instruments play in each section: the recipe's count of each role,
// taken from the plan's instruments in an order fixed for the song, and how
// its builds build (see BUILDS). Kept apart from composing so a change of
// instruments mid-song (Edit mode) rearranges the same song.
export function arrange(song, plan, roleOf) {
  withMeter(song.meter ?? FOUR, () => arrangeIn(song, plan, roleOf, song.meter ?? FOUR));
}

function arrangeIn(song, plan, roleOf, meter) {
  const build = buildFor(song, plan);
  const B = meter.beats;
  const cb = chordBeats(plan.state.chordBeats || 4);
  const r = seeded(hashSeed(song.seed, 'parts'));
  const names = [...plan.voices.filter(n => n !== 'drums')].sort();
  // Shuffle, then a stable order per role: "the first motion voice" is the
  // same voice all song.
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  const byRole = { bed: [], motion: [], lead: [], air: [] };
  for (const n of names) (byRole[roleOf(n)] ?? byRole.motion).push(n);
  const hasDrums = plan.voices.includes('drums'), hasBass = !!plan.bassStyle;
  const carriers = plan.state.composer >= 2 ? carriersIn(names, plan.state.language) : null;

  for (const s of song.sections) {
    const b = s.kind === 'build' ? build : null;
    s.build = b;
    // The held chord starts on a chord change HOLD_BARS or so before the end.
    s.holdFrom = b?.hold != null ? s.start + cb * Math.max(1, Math.floor((s.beats - B * HOLD_BARS) / cb)) : null; // builds: never a section of its own meter
    if (s.holdFrom >= s.start + s.beats) s.holdFrom = null;
    // The bar before a lifted key plays its dominant, in place of any held chord.
    const sB = (s.meter ?? meter).beats;
    // Its last bar's first beat (a short or long last bar is a bar of its own).
    s.turnFrom = s.turn && s.beats > sB ? s.start + Math.floor((s.beats - 1e-9) / sB) * sB : null;
    const roles = b ? { ...s.roles, lead: b.tease ? 1 : 0, bass: b.bass || b.pedal, drums: b.drums } : s.roles;
    const voices = [];
    const most = plan.state.composer >= 2 ? producedAs(plan.state.language, plan.state.tempo)?.most : null; // see production.js
    for (const role of ['bed', 'motion', 'lead', 'air']) voices.push(...byRole[role].slice(0, Math.min(roles[role], most?.[role] ?? 9)));
    if (carriers) withMeter(s.meter ?? meter, () => assignLines(s, b, carriers, voices, sB));
    const drums = hasDrums && roles.drums ? roles.drums : null;
    let bass = hasBass && roles.bass;
    // A tune alone, with no drums, bass or chords under it, is a tune with nothing to say
    // what it means: a breakdown of solo marimba, with a Rhodes sitting unused in the kit.
    // Composer 4 brings in the kit's chords, if it has any.
    if (plan.state.composer >= 4 && s.lines && Object.keys(s.lines).length && !drums && !bass) {
      const says = v => byRole.bed.includes(v) || (CHORD_VOICES.has(v) && !(v in s.lines));
      if (!voices.some(says)) {
        const chords = byRole.bed.find(v => v !== 'drone') ?? byRole.motion.find(says);
        if (chords) voices.push(chords);
      }
    }
    // Never an empty section: fall back to the first voice there is, in
    // order of what sounds most like the music on its own.
    if (!voices.length && !drums && !bass) {
      const first = byRole.bed[0] ?? byRole.motion[0] ?? byRole.lead[0] ?? byRole.air[0];
      if (first) voices.push(first);
      else bass = hasBass;
    }
    s.voices = drums ? ['drums', ...voices] : voices;
    s.drums  = drums;
    s.bass   = bass;
  }
}

// ─── The song playing now ─────────────────────────────────────────────────────
// Set by the scheduler; read by the conductor, the drums, the effects and the
// display. Beat 0 is the song's first downbeat.
export const song = {
  current: null,
  base:    null, // the song's own feel and key, before a section varies them
  // The section sounding at beat `b`, or null outside the song.
  sectionAt(b) {
    const s = this.current;
    if (!s || b < 0 || b >= s.end) return null;
    let lo = 0, hi = s.sections.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (s.sections[mid].start <= b + 1e-9) lo = mid; else hi = mid - 1;
    }
    return s.sections[lo];
  },
  // The section's energy at beat `b`, from its start value to its end value.
  energyAt(sec, b) {
    const x = Math.min(1, Math.max(0, (b - sec.start) / sec.beats));
    return sec.energy[0] + (sec.energy[1] - sec.energy[0]) * x;
  },
};

// What's playing now (see meter.js): set by the conductor at each section of a song
// that changes meter (song.current.now); the song's own meter, counted from beat 0,
// otherwise.
meterSource(() => song.current?.now?.meter ?? song.current?.meter);
gridSource(() => song.current?.now?.grid ?? null);

// A song's whole length, as an export has it: from the lead-in before its
// first downbeat to the end of its last chord's ring.
export const songSeconds = s => s.seconds;
