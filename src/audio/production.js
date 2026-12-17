import { state } from '../state.js';
import { baseSeed, seeded, hashSeed } from '../random.js';

// ─── Production ───────────────────────────────────────────────────────────────
// How a genre's records are put together, past the notes and the sounds: how many parts
// play at once, what sits back, what moves, how it all breathes round the kick. Without
// it every part played all the time at one level and a drop's last bar was its first:
// each instrument could be right and the whole still be a wall. Set beside finished deep
// house records, that, and not any one sound, was what was missing.
//
// A genre that isn't here plays as it always has. One that is:
//   most    -- the most voices of each role a section plays (see song.js)
//   music   -- the level of everything else that plays notes, where the drums are the record
//   beds    -- the level of the held chords, which otherwise fill every gap
//   lowCut  -- how far up the voices' low cuts go, leaving the ground to the bass
//   echo    -- voices thrown into the echo, and how hard: few notes, the echo between them
//   breathe -- the pump's shape: { hold (seconds), back (of a beat) }; the echoes pump too
//   turn    -- the slow filter over everything but the drums and bass, through a phrase of
//              `bars`: closed `open` at its start, `shut` at its darkest (see sweep.js),
//              `at` of the way through
//   bass    -- how far up the basses that carry a record sit: the 808 and the reese
//   bite    -- dB of lift round 3 kHz for everything but the drums: the records with singers
//              and guitars have more there than a synth does
//   wash    -- the level of a bed of air under the chords, heard through that filter
// A list is a choice: each song or loop draws one, by its seed, and keeps it. A null in
// one is a song without.
// The slow filter's ways through a phrase.
const there = (bars, open, shut) => ({ bars, open, shut, at: 0.5 });  // down and back
const fade  = (bars, open, shut) => ({ bars, open, shut, at: 0.75 }); // a long fade to dark, and a rush back
const dawn  = (bars, open, shut) => ({ bars, open, shut, at: 0.3 });  // dark early, and a slow dawn

