// ─── Share links ──────────────────────────────────────────────────────────────
// The configuration behind SHARE's `#c=…` hash, and the arrangement it describes.
// Kept apart from main.js, which owns the UI, so it can be used without one: the
// export renderer (render.js) exposes planFromShare for pages that embed it, such
// as Chromaforge's ad builder, which renders a pasted link into its videos.
import { state, ROOT_BASE_MIDI, RHYTHMS, pick } from './state.js';
import { ROOMS } from './audio/context.js';
import { LANGUAGE_NAMES } from './audio/language.js';
import { ODD_METERS } from './audio/meter.js';
import { parseChord } from './audio/chords.js';

// Canonical instrument order for the share-link bitmask. Spelled out rather
// than derived from the display lists in main.js, so reordering the UI can never
// silently remap old links. Only ever append.
export const ALL_INST_KEYS = [
  'bass:sub','bass:plucked','bass:walking','bass:synth','bass:rumble',
  'drums:minimal','drums:four_four','drums:jungle','drums:shuffle','drums:trap',
  'drums:ghost','drums:halftime','drums:breakbeat','drums:bossanova',
  'pad','melody','texture','pluck','bell','arpeggio','mallet','drone','flute','choir',
  'strings','rhodes','organ','glass','harp','brass','vibraphone','clavinet','sitar','kalimba',
  // added with the expanded drum machine
  'drums:house','drums:funk','drums:boombap','drums:garage','drums:swing','drums:brushes',
  'drums:reggae','drums:dembow','drums:afro','drums:cinematic',
  'supersaw',
  // the 80s instruments
  'drums:synthwave','drums:outrun','juno','solina','synthbrass','monolead',
  // dance music
  'drums:deep_house','drums:techno','drums:trance','drums:big_room',
  'bass:deep','bass:acid','bass:rolling','stab','vox','sawpluck',
  // more dance music
  'drums:disco','drums:afro_house','drums:amapiano','drums:afrobeats','drums:dnb','drums:drill',
  'bass:disco','bass:808','bass:reese','bass:log','guitar',
  // twelve more genres
  'drums:onedrop','drums:steppers','drums:motown','drums:gospel','drums:tabla','drums:dubstep','drums:phonk','drums:hardstyle',
  'bass:wobble','bass:slap','piano','epiano','cowbell',
  'drums:newwave',
  // chiptune
  'drums:chip','bass:chip','chip','chiparp',
  // rock, pop-punk, hyperpop, vaporwave, and the 16-bit sounds
  'rockgtr','leadgtr','bass:fm','fmlead','drums:punk',
  'bowl',
];

// Binary pack: 20 fixed bytes, then the instrument tail if there is one
// [rootOffset(1), scale(1), tempo(1), density×100(1), brightness×100(1),
//  spaciousness×100(1), instBitmask bits 0–39 (5 bytes),
//  harmonyLock×100(1), chordBeats(1), instBitmask bits 40–47 (1 byte),
//  room index(1), instBitmask bits 48–55 (1 byte), instBitmask bits 56–63 (1 byte),
//  pump×100(1), sweep×100(1), instBitmask bits 64–71 (1 byte),
//  tail length n(1), instBitmask bits 72 and up (n bytes),
//  form(1): 1 = a song, 2 = a loop, seed(4, little-endian): the song's or loop's,
//  length(2, little-endian): the song's or loop's, in seconds,
//  composer(1): its number in the low three bits, the RHYTHM switch's place in
//  RHYTHMS in bits 4-5, and a given hook's meter (0 4/4, then ODD_METERS's order) in
//  bits 6-7 and, for the fourth and up, bit 3; language(1): its place in LANGUAGE_NAMES
//  in the low seven bits, and the rhythm's third bit (SHIFT and up) in the top one,
//  writing seed(4, little-endian): a song written from another's seed, if it is,
//  hook: a song given another's hook (see audio/transcribe.js), if it is: its length in
//  sixteenths(2, little-endian), its chord tokens' length(1) and text, its note count
//  (2, little-endian), then for each note, its distance from the last in sixteenths(1),
//  its length(1), its place in the scale + 64(1)]
// The first 72 instruments were fitted into spare bytes as they came. Everything
// after them goes in the tail, which grows with ALL_INST_KEYS, so appending a key
// needs no change here. While there are no more than 72 keys the tail is left
// out, so a link is the 20 bytes. A new field goes after the tail, at 21 + n,
// never in a fixed slot.
// Fields were appended over time; older 11-, 13-, 14-, 15-, 16- and 18-byte links
// still decode (missing fields fall back to current/default values, and a missing
// pump or sweep is none). A page from before the tail reads a link's first 72
// instruments and ignores the rest. The octave is not in the link.
// A song's link carries the tail's length byte even with no tail (n = 0), so
// its form, seed and length sit at 21 + n; a loop's link stops before them,
// and a page from before songs ignores them and plays the loop. A song's link
// from before lengths stops after the seed, and its song draws its own.
// A loop's link from before loops repeated (see audio/loop.js) stops before its form,
// or writes it as zero: it has no seed, and opens as a loop with a new one. A page
// from before then reads form 2 as no song, and plays the loop as loops played then.
// The composer is the last field. Composer 1 doesn't write it, so its links are
// byte for byte what they always were, and a link without one is composer 1's,
// which is how every link made before composer 2 keeps its song. A loop from
// composer 2 writes the form and song fields as zeros to reach it. A song that keeps
// A rhythm other than AUTO writes the composer byte too, even composer 1's; a link
// without one is AUTO, as every link was before the switch. A song that keeps
// another's chords and hook (see writeSong in audio/song.js) adds that song's seed,
// or the hook itself, in which case the seed is its own, to reach it.
const FIXED_INST_BITS = 72;
const TAIL_LEN = 20; // the tail's length byte; its bits start at TAIL_LEN + 1
const instByte = i => (i < 40 ? 6 + (i >> 3) : i < 48 ? 13 : i < 56 ? 15 : i < 64 ? 16
  : i < FIXED_INST_BITS ? 19 : TAIL_LEN + 1 + ((i - FIXED_INST_BITS) >> 3));