const PRODUCTION = {
  'DEEP HOUSE': {
    bite: 2.5,
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 0.42, lowCut: 1.7,
    echo: { stab: 0.7, rhodes: 0.5 },
    breathe: { hold: 0.06, back: 0.24 },
    turn: [there(16, 0.18, 0.68), fade(16, 0.15, 0.72), dawn(16, 0.2, 0.6), there(8, 0.22, 0.55)],
    wash: [0, 0.01, 0.016, 0.022],
  },
  // House: brighter and drier, the chords up front; half of it never touches a filter.
  HOUSE: {
    bite: 3,
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 0.45, lowCut: 1.5, music: 0.9,
    breathe: { hold: 0.04, back: 0.2 },
    turn: [null, null, there(16, 0.05, 0.45), dawn(16, 0.08, 0.5)],
    wash: [0, 0, 0.01],
  },
  // Afro house: the percussion is the tune; under it a kick, a long bass and not much else.
  'AFRO HOUSE': {
    most: { bed: 1, motion: 1, lead: 1, air: 1 },
    beds: 0.4, lowCut: 1.5, music: 0.75,
    echo: { stab: 0.6, rhodes: 0.4 },
    breathe: { hold: 0.06, back: 0.22 },
    turn: [there(16, 0.15, 0.55), fade(16, 0.15, 0.6), dawn(16, 0.18, 0.55)],
    wash: [0, 0.008, 0.014],
  },
  // Amapiano: no pump and no filter. Space, and the log drum in it.
  AMAPIANO: {
    bite: 3.5,
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 0.45, lowCut: 1.6, music: 0.85,
    echo: { rhodes: 0.25 },
  },
  // Nu-disco was most of the way there: a band, with its own sweep.
  'NU-DISCO': {
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 0.65, lowCut: 1.25,
    breathe: { hold: 0.03, back: 0.19 },
  },
  // UK garage: dry and quick, holes between the chords for the skips to be heard in.
  'UK GARAGE': {
    bite: 4.5,
    most: { bed: 1, motion: 1, lead: 1, air: 1 },
    beds: 0.42, lowCut: 1.6, music: 1,
    echo: { stab: 0.5, rhodes: 0.35 },
  },
  // Techno: the drums and the low end are the record; what plays notes sits behind them.
  TECHNO: {
    most: { bed: 1, motion: 1, lead: 1, air: 1 },
    beds: 0.3, lowCut: 1.5, music: 0.42,
    echo: { stab: 0.75 },
    breathe: { hold: 0.05, back: 0.22 },
    turn: [there(16, 0.12, 0.6), fade(16, 0.1, 0.65), dawn(16, 0.15, 0.6), there(32, 0.1, 0.7)],
    wash: [0, 0.012, 0.02],
  },
  // Melodic techno: the arpeggio opening over a whole phrase is the song.
  'MELODIC TECHNO': {
    most: { bed: 1, motion: 1, lead: 1, air: 1 },
    beds: 0.45, lowCut: 1.6, music: 0.75,
    echo: { stab: 0.6 },
    breathe: { hold: 0.07, back: 0.25 },
    turn: [dawn(16, 0.12, 0.65), dawn(32, 0.12, 0.7), there(16, 0.15, 0.6), fade(16, 0.12, 0.62)],
    wash: [0, 0.01, 0.018],
  },
  // Trance: big, and open: the swell after each kick is what keeps it from being a wall.
  TRANCE: {
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 0.6, lowCut: 1.6, music: 0.9,
    breathe: { hold: 0.05, back: 0.2 },
    turn: [null, null, dawn(16, 0, 0.4)],
    wash: [0, 0.01, 0.016],
  },

  // ─── Laid back ──────────────────────────────────────────────────────────────
  // No pump to speak of: the room between the parts does the breathing.
  'LO-FI': {
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 0.45, lowCut: 1.4, music: 0.95,
    turn: [null, null, there(8, 0.25, 0.5)],
    wash: [0, 0.004, 0.008],
  },
  'TRIP-HOP': {
    most: { bed: 1, motion: 1, lead: 1, air: 1 },
    beds: 0.45, lowCut: 1.5, music: 0.7,
    echo: { rhodes: 0.35, stab: 0.5 },
    turn: [null, there(8, 0.15, 0.5), fade(16, 0.12, 0.55)],
    wash: [0, 0.008, 0.014],
  },
  // Trap: the 808, the hats, and one bell between them.
  TRAP: {
    bite: 3,
    most: { bed: 1, motion: 1, lead: 1, air: 1 },
    beds: 0.6, lowCut: 1.6, music: 1, bass: 0.9,
    turn: [null, null, there(8, 0.1, 0.5)],
  },
  PHONK: {
    bite: 3,
    most: { bed: 1, motion: 1, lead: 1, air: 1 },
    beds: 0.5, lowCut: 1.5, music: 0.95, bass: 0.95,
    breathe: { hold: 0.03, back: 0.2 },
  },
  SOUL: { beds: 0.65, lowCut: 1.2 },
  REGGAETON: {
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 0.5, lowCut: 1.5, bass: 0.95,
    echo: { stab: 0.4 },
  },
  AFROBEATS: {
    bite: 3,
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 0.5, lowCut: 1.5, music: 0.9,
    echo: { stab: 0.4, rhodes: 0.25 },
  },
  VAPORWAVE: { bite: 3.5, beds: 0.5, lowCut: 1.6, wash: [0, 0.008] },

  // ─── Big and electronic ─────────────────────────────────────────────────────
  EDM: {
    bite: 3.5,
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 0.7, lowCut: 1.6, music: 0.9,
    breathe: { hold: 0.06, back: 0.22 },
    wash: [0, 0.01, 0.016],
  },
  'FUTURE BASS': {
    bite: 3.5,
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 1, lowCut: 2, music: 1.05,
    breathe: { hold: 0.04, back: 0.22 },
    wash: [0, 0.012],
  },
  // Synthwave: the machine's room is the sound; the pads only fill it.
  SYNTHWAVE: {
    bite: 3.5,
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 0.42, lowCut: 1.9, music: 0.95,
    breathe: { hold: 0.02, back: 0.2 },
    turn: [null, null, null, dawn(16, 0.02, 0.4)],
  },
  DUBSTEP: {
    bite: 3,
    most: { bed: 1, motion: 1, lead: 1, air: 1 },
    beds: 0.4, lowCut: 1.6, music: 0.75,
    echo: { stab: 0.7 },
  },
  // Liquid: the break and the sub up front, the chords rolling past behind.
  'LIQUID DNB': {
    bite: 4.5,
    most: { bed: 1, motion: 1, lead: 1, air: 1 },
    beds: 0.5, lowCut: 1.6, music: 0.85, bass: 1.2,
    echo: { rhodes: 0.35 },
    turn: [null, there(16, 0.1, 0.5), dawn(32, 0.08, 0.55)],
    wash: [0, 0.01, 0.016],
  },
  JUNGLE: {
    bite: 4,
    most: { bed: 1, motion: 1, lead: 1, air: 1 },
    beds: 0.45, lowCut: 1.6, music: 0.8, bass: 1.2,
    echo: { stab: 0.75 },
    turn: [null, there(16, 0.12, 0.55)],
  },
  HARDSTYLE: {
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 0.75, lowCut: 1.7, music: 0.9,
    breathe: { hold: 0.06, back: 0.2 },
  },
  // Hyperpop: loud and bright, and full of holes: the gaps are what make it jump.
  HYPERPOP: {
    bite: 4.5,
    most: { bed: 1, motion: 1, lead: 1, air: 1 },
    beds: 0.65, lowCut: 2, music: 1.1,
    breathe: { hold: 0.04, back: 0.22 },
  },
  CHIPTUNE: { beds: 0.7, lowCut: 1.4 },
  ELEC: {
    most: { bed: 1, motion: 2, lead: 1, air: 1 },
    beds: 0.6, lowCut: 1.5, music: 0.9,
    turn: [null, null, there(16, 0.05, 0.5), fade(8, 0.05, 0.45)],
  },

  // ─── Bands and acoustic ─────────────────────────────────────────────────────
  // Players in a room. Nothing pumps and nothing is filtered: what they get is their own
  // drummer (see kits.js), the chords a step back and the low notes left to the bass.
  'NEW WAVE':   { bite: 3, beds: 0.5, lowCut: 1.4 },
  ROCK:         { beds: 0.7, lowCut: 1.2 },
  'POP-PUNK':   { bite: 2.5, beds: 0.7, lowCut: 1.2 },
  FUNK:         { beds: 0.6, lowCut: 1.25 },
  JAZZ:         { beds: 0.7, lowCut: 1.1 },
  BLUES:        { bite: 2.5, beds: 0.65, lowCut: 1.15 },
  'BOSSA NOVA': { beds: 0.6, lowCut: 1.15 },
  REGGAE:       { beds: 0.65, lowCut: 1.4, echo: { stab: 0.7 } },
  'CITY POP':   { beds: 0.5, lowCut: 1.05 },
  GOSPEL:       { bite: 2.5, beds: 0.6, lowCut: 1.2 },
  FOLK:         { beds: 0.7, lowCut: 1.1 },
  ORCH:         { lowCut: 1 },
  EPIC:         { beds: 0.85, lowCut: 1.1 },
  // The quiet ones have no drums to make room for, most of the time: they're all bed.
  AMBIENT:      { lowCut: 1 },
  DARK:         { lowCut: 1 },
  DREAM:        { beds: 0.8, lowCut: 1.2, wash: [0.008, 0.014, 0.02] },
  RAGA:         { beds: 0.55, lowCut: 1 },
  ZEN:          { lowCut: 1 },
  AURA:         { beds: 0.85, lowCut: 1 },
  // AURA at a house tempo: deep house's record, with more of the beds left in it, since
  // half the song is them.
  'AURA RISING': {
    bite: 1.5,
    most: { bed: 2, motion: 2, lead: 1, air: 2 },
    beds: 0.6, lowCut: 1.5,
    echo: { stab: 0.7, rhodes: 0.5 },
    breathe: { hold: 0.06, back: 0.24 },
    turn: [there(16, 0.15, 0.55), dawn(16, 0.18, 0.55), dawn(32, 0.15, 0.6)],
    wash: [0.01, 0.016, 0.022],
  },
};

// AURA is made as two records, its slow songs and its fast ones (see its moods in genres.js).
const RISING_TEMPO = 105;
const recordOf = (language, tempo) => (language === 'AURA' && tempo >= RISING_TEMPO ? 'AURA RISING' : language);
export const producedAs = (language, tempo = state.tempo) => PRODUCTION[recordOf(language, tempo)] ?? null;

// The production of what's playing now, its choices drawn, or null.
let drawn = null, drawnFor = '';
export function production() {
  const record = recordOf(state.language, state.tempo), p = PRODUCTION[record];
  if (!p) return null;
  const key = `${record}|${baseSeed()}`;
  if (key !== drawnFor) {
    const r = seeded(hashSeed(baseSeed(), 'production', record));
    drawn = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Array.isArray(v) ? v[Math.floor(r() * v.length)] : v]));
    drawnFor = key;
  }
  return drawn;
}

// How closed the slow filter is `into` beats into a phrase `beats` long.
export function turned({ open, shut, at }, into, beats) {
  const x = into / beats - Math.floor(into / beats);
  const y = x < at ? x / at : (1 - x) / (1 - at);
  return open + (shut - open) * (0.5 - 0.5 * Math.cos(Math.PI * y));
}