// `enabled` maps an ALL_INST_KEYS key to whether that instrument is on; the
// rest comes from `feel` (the fields of a plan's state). `song`, { seed,
// length } if given, makes it a song's link; `loop`, the same, a loop's.
export function encodeConfig(enabled, song = null, feel = state, loop = null) {
  const form = song ?? loop;
  const tail = Math.ceil(Math.max(0, ALL_INST_KEYS.length - FIXED_INST_BITS) / 8);
  const written = (feel.composer ?? 1) >= 2;
  const rhythm = Math.max(0, RHYTHMS.indexOf(feel.rhythm));
  const reaches = written || rhythm > 0; // the link goes as far as the composer byte
  const given = written && song?.hook ? hookBytes(song.hook) : [];
  const rewrites = written && (song?.writing != null || given.length > 0);
  const b = new Uint8Array(tail || form || reaches ? TAIL_LEN + 1 + tail + (rewrites ? 13 + given.length : reaches ? 9 : form ? 7 : 0) : TAIL_LEN);
  if (tail || form || reaches) b[TAIL_LEN] = tail;
  const at = TAIL_LEN + 1 + tail;
  if (form) {
    const view = new DataView(b.buffer);
    b[at] = song ? 1 : 2;
    view.setUint32(at + 1, form.seed >>> 0, true);
    view.setUint16(at + 5, form.length, true);
  }
  if (reaches) {
    const hookMeter = ODD_METERS.indexOf(song?.hook?.meter) + 1;
    const hm = written ? hookMeter : 0;
    b[at + 7] = (feel.composer ?? 1) | (hm >> 2) << 3 | (rhythm & 3) << 4 | (hm & 3) << 6;
    b[at + 8] = Math.max(0, LANGUAGE_NAMES.indexOf(feel.language)) | (rhythm >> 2) << 7;
  }
  if (rewrites) {
    new DataView(b.buffer).setUint32(at + 9, (song.writing ?? song.seed) >>> 0, true);
    b.set(given, at + 13);
  }
  b[0] = feel.rootMidi - ROOT_BASE_MIDI;
  b[1] = feel.scaleIdx;
  b[2] = feel.tempo;
  b[3] = Math.round(feel.density * 100);
  b[4] = Math.round(feel.brightness * 100);
  b[5] = Math.round(feel.spaciousness * 100);
  ALL_INST_KEYS.forEach((k, i) => {
    if (enabled[k]) b[instByte(i)] |= (1 << (i % 8));
  });
  b[11] = Math.round(feel.harmonyLock * 100);
  b[12] = feel.chordBeats;
  b[14] = Math.max(0, Object.keys(ROOMS).indexOf(feel.room));
  b[17] = Math.round(feel.pump * 100);
  b[18] = Math.round(feel.sweep * 100);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

const twoBytes = n => [n & 255, n >> 8];

function hookBytes({ beats, chords, notes }) {
  const text = chords.join(' ');
  const out = [...twoBytes(beats * 4), text.length, ...[...text].map(c => c.charCodeAt(0)), ...twoBytes(notes?.length ?? 0)];
  let was = 0;
  for (const [at, len, deg] of notes ?? []) {
    out.push(at - was, len, deg + 64);
    was = at;
  }
  return out;
}

// A hook that's been cut short or damaged would play as something else, or stop the song
// being written at all: it throws, and decodeConfig refuses the link.
function readHook(b, from, meter) {
  const sixteenths = b[from] | (b[from + 1] << 8), size = b[from + 2];
  let i = from + 3 + size;
  const chords = String.fromCharCode(...b.subarray(from + 3, i)).split(' ');
  chords.forEach(c => parseChord(c, 'major'));
  const count = b[i] | (b[i + 1] << 8);
  i += 2;
  if (!sixteenths || i + count * 3 > b.length) throw new Error('Bad hook');
  const notes = [];
  let at = 0;
  for (let k = 0; k < count; k++, i += 3) {
    at += b[i];
    notes.push([at, b[i + 1], b[i + 2] - 64]);
  }
  return { chords, beats: sixteenths / 4, notes: count ? notes : null, ...(meter ? { meter } : {}) };
}

const hookMeterOf = c => (c >> 6) | ((c >> 3) & 1) << 2;

export function decodeConfig(str) {
  try {
    const pad = str + '==='.slice(0, (4 - str.length % 4) % 4);
    const b   = Uint8Array.from(atob(pad.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    // Only the tail's own bytes: anything after it is another field.
    const tail = b[TAIL_LEN] ?? 0;
    const inLink = i => i < FIXED_INST_BITS || (i - FIXED_INST_BITS) >> 3 < tail;
    const at = TAIL_LEN + 1 + tail;
    const view = new DataView(b.buffer);
    const song = b[at] === 1 && b.length >= at + 5 ? {
      seed:   view.getUint32(at + 1, true),
      length: b.length >= at + 7 ? view.getUint16(at + 5, true) : undefined,
      ...(b.length >= at + 13 ? { writing: view.getUint32(at + 9, true) } : {}),
      ...(b.length > at + 13 ? { hook: readHook(b, at + 13, ODD_METERS[hookMeterOf(b[at + 7] ?? 0) - 1]) } : {}),
    } : undefined;
    const loop = b[at] === 2 && b.length >= at + 7
      ? { seed: view.getUint32(at + 1, true), length: view.getUint16(at + 5, true) } : undefined;
    return {
      r: ROOT_BASE_MIDI + (b[0] % 12), s: b[1], t: b[2],
      d: b[3] / 100, b: b[4] / 100, p: b[5] / 100,
      m: ALL_INST_KEYS.filter((_, i) => inLink(i) && b[instByte(i)] & (1 << (i % 8))),
      hl: b[11] !== undefined ? b[11] / 100 : undefined,
      cb: b[12] !== undefined ? b[12] : undefined,
      rm: b[14] !== undefined ? Object.keys(ROOMS)[b[14]] : undefined,
      pu: b[17] !== undefined ? b[17] / 100 : 0,
      sw: b[18] !== undefined ? b[18] / 100 : 0,
      song,
      loop,
      cv: (b[at + 7] ?? 1) & 7,
      rh: RHYTHMS[(((b[at + 7] ?? 0) >> 4) & 3) | ((b[at + 8] ?? 0) >> 7) << 2] ?? 'auto',
      lg: LANGUAGE_NAMES[(b[at + 8] ?? 0) & 127] ?? 'ANY',
    };
  } catch { return null; }
}

// The arrangement a decoded config describes, as plain data (see applyPlan) —
// the same plan Manual mode builds from its controls. Bass and drum styles are
// picked from the enabled ones, as Manual mode does. Simple voices come out in
// ALL_INST_KEYS order, which is also the order of main.js's SIMPLE_VOICES, so
// the leads take their turns in the same order. Fields an old link lacks fall
// back to the current state's.
export function planFromConfig(cfg) {
  const styles = prefix => cfg.m.filter(k => k.startsWith(prefix)).map(k => k.slice(prefix.length));
  const bassSubs = styles('bass:'), drumSubs = styles('drums:');
  const seed = cfg.song?.seed ?? cfg.loop?.seed;
  return {
    state: {
      tempo:        cfg.t,
      octaveShift:  state.octaveShift,
      rootMidi:     cfg.r,
      scaleIdx:     cfg.s,
      era:          0,
      density:      cfg.d,
      brightness:   cfg.b,
      spaciousness: cfg.p,
      harmonyLock:  cfg.hl ?? state.harmonyLock,
      chordBeats:   cfg.cb ?? state.chordBeats,
      room:         cfg.rm ?? state.room,
      pump:         cfg.pu,
      sweep:        cfg.sw,
      composer:     cfg.cv ?? 1,
      language:     cfg.lg ?? 'ANY',
      rhythm:       cfg.rh ?? 'auto',
    },
    // A song or a loop picks from several by its seed, as Edit mode does.
    bassStyle: !bassSubs.length ? null : seed !== undefined ? bassSubs[seed % bassSubs.length] : pick(bassSubs),
    drumStyle: !drumSubs.length ? null : seed !== undefined ? drumSubs[seed % drumSubs.length] : pick(drumSubs),
    voices: [
      ...(drumSubs.length ? ['drums'] : []),
      ...cfg.m.filter(k => !k.includes(':')),
    ],
    ...(cfg.song ? { song: { ...cfg.song } } : {}),
    ...(cfg.loop ? { loop: { ...cfg.loop } } : {}),
  };
}

// A song's or a loop's plan as a link: the plan's own instruments and feel; a song at
// `length` seconds, a loop at its own.
export function linkForPlan(plan, length) {
  const on = Object.fromEntries(plan.voices.filter(v => v !== 'drums').map(v => [v, true]));
  if (plan.bassStyle) on[`bass:${plan.bassStyle}`] = true;
  if (plan.drumStyle) on[`drums:${plan.drumStyle}`] = true;
  return plan.loop ? encodeConfig(on, null, plan.state, plan.loop) : encodeConfig(on, { ...plan.song, length }, plan.state);
}

// A whole share URL, a bare `#c=…` hash, or just the characters after `c=`.
export function planFromShare(link) {
  const m = /(?:^|[#&])c=([A-Za-z0-9_-]+)/.exec(link) || /^([A-Za-z0-9_-]{14,})$/.exec(link.trim());
  const cfg = m && decodeConfig(m[1]);
  return cfg ? planFromConfig(cfg) : null;
}
