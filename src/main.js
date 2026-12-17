import { arrival } from './move.js'; // first: Orrery's old address sends visitors to its new one, with their library
import { state, START_DELAY, LOOKAHEAD, ROOT_BASE_MIDI, LATEST_COMPOSER, pick } from './state.js';
import { audio, ensureAudioRunning, audioStopped, setRoom, ROOMS, heardTime } from './audio/context.js';
import { everyTick } from './audio/ticker.js';
import {
  tick, applyPlan, startSession,
  bassVoice, padVoice, melodyVoice, textureVoice, pluckVoice,
  bellVoice, arpeggioVoice, malletVoice, droneVoice, fluteVoice,
  choirVoice, stringsVoice, rhodesVoice, organVoice, glassVoice,
  harpVoice, brassVoice, drumsVoice,
  vibraphoneVoice, clavinetVoice, sitarVoice, kalimbaVoice, supersawVoice,
  junoVoice, solinaVoice, synthbrassVoice, monoleadVoice,
  stabVoice, voxVoice, sawpluckVoice, guitarVoice,
  pianoVoice, epianoVoice, cowbellVoice, chipVoice, chiparpVoice,
  rockgtrVoice, leadgtrVoice, fmleadVoice, bowlVoice,
  activeVoices, changeLandsAt,
  songFor, shortestFor, songOver, resumeSession, setSongFeel, rearrangeSong, setSongLevels,
  loop, setLoop, setPlanVoices, loopPosition, queueLoop, holdLoop, loopDue, nextBar,
} from './audio/scheduler.js';
import { loopShape, lineOfLoop } from './audio/loop.js';
import { transport } from './audio/transport.js';
import { song, songSeconds, formFor, shortestSong } from './audio/song.js';
import { LANGUAGE_NAMES, voicesOf } from './audio/language.js';
import { isAir, carriersIn } from './audio/lines.js';
import { hookOfWritten, hookOfLine, hookSection, transcribe } from './audio/transcribe.js';
import { alike } from './audio/alike.js';
import { library } from './library.js';
import { cloud } from './sync.js';
import { GENRES, genreOfKit, moodOf } from './genres.js';
import { SOLFEGGIO, TONE_ROOTS, toneOf } from './audio/tones.js';
import { newSeed } from './random.js';
import { showPending, clearPending } from './pending.js';
import { encodeConfig, decodeConfig, planFromConfig, linkForPlan, ALL_INST_KEYS } from './share.js';
import { startAnimation } from './visuals/animate.js';
import { show, onHold } from './show.js';
import { seePlan } from './visuals/stars.js';
import { post } from './visuals/post.js';
import { mirrors, useSymmetry } from './visuals/mirrors.js';

// ─── Definitions ──────────────────────────────────────────────────────────────
const ROOT_NAMES   = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const SCALE_LABELS = ['AEOLIAN','DORIAN','PHRYGIAN','PENT MINOR','PENT MAJOR','LYDIAN','MIXOLYDIAN','MAJOR'];

const BASS_SUBTYPES  = ['sub','plucked','walking','synth','rumble','deep','acid','rolling','disco','808','reese','log','wobble','slap','chip','fm'];
const DRUMS_SUBTYPES = [
  'minimal','four_four','house','funk','boombap','breakbeat','jungle','garage','trap','halftime',
  'shuffle','swing','brushes','bossanova','reggae','dembow','afro','cinematic','ghost',
  'synthwave','outrun','deep_house','techno','trance','big_room',
  'disco','afro_house','amapiano','afrobeats','dnb','drill',
  'onedrop','steppers','motown','gospel','tabla','dubstep','phonk','hardstyle','newwave','chip','punk',
];
const BASS_LABELS    = {
  sub:'SUB', plucked:'PLUCK', walking:'WALK', synth:'SYNTH', rumble:'RUMBLE', deep:'DEEP', acid:'ACID', rolling:'ROLLING',
  disco:'DISCO', '808':'808', reese:'REESE', log:'LOG DRUM', wobble:'WOBBLE', slap:'SLAP', chip:'CHIP', fm:'FM',
};
const DRUMS_LABELS   = {
  minimal:'MINIMAL', four_four:'4/4', house:'HOUSE', funk:'FUNK', boombap:'BOOM BAP', breakbeat:'BREAK',
  jungle:'JUNGLE', garage:'2-STEP', trap:'TRAP', halftime:'HALF TIME', shuffle:'SHUFFLE', swing:'SWING',
  brushes:'BRUSHES', bossanova:'BOSSA', reggae:'REGGAE 12/8', dembow:'DEMBOW', afro:'AFRO 12/8',
  cinematic:'CINEMATIC', ghost:'GHOST', synthwave:'SYNTHWAVE', outrun:'OUTRUN',
  deep_house:'DEEP HOUSE', techno:'TECHNO', trance:'TRANCE', big_room:'BIG ROOM',
  disco:'DISCO', afro_house:'AFRO HOUSE', amapiano:'AMAPIANO', afrobeats:'AFROBEATS', dnb:'D&B', drill:'DRILL',
  onedrop:'ONE DROP', steppers:'STEPPERS', motown:'MOTOWN', gospel:'GOSPEL 12/8', tabla:'TABLA',
  dubstep:'DUBSTEP', phonk:'PHONK', hardstyle:'HARDSTYLE', newwave:'NEW WAVE', chip:'CHIP', punk:'PUNK',
};

const SIMPLE_VOICES = [
  { key:'pad',      voice:padVoice },
  { key:'melody',   voice:melodyVoice },
  { key:'texture',  voice:textureVoice },
  { key:'pluck',    voice:pluckVoice },
  { key:'bell',     voice:bellVoice },
  { key:'arpeggio', voice:arpeggioVoice },
  { key:'mallet',   voice:malletVoice },
  { key:'drone',    voice:droneVoice },
  { key:'flute',    voice:fluteVoice },
  { key:'choir',    voice:choirVoice },
  { key:'strings',  voice:stringsVoice },
  { key:'rhodes',     voice:rhodesVoice },
  { key:'organ',      voice:organVoice },
  { key:'glass',      voice:glassVoice },
  { key:'harp',       voice:harpVoice },
  { key:'brass',      voice:brassVoice },
  { key:'vibraphone', voice:vibraphoneVoice },
  { key:'clavinet',   voice:clavinetVoice },
  { key:'sitar',      voice:sitarVoice },
  { key:'kalimba',    voice:kalimbaVoice },
  { key:'supersaw',   voice:supersawVoice },
  { key:'juno',       voice:junoVoice },
  { key:'solina',     voice:solinaVoice },
  { key:'synthbrass', voice:synthbrassVoice, label:'SYNTH BRASS' },
  { key:'monolead',   voice:monoleadVoice,   label:'MONO LEAD' },
  // Same order as share.js's ALL_INST_KEYS, which a share link's voices follow.
  { key:'stab',       voice:stabVoice,       label:'CHORD STAB' },
  { key:'vox',        voice:voxVoice,        label:'VOCAL CHOP' },
  { key:'sawpluck',   voice:sawpluckVoice,   label:'SAW PLUCK' },
  { key:'guitar',     voice:guitarVoice,     label:'FUNK GUITAR' },
  { key:'piano',      voice:pianoVoice },
  { key:'epiano',     voice:epianoVoice,     label:'FM PIANO' },
  { key:'cowbell',    voice:cowbellVoice },
  { key:'chip',       voice:chipVoice,       label:'CHIP LEAD' },
  { key:'chiparp',    voice:chiparpVoice,    label:'CHIP ARP' },
  { key:'rockgtr',    voice:rockgtrVoice,    label:'ROCK GUITAR' },
  { key:'leadgtr',    voice:leadgtrVoice,    label:'LEAD GUITAR' },
  { key:'fmlead',     voice:fmleadVoice,     label:'FM LEAD' },
  { key:'bowl',       voice:bowlVoice,       label:'SINGING BOWL' },
];
const voiceLabel = ({ key, label }) => label ?? key.toUpperCase();
// A share link only carries the instruments listed in ALL_INST_KEYS, so one
// added here but not there would play but be left out of links.
{
  const unshared = [
    ...BASS_SUBTYPES.map(s => `bass:${s}`),
    ...DRUMS_SUBTYPES.map(s => `drums:${s}`),
    ...SIMPLE_VOICES.map(v => v.key),
  ].filter(k => !ALL_INST_KEYS.includes(k));
  if (unshared.length) console.warn('Instruments missing from ALL_INST_KEYS in share.js:', unshared);
}
// ─── UI refs ──────────────────────────────────────────────────────────────────
const startBtn        = document.getElementById('start-btn');
const nextBtn         = document.getElementById('next-btn');
const stateEl         = document.getElementById('state-line');
const infiniteUi      = document.getElementById('infinite-ui');
const manualUi        = document.getElementById('manual-ui');
const manualUiBody    = document.getElementById('manual-ui-body');
const manualUiFold    = document.getElementById('manual-ui-fold');
const panelHideBtn    = document.getElementById('panel-hide-btn');
const genreBtnsEl     = document.getElementById('genre-btns');
const rootSelect      = document.getElementById('manual-root');
const scaleSelect     = document.getElementById('manual-scale');
const bpmSlider       = document.getElementById('manual-bpm-slider');
const bpmValue        = document.getElementById('manual-bpm-value');
const octaveSlider    = document.getElementById('manual-octave-slider');
const octaveVal       = document.getElementById('manual-octave-val');
const densitySlider   = document.getElementById('density-slider');
const densityVal      = document.getElementById('density-val');
const brightSlider    = document.getElementById('bright-slider');
const brightVal       = document.getElementById('bright-val');
const spaceSlider     = document.getElementById('space-slider');
const roomSelect      = document.getElementById('manual-room');
const spaceVal        = document.getElementById('space-val');
const harmonySlider   = document.getElementById('harmony-slider');
const harmonyVal      = document.getElementById('harmony-val');
const chordSlider     = document.getElementById('chord-slider');
const chordVal        = document.getElementById('chord-val');
const pumpSlider      = document.getElementById('pump-slider');
const pumpVal         = document.getElementById('pump-val');
const sweepSlider     = document.getElementById('sweep-slider');
const sweepVal        = document.getElementById('sweep-val');
const lengthInput     = document.getElementById('manual-length');
const lengthValue     = document.getElementById('manual-length-value');
const loopFitRow      = document.getElementById('loop-fit-row');
const loopFit         = document.getElementById('loop-fit');
const voiceGroups     = document.getElementById('voice-groups');
const clearInstrumentsBtn  = document.getElementById('clear-instruments-btn');
const genreRandomBtn       = document.getElementById('genre-random-btn');
const feelRandomBtn        = document.getElementById('feel-random-btn');
const kaleidoBtn           = document.getElementById('kaleido-btn');
const instrumentsRandomBtn = document.getElementById('instruments-random-btn');
const randomizeAllBtn      = document.getElementById('randomize-all-btn');
const genreSummary         = document.getElementById('genre-summary');
const genreHint            = document.getElementById('genre-hint');
const feelSummary          = document.getElementById('feel-summary');
const instrumentsSummary   = document.getElementById('instruments-summary');
const songSummary          = document.getElementById('song-summary');
const dockBtns             = document.querySelectorAll('.dock-btn[data-go]'); // LISTEN, LIBRARY, EDIT
const songExportBtn        = document.getElementById('song-export-btn');
const formBtns             = document.querySelectorAll('.form-btn');
const newSongBtn           = document.getElementById('new-song-btn');
const composerBtns         = document.querySelectorAll('.composer-btn');
const rhythmBtns           = document.querySelectorAll('.rhythm-btn');
const prevBtn              = document.getElementById('prev-btn');
const moreBtn              = document.getElementById('more-btn');
const songMenuEl           = document.getElementById('song-menu');
const songMenuTitle        = document.getElementById('song-menu-title');
const songMenuPlayers      = document.getElementById('song-menu-players');
const songMenuClose        = document.getElementById('song-menu-close');
const keepBtn              = document.getElementById('keep-btn');
const likeBtn              = document.getElementById('like-btn');
const songShareBtn         = document.getElementById('song-share-btn');
const libraryPage          = document.getElementById('library-page');
const libList              = document.getElementById('lib-list');
const libTabs              = document.querySelectorAll('#lib-tabs .kind-btn');
const libSearch            = document.getElementById('lib-search-input');
const libScrim             = document.getElementById('lib-scrim');
const accountBtn           = document.getElementById('account-btn');
const accountEl            = document.getElementById('account');
const accountHeading       = document.getElementById('account-heading');
const accountBody          = document.getElementById('account-body');
const accountClose         = document.getElementById('account-close');
const detailEl             = document.getElementById('lib-detail');
const detailTitle          = document.getElementById('detail-title');
const detailMeta           = document.getElementById('detail-meta');
const detailNameRow        = document.getElementById('detail-name-row');
const detailName           = document.getElementById('detail-name');
const detailPlay           = document.getElementById('detail-play');
const detailEdit           = document.getElementById('detail-edit');
const detailCopy           = document.getElementById('detail-link');
const detailKeep           = document.getElementById('detail-keep');
const detailClose          = document.getElementById('detail-close');
const stationBtns          = document.querySelectorAll('.station-btn');
const fromEl               = stateEl.querySelector('.np-from');
const repeatBtn            = document.getElementById('repeat-btn');
const songEditBtn          = document.getElementById('song-edit-btn');
const playerBar            = document.getElementById('player-bar');
const barProgress          = document.getElementById('bar-progress');
const barAbout             = document.getElementById('bar-about');
const barTitle             = document.getElementById('bar-title');
const barFrom              = document.getElementById('bar-from');
const barPrev              = document.getElementById('bar-prev');
const barPlay              = document.getElementById('bar-play');
const barNext              = document.getElementById('bar-next');
const editKeepBtn          = document.getElementById('edit-keep-btn');
const editShareBtn         = document.getElementById('edit-share-btn');
const editExportBtn        = document.getElementById('edit-export-btn');
const ownBackBtn           = document.getElementById('own-back-btn');
const libRepeatBtn         = document.getElementById('lib-repeat');

// ─── Enable state (all off by default) ───────────────────────────────────────
const manualEnabled = {};
BASS_SUBTYPES.forEach(s  => { manualEnabled[`bass:${s}`]  = false; });
DRUMS_SUBTYPES.forEach(s => { manualEnabled[`drums:${s}`] = false; });
SIMPLE_VOICES.forEach(({ key }) => { manualEnabled[key] = false; });

// ─── Playback state ───────────────────────────────────────────────────────────
// One player, and where the music comes from: SONGS or LOOPS (Infinite's engine,
// `infiniteKind`), the library's list (Infinite's engine, with a `playlist`), or
// EDIT (Edit's engine). `currentMode` is the engine; `view`, what's on screen
// (LISTEN, LIBRARY or EDIT), which never changes what plays.
let currentMode       = 'infinite';
let view              = 'listen';
let infiniteRunning   = false;
let infiniteTicks     = null;   // each holds the function that stops its ticks
let manualPlaying     = false;
let manualTicks       = null;
let paused            = false;  // playing, held where it is (one mode plays at a time)
let exporting         = false;
let exportId          = 0;      // incremented on each new export or cancellation
let exportBtn         = null;   // the button whose export is running
let exportNote        = '';     // what the line under the title says of an export under way
let infiniteKind      = localStorage.getItem('orrery.infinite') === 'songs' ? 'songs' : 'loops'; // (once 'eras': LOOPS)
let streamPlan        = null;   // the song or loop Infinite mode is being heard playing (or last played)
let manualForm        = 'loop'; // Edit mode: a LOOP of the arrangement, or a SONG made from it
let manualSongSeed    = newSeed();
let manualLoopSeed    = newSeed(); // the loop's, as the song's: the same loop until NEW LOOP
let manualWriting     = null;   // the seed of the song this one takes its chords and hook from, if any
let manualHook        = null;   // the chords and hook it's been given as notes, if any (see audio/transcribe.js)
let linked            = null; // the configuration the address bar's link describes (see forgetStaleLink)
// REPEAT: 'off', 'one' (this one again), or 'all' (the library's list, from the top).
// REPEAT 1 lasts the visit: kept, the next visit's SONGS would play one song for good.
let repeat            = localStorage.getItem('orrery.repeat') === 'all' ? 'all' : 'off';
// LENGTH, in seconds, kept for each form: a loop's export, a song's length.
let loopLength        = 10;
let songLength        = 180;

// ─── Populate selects ─────────────────────────────────────────────────────────
ROOT_NAMES.forEach((name, i) => {
  const o = document.createElement('option');
  o.value = i; o.textContent = name;
  rootSelect.appendChild(o);
});
SCALE_LABELS.forEach((label, i) => {
  const o = document.createElement('option');
  o.value = i; o.textContent = label;
  scaleSelect.appendChild(o);
});

Object.entries(ROOMS).forEach(([key, r]) => {
  const o = document.createElement('option');
  o.value = key; o.textContent = r.label;
  roomSelect.appendChild(o);
});

const pct = x => `${Math.round(x * 100)}%`;
const signed = x => (x >= 0 ? '+' : '') + x;

// Writes every FEEL control from `state`. All programmatic changes (genre,
// random, share link, carrying over from infinite) set `state` and call this,
// so the controls can't drift from what's playing.
function showFeel() {
  rootSelect.value       = state.rootMidi - ROOT_BASE_MIDI;
  scaleSelect.value      = state.scaleIdx;
  // A loop plays at the tempo that fits its bars into its length (see loop.js); the
  // slider keeps the tempo asked for.
  if (!(loop.current && state.tempo === loop.current.tempo)) bpmSlider.value = state.tempo;
  bpmValue.textContent   = bpmSlider.value;
  octaveSlider.value     = state.octaveShift;
  octaveVal.textContent  = signed(state.octaveShift);
  densitySlider.value    = state.density;
  densityVal.textContent = pct(state.density);
  brightSlider.value     = state.brightness;
  brightVal.textContent  = pct(state.brightness);
  spaceSlider.value      = state.spaciousness;
  spaceVal.textContent   = pct(state.spaciousness);
  harmonySlider.value    = state.harmonyLock;
  harmonyVal.textContent = pct(state.harmonyLock);
  chordSlider.value      = state.chordBeats;
  chordVal.textContent   = state.chordBeats;
  pumpSlider.value       = state.pump;
  pumpVal.textContent    = pct(state.pump);
  sweepSlider.value      = state.sweep;
  sweepVal.textContent   = pct(state.sweep);
  roomSelect.value       = state.room;
  showComposer();
  showRhythm();
  refreshSummaries();
}

function showGenre() {
  const genre = activeGenre?.name ?? 'CUSTOM';
  genreSummary.textContent = keepingHook() ? `${genre} · SAME HOOK` : genre;
  genreHint.hidden = !keepingHook();
}

// ORIGINAL / LATEST: which composer writes the notes (see `state.composer`).
function showComposer() {
  composerBtns.forEach(b => {
    const on = (b.dataset.composer === 'new') === (state.composer >= 2);
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

// AUTO / PLAIN / CROSS: how a song's rhythm is drawn (see RHYTHMS in state.js).
function showRhythm() {
  rhythmBtns.forEach(b => {
    const on = b.dataset.rhythm === state.rhythm;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
}

// Applies feel fields live; a room change crossfades into the new space.
function applyFeel(fields) {
  Object.assign(state, fields);
  if ('room' in fields && audio.started && !exporting) setRoom(state.room);
  showFeel();
  syncSongFeel();
}

// ─── Section summaries ────────────────────────────────────────────────────────
function enabledInstrumentLabels() {
  return [
    ...BASS_SUBTYPES.filter(s => manualEnabled[`bass:${s}`]).map(s => `${BASS_LABELS[s]} BASS`),
    ...DRUMS_SUBTYPES.filter(s => manualEnabled[`drums:${s}`]).map(s => `${DRUMS_LABELS[s]} DRUMS`),
    ...SIMPLE_VOICES.filter(({ key }) => manualEnabled[key]).map(voiceLabel),
  ];
}

function refreshSummaries() {
  feelSummary.textContent = [
    `${ROOT_NAMES[rootSelect.value]} ${SCALE_LABELS[scaleSelect.value]}`,
    `${bpmSlider.value} BPM`,
    `OCT ${octaveVal.textContent}`,
    roomSelect.selectedOptions[0]?.textContent ?? '',
    ...(state.pump > 0 ? [`PUMP ${Math.round(state.pump * 100)}%`] : []),
    ...(state.sweep > 0 ? [`SWEEP ${Math.round(state.sweep * 100)}%`] : []),
  ].join(' · ');
  instrumentsSummary.textContent = enabledInstrumentLabels().join(' · ') || 'NONE';
  showLength();
}

// Briefly lights up a section's summary, so a RANDOM on a collapsed section
// visibly lands.
function flashSection(id) {
  const el = document.getElementById(id);
  el.classList.add('flash');
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('flash')));
}

// ─── Genre buttons ────────────────────────────────────────────────────────────
// A genre button sets the genre's feel AND rolls its kit, so it sounds like
// the genre straight away. The genre stays "active" until a control is moved by
// hand; while it is, the FEEL and INSTRUMENTS randoms stay inside it.
let activeGenre = null;
const genreButtons = new Map(); // genre → its button

function setGenreHighlight(btn) {
  document.querySelectorAll('.genre-btn').forEach(b => b.classList.toggle('active', b === btn));
  activeGenre = btn ? [...genreButtons].find(([, b]) => b === btn)?.[0] ?? null : null;
  refreshSummaries();
}
function clearGenreHighlight() { setGenreHighlight(null); }

const round2 = x => Math.round(x * 100) / 100;
const between = ([lo, hi]) => lo + Math.floor(Math.random() * (hi - lo + 1));

// The genre's feel: exactly its preset, or (vary) somewhere inside it.
function genreFeel(g, vary) {
  const feel = {
    scaleIdx: g.scaleIdx, tempo: g.tempo, density: g.density, brightness: g.brightness,
    spaciousness: g.spaciousness, harmonyLock: g.harmony, chordBeats: g.chord, room: g.room,
    pump: g.pump ?? 0, sweep: g.sweep ?? 0, language: g.name,
  };
  // AURA's keys are the ones with a tone (see audio/tones.js): drawn, or the one it's in.
  const toned = g.name === SOLFEGGIO ? ROOT_BASE_MIDI + pick(TONE_ROOTS) : null;
  if (!vary) return toned === null || toneOf(state.rootMidi, g.scaleIdx) ? feel : { ...feel, rootMidi: toned };
  const nudge = (x, by) => round2(Math.min(0.95, Math.max(0.05, x + (Math.random() * 2 - 1) * by)));
  return {
    ...feel,
    rootMidi:     toned ?? ROOT_BASE_MIDI + Math.floor(Math.random() * 12),
    scaleIdx:     pick(g.scales),
    tempo:        between(g.bpm),
    density:      nudge(g.density, 0.1),
    brightness:   nudge(g.brightness, 0.12),
    spaciousness: nudge(g.spaciousness, 0.1),
  };
}

// The genre's kit, rolled: a drum style, a bass style, a voice from each core
// pool and a few extras. For composer 2 (`writes`), a kit with none of the voices
// that carry a hook in this genre gets one.
function rollKit(g, writes = state.composer >= 2) {
  const { drums, bass, cores, extra, extras } = g.kit;
  const keys = new Set();
  const d = pick(drums), b = pick(bass);
  if (d) keys.add(`drums:${d}`);
  if (b) keys.add(`bass:${b}`);
  for (const pool of cores) keys.add(pick(pool.filter(v => !keys.has(v))));
  extra.filter(v => !keys.has(v)).sort(() => Math.random() - 0.5).slice(0, between(extras)).forEach(v => keys.add(v));
  const carriers = voicesOf(g.name);
  const count = isAir(carriers[0]) ? carriers : carriers.filter(v => !isAir(v));
  if (writes && !count.some(v => keys.has(v))) keys.add(pick(count.slice(0, 2)));
  return keys;
}

// The genre's kit with guests: one or two of its extras swapped for voices from
// elsewhere, now and then its bass too. The drums stay, since they decide the
// song's form and meter, and so do the first core voice and the hook's carriers,
// so it's still recognisably the genre -- amapiano with a harp, techno with brass.
// Most guests come from another genre's kit (electronic-weighted, like the genres),
// some from every voice, so the ones in no kit (sitar) turn up too.
const ALL_VOICES = SIMPLE_VOICES.map(v => v.key);
// A genre can name the ones its guests come from: a rock guitar is no guest for AURA.
function guestVoice(g, keys) {
  const from = g.guests && pick(g.guests);
  const other = (from ? GENRES.find(x => x.name === from) : weightedGenre(g)).kit;
  const pool = g.guests || Math.random() < 0.75 ? [...other.cores.flat(), ...other.extra] : ALL_VOICES;
  const free = pool.filter(v => !keys.has(v));
  return free.length ? pick(free) : null;
}
function crossKit(g, writes = state.composer >= 2) {
  const keys = rollKit(g, writes);
  const keep = new Set([...keys].filter(k => k.includes(':')));
  const first = [...keys].find(k => !k.includes(':') && g.kit.cores[0].includes(k));
  if (first) keep.add(first);
  if (writes) for (const v of voicesOf(g.name).filter(v => !isAir(v)).slice(0, 2)) if (keys.has(v)) keep.add(v);
  const guests = Math.random() < 0.6 ? 1 : 2;
  for (let i = 0; i < guests; i++) {
    const out = [...keys].filter(k => !keep.has(k));
    const guest = guestVoice(g, keys);
    if (!guest) break;
    if (out.length) keys.delete(pick(out));
    keys.add(guest);
    keep.add(guest);
  }
  if (!g.guests && Math.random() < 0.25) {
    const bass = [...keys].find(k => k.startsWith('bass:'));
    const b = pick(weightedGenre(g).kit.bass);
    if (bass && b) { keys.delete(bass); keys.add(`bass:${b}`); }
  }
  return keys;
}

// A link keeps the composer that wrote it, so a song from an earlier NEW goes on
// playing as it was. Anything drawn afresh gets the latest.
function latestComposer() {
  if (state.composer >= 2) state.composer = LATEST_COMPOSER;
}

function applyGenre(g, { vary = false, keeping = {}, guests = false } = {}) {
  // The genre it's already in, pressed again for another kit, isn't another song: that
  // keeps its composer, and so its hook.
  if (g.name !== state.language) latestComposer();
  const mood = moodOf(g);
  applyFeel({ ...genreFeel(mood, vary), ...keeping });
  setInstruments(guests ? crossKit(mood) : rollKit(mood));
  setGenreHighlight(genreButtons.get(g));
}

// Once a song is a variation of another, a hook is what it's about: a genre keeps that,
// and changes everything else. A song with its hook written down by a seed has it taken
// down as notes, since the new genre's language would write another from that seed.
function keepingHook() {
  return manualForm === 'song' && state.composer >= 2 && (manualHook !== null || manualWriting !== null);
}

// What a kept hook was written for, which the randoms leave alone: its mode, whose
// notes it's made of, and its chord length, which times its chords against its notes.
function hookFeel() {
  if (!keepingHook()) return {};
  const { scaleIdx, chordBeats } = manualPlan().state;
  return { scaleIdx, chordBeats };
}

function remix(g) {
  const keeping = hookFeel();
  if (!manualHook?.notes) manualHook = hookOfWritten(songFor(manualPlan()));
  manualSongSeed = newSeed();
  manualWriting = null;
  latestComposer();
  applyGenre(g, { keeping });
  showLength();
}

// Electronic genres twice as likely as classic ones.
const GENRE_WEIGHT = g => (g.electronic ? 2 : 1);
function weightedGenre(except = null) {
  const not = [except].flat();
  const pool = GENRES.filter(g => !not.includes(g));
  let r = Math.random() * pool.reduce((s, g) => s + GENRE_WEIGHT(g), 0);
  for (const g of pool) if ((r -= GENRE_WEIGHT(g)) <= 0) return g;
  return pool[pool.length - 1];
}

// One list, A to Z: the electronic/classic split read as a ranking, and a genre's
// place in it was something to learn before finding it. (The random picks still
// weight electronic genres, see GENRE_WEIGHT.)
const GENRES_AZ = [...GENRES].sort((a, b) => a.name.localeCompare(b.name));
{
  const row = document.createElement('div');
  row.className = 'genre-row';
  for (const g of GENRES_AZ) {
    const btn = document.createElement('button');
    btn.className = 'genre-btn';
    btn.textContent = g.name;
    btn.addEventListener('click', () => {
      if (!keepingHook()) { applyGenre(g); return; }
      remix(g);
      replayManual();
    });
    genreButtons.set(g, btn);
    row.appendChild(btn);
  }
  genreBtnsEl.appendChild(row);
}

// ─── Randomize ────────────────────────────────────────────────────────────────
// A genre other than the one already selected.
function randomizeGenre() {
  const g = weightedGenre(activeGenre);
  if (keepingHook()) remix(g); else applyGenre(g);
  flashSection('section-genre');
  flashSection('section-instruments');
}

// Inside the active genre if there is one; otherwise anything at all.
function randomizeFeel() {
  if (activeGenre) {
    const { drumStyle } = manualPlan();
    applyFeel({ ...genreFeel(moodOf(activeGenre, { drums: drumStyle ?? null }), true), ...hookFeel() });
  } else {
    freeFeel();
  }
  flashSection('section-feel');
}

// A room as spacious as the feel, one size smaller when it's fast: a cathedral tail
// under 120 bpm sixteenths is mush.
const ROOM_ORDER = ['studio', 'room', 'hall', 'cathedral'];
function roomFor(spaciousness, tempo) {
  let i = spaciousness < 0.35 ? 0 : spaciousness < 0.6 ? 1 : spaciousness < 0.8 ? 2 : 3;
  if (tempo > 115) i = Math.max(0, i - 1);
  return ROOM_ORDER[i];
}

function freeFeel() {
  const tempo        = Math.floor(Math.random() * 91) + 50; // 50–140
  const spaciousness = round2(Math.random() * 0.8 + 0.1);
  applyFeel({
    rootMidi:     ROOT_BASE_MIDI + Math.floor(Math.random() * 12),
    scaleIdx:     Math.floor(Math.random() * SCALE_LABELS.length),
    tempo,
    octaveShift:  Math.floor(Math.random() * 3) - 1, // -1 to +1
    density:      round2(Math.random() * 0.8 + 0.1),
    brightness:   round2(Math.random() * 0.8 + 0.1),
    spaciousness,
    harmonyLock:  round2(Math.random() * 0.5 + 0.5), // 0.5–1.0, lean musical
    chordBeats:   pick([2, 3, 4, 4, 6, 8]),
    room:         roomFor(spaciousness, tempo),
    pump:         0,
    sweep:        0,
    language:     'ANY',
    ...hookFeel(),
  });
  clearGenreHighlight();
}

// The active genre's kit, or (with none) a genre's kit, electronic-weighted --
// a coherent set either way. The feel is left alone.
function randomizeInstruments() {
  const keep = activeGenre;
  setInstruments(rollKit(moodOf(activeGenre ?? weightedGenre(), { tempo: state.tempo })));
  if (keep) setGenreHighlight(genreButtons.get(keep));
  flashSection('section-instruments');
}

// Anything goes: the old free roll -- any feel, any 2–5 of every instrument.
// Kept as RANDOMIZE ALL's rare wildcard, for the combinations no genre makes.
function freeInstruments() {
  const keys = new Set();
  if (Math.random() < 0.6) keys.add(`bass:${pick(BASS_SUBTYPES)}`);
  if (Math.random() < 0.6) keys.add(`drums:${pick(DRUMS_SUBTYPES)}`);
  const pool = SIMPLE_VOICES.map(v => v.key).sort(() => Math.random() - 0.5);
  pool.slice(0, 2 + Math.floor(Math.random() * 4)).forEach(k => keys.add(k));
  setInstruments(keys);
}

// All of it, the song's seed with the rest: in SONG form, another song. Of the
// rolls, WILDCARD are anything at all, CROSSED a genre's kit with guests (crossKit),
// and the rest the genre's own kit.
const WILDCARD = 0.2;
const CROSSED  = 0.45;
function randomizeAll() {
  latestComposer();
  manualWriting = null;
  manualHook = null;
  const r = Math.random();
  if (r < WILDCARD) {
    freeFeel();
    freeInstruments();
  } else {
    applyGenre(weightedGenre(), { vary: true, guests: r < WILDCARD + CROSSED });
  }
  manualSongSeed = newSeed();
  manualLoopSeed = newSeed();
  if (manualForm === 'song') {
    songLength = drawnLength();
    lengthInput.value = songLength;
    flashSection('section-song');
  }
  showLength();
  flashSection('section-genre');
  flashSection('section-feel');
  flashSection('section-instruments');
}

// The length the song would draw for itself, as Infinite's songs do.
function drawnLength() {
  const plan = manualPlan(true);
  return songFor({ ...plan, song: { ...plan.song, length: undefined } }).target;
}

// While playing, each button shows how long until its change is heard. A
// change that makes another song plays it from the top, as NEW SONG does.
function pressed(btn, change, anotherSong = () => false) {
  btn.addEventListener('click', () => {
    if (anotherSong()) { change(); showPending(btn); replayManual(); return; }
    if (!manualPlaying || paused) { change(); showPending(btn); return; }
    const before = soundingVoices();
    change();
    if (!manualPlaying) { showPending(btn); return; } // left with no instruments
    // Tick now, so the voices that joined take their places on the grid from
    // the same moment changeLandsAt measures from.
    manualTick();
    showPending(btn, changeLandsAt(before, soundingVoices()));
  });
}
pressed(genreRandomBtn, randomizeGenre, keepingHook);
pressed(feelRandomBtn, randomizeFeel);
pressed(instrumentsRandomBtn, randomizeInstruments);
pressed(randomizeAllBtn, randomizeAll, () => manualForm === 'song');

// ─── Build instrument panel ───────────────────────────────────────────────────
const cbElements = {}; // key → <input> — needed for exclusive-group deselection

function makeCheckbox(key, label, exclusiveKeys = null) {
  const lbl = document.createElement('label');
  lbl.className = 'inst-toggle';
  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.checked = false;
  cb.addEventListener('change', () => {
    if (exclusiveKeys && cb.checked) {
      exclusiveKeys.forEach(k => {
        if (k !== key) { manualEnabled[k] = false; if (cbElements[k]) cbElements[k].checked = false; }
      });
    }
    manualEnabled[key] = cb.checked;
    instrumentsChanged();
  });
  cbElements[key] = cb;
  const span = document.createElement('span');
  span.className = 'inst-name';
  span.textContent = label;
  lbl.appendChild(cb);
  lbl.appendChild(span);
  return lbl;
}

// The panel is grouped for finding things: the drums by kind (the genre
// panel's two groups) and the voices by the part they play in an arrangement
// -- the roles a song's sections bring them in by. Display only: the summary,
// share links and the order a manual plan lists its voices in follow
// BASS_SUBTYPES, DRUMS_SUBTYPES and SIMPLE_VOICES, which are untouched.
const DRUM_GROUPS = [
  ['ELECTRONIC DRUMS', ['house','deep_house','disco','afro_house','amapiano','techno','trance','big_room','garage',
                        'breakbeat','jungle','dnb','dubstep','hardstyle','trap','drill','phonk','halftime','boombap','dembow','afrobeats','synthwave','outrun','newwave','chip']],
  ['CLASSIC DRUMS',    ['four_four','punk','funk','motown','shuffle','gospel','swing','brushes','bossanova','onedrop','steppers','reggae','afro','tabla','cinematic','minimal','ghost']],
];
const VOICE_GROUPS = [
  ['PADS & CHORDS', ['pad','strings','choir','organ','drone','supersaw','juno','solina','synthbrass']],
  ['LEADS',         ['melody','flute','brass','sitar','vibraphone','monolead','vox','cowbell','chip','fmlead','leadgtr']],
  ['RHYTHM',        ['arpeggio','chiparp','piano','rhodes','epiano','clavinet','harp','pluck','kalimba','mallet','stab','sawpluck','guitar','rockgtr']],
  ['AIR',           ['bell','bowl','glass','texture']],
];
// Anything added to the instrument lists but not to a group above still shows,
// at the end of the last group, rather than silently going missing.
function withStragglers(groups, all) {
  const placed = new Set(groups.flatMap(([, keys]) => keys));
  const left = all.filter(k => !placed.has(k));
  if (!left.length) return groups;
  console.warn('Ungrouped instruments:', left);
  return groups.map(([label, keys], i) => [label, i === groups.length - 1 ? [...keys, ...left] : keys]);
}

function makeGroup(groupLabel, toggles, layout = 'subtype-row') {
  const wrap = document.createElement('div');
  wrap.className = 'inst-group';
  const name = document.createElement('span');
  name.className = 'group-label';
  name.textContent = groupLabel;
  const row = document.createElement('div');
  row.className = layout;
  toggles.forEach(t => row.appendChild(t));
  wrap.append(name, row);
  return wrap;
}

// One drum style at a time, across both drum groups; any number of bass styles
// (a plan picks one of them).
const drumsKeys = DRUMS_SUBTYPES.map(s => `drums:${s}`);
voiceGroups.appendChild(makeGroup('BASS', BASS_SUBTYPES.map(s => makeCheckbox(`bass:${s}`, BASS_LABELS[s]))));
for (const [label, styles] of withStragglers(DRUM_GROUPS, DRUMS_SUBTYPES)) {
  voiceGroups.appendChild(makeGroup(label, styles.map(s => makeCheckbox(`drums:${s}`, DRUMS_LABELS[s], drumsKeys))));
}

const divider = document.createElement('div');
divider.className = 'voices-divider';
voiceGroups.appendChild(divider);

const voiceByKey = new Map(SIMPLE_VOICES.map(v => [v.key, v]));
for (const [label, keys] of withStragglers(VOICE_GROUPS, SIMPLE_VOICES.map(v => v.key))) {
  voiceGroups.appendChild(makeGroup(label, keys.map(k => makeCheckbox(k, voiceLabel(voiceByKey.get(k)))), 'inst-grid'));
}

// Replaces the whole instrument selection with `keys`.
function setInstruments(keys) {
  Object.keys(manualEnabled).forEach(k => {
    manualEnabled[k] = keys.has(k);
    if (cbElements[k]) cbElements[k].checked = keys.has(k);
  });
  instrumentsChanged();
}

// Live instrument changes swap the voices; removing the last one stops.
function instrumentsChanged() {
  if (manualPlaying) {
    if (Object.values(manualEnabled).some(v => v)) applyManualVoices();
    else stopManualPlayback();
  }
  updatePlayEnabled();
  refreshSummaries();
}

// ─── Play-enabled gate ────────────────────────────────────────────────────────
// Edit with no instruments has nothing to play.
const anyInstruments = () => Object.values(manualEnabled).some(v => v);
function updatePlayEnabled() {
  startBtn.disabled = barPlay.disabled = currentMode === 'manual' && !anyInstruments();
  songExportBtn.disabled = exporting && exportBtn !== songExportBtn;
}
updatePlayEnabled();

// ─── Live slider / select updates (take effect mid-playback) ─────────────────
// Each slider, the state it sets, and how its value reads beside it.
for (const [slider, out, key, show] of [
  [bpmSlider,     bpmValue,   'tempo',        String],
  [octaveSlider,  octaveVal,  'octaveShift',  signed],
  [densitySlider, densityVal, 'density',      pct],
  [brightSlider,  brightVal,  'brightness',   pct],
  [spaceSlider,   spaceVal,   'spaciousness', pct],
  [harmonySlider, harmonyVal, 'harmonyLock',  pct],
  [pumpSlider,    pumpVal,    'pump',         pct],
  [sweepSlider,   sweepVal,   'sweep',        pct],
  [chordSlider,   chordVal,   'chordBeats',   String],
]) {
  slider.addEventListener('input', () => {
    // A loop's tempo is the one that fits (see followLoop), never the slider's as it is.
    if (key === 'tempo' && loop.current) { out.textContent = show(parseFloat(slider.value)); followLoop(); return; }
    state[key] = parseFloat(slider.value);
    out.textContent = show(state[key]);
    clearGenreHighlight();
  });
}
lengthInput.addEventListener('input', () => {
  if (manualForm === 'song') songLength = parseInt(lengthInput.value, 10);
  else loopLength = parseInt(lengthInput.value, 10);
  showLength();
});
// A song of another length is another song: from the top, as NEW SONG.
lengthInput.addEventListener('change', () => { if (manualForm === 'song') replayManual(); });
rootSelect.addEventListener('change', () => {
  applyFeel({ rootMidi: ROOT_BASE_MIDI + parseInt(rootSelect.value, 10) });
  clearGenreHighlight();
});
scaleSelect.addEventListener('change', () => {
  applyFeel({ scaleIdx: parseInt(scaleSelect.value, 10) });
  clearGenreHighlight();
});
roomSelect.addEventListener('change', () => { applyFeel({ room: roomSelect.value }); clearGenreHighlight(); });

// EDIT shows what's playing. A stream's song comes across whole (see showSong), a
// loop as its link opens it, so it goes on unchanged if it becomes Edit's.
function syncManualFrom(plan) {
  if (!plan) return;
  if (plan.loop) applyConfig(decodeConfig(entryFor(plan).link));
  else showSong(plan);
}

// The state's settings, not its getters (rootBase), which can't be set back.
const settingsOf = s => Object.fromEntries(
  Object.entries(Object.getOwnPropertyDescriptors(s)).filter(([, d]) => 'value' in d).map(([k, d]) => [k, d.value]));

// The controls take the song's own feel; what plays keeps its section's (a lifted key,
// the energy), set only as each section starts. So the shared state comes through as
// it was, and what's heard doesn't change because it's being looked at.
function showStreamInEdit() {
  if (!streamPlan) return;
  const playing = settingsOf(state);
  syncManualFrom(streamPlan);
  Object.assign(state, playing);
  editFrom(streamEntry?.link);
}

// Which link Edit's settings are: the one they were opened from, until one of them
// changes. Written again from the settings, an older link, or one with several bass
// styles (a song plays one), comes out different, and KEEP, the library's row and the
// name would no longer know it. Checked against the settings, so any change at all,
// from anywhere, makes it the settings' own link.
let opened = null; // { link, as: the settings' link when it was opened }
function editFrom(link) { opened = link ? { link, as: shareConfig() } : null; }
function ownLink() {
  const now = shareConfig();
  return opened && opened.as === now ? opened.link : now;
}

// ── Your own ──
// What you make in EDIT goes in HEARD as it's played (library.made), and again as it's
// left for something else if it was changed since, so another source never takes it
// for good. The newest is the draft: EDIT offers the way back to it while it shows
// something else playing, and opens on it when nothing plays.
let ownChanged = false; // changed in EDIT since it last went in HEARD
const ownDraft = () => library.made[0] ?? null;
function rememberOwn() {
  ownChanged = false;
  if (currentMode !== 'manual' || !anyInstruments()) return;
  library.madeOne({ ...entryFor(manualSong()), link: ownLink() });
  if (view === 'library') renderLibrary();
}
// Back to it: whatever plays stops, it's Edit's, and it plays if the music was playing.
function backToOwn() {
  const draft = ownDraft();
  const cfg = draft && decodeConfig(draft.link);
  if (!cfg) return;
  const play = (infiniteRunning || infiniteStarting) && !paused;
  if (infiniteRunning) stopInfinite();
  playlist = null;
  listEnded = false;
  currentMode = 'manual';
  editBack.length = 0;
  applyConfig(cfg);
  editFrom(draft.link);
  ownChanged = false;
  updatePlayEnabled();
  showSource();
  if (play) startManual();
}
function showOwnBack() {
  const draft = ownDraft();
  const shown = view === 'edit' && currentMode === 'infinite' && !!draft && draft.link !== streamEntry?.link;
  ownBackBtn.hidden = !shown;
  if (shown) ownBackBtn.textContent = `BACK TO YOUR OWN · ${library.find(draft.link)?.name || draft.genre}`;
}
ownBackBtn.addEventListener('click', backToOwn);

// Changing anything in EDIT makes the music your own: what plays carries on, now
// Edit's, with the controls describing it (they already do, see showStreamInEdit). A
// song goes on from where it has got to, and still stops at its end; a loop goes round
// as it was, for good. Paused, it stays paused. Nothing playing, PLAY plays the settings.
function handOverToEdit() {
  if (currentMode === 'manual') return;
  playlist = null;
  listEnded = false;
  editBack.length = 0;
  // Mid-fade into another song, which hasn't started yet: it stops.
  if (switching) stopInfinite();
  if (infiniteRunning) {
    releaseInfinite();
    holdLoop();
    manualPlaying = true;
  }
  currentMode = 'manual';
  if (manualPlaying) {
    showManualPlaying(!paused);
    showNext(true);
    if (!paused) manualTicks = everyTick(manualEveryTick);
  }
  updatePlayEnabled();
  showSource();
}

// Changing anything in EDIT while it shows a stream's music makes it yours, before the
// change itself is made, so the change is heard as Edit's. Opening or closing a
// section, HIDE, or pressing what's already chosen, changes nothing.
function changes(e) {
  if (e.type !== 'click') return true; // a slider, a select, an instrument
  const b = e.target.closest('button');
  return !!b && !b.matches('.section-toggle, #panel-hide-btn, #edit-tools button, #own-back-btn') && !(b.matches('.kind-btn') && b.classList.contains('active'));
}
for (const type of ['input', 'change', 'click']) {
  manualUi.addEventListener(type, e => {
    if (!changes(e) || e.target.closest('#edit-tools, #own-back-btn')) return;
    if (currentMode === 'infinite') handOverToEdit();
    ownChanged = true;
  }, true);
}

// A song comes across whole -- its genre, its own feel (not a section's) and
// its seed -- so it can be played again, changed, or exported.
function showSong(plan) {
  manualSongSeed = plan.song.seed;
  manualWriting = plan.song.writing ?? null;
  manualHook = plan.song.hook ?? null;
  songLength = songFor(plan).target;
  applyFeel({ ...plan.state });
  setInstruments(new Set([
    ...(plan.bassStyle ? [`bass:${plan.bassStyle}`] : []),
    ...(plan.drumStyle ? [`drums:${plan.drumStyle}`] : []),
    ...plan.voices.filter(n => n !== 'drums'),
  ].filter(k => k in manualEnabled)));
  setGenreHighlight(genreButtons.get(GENRES.find(g => g.name === plan.genre)) ?? null);
  setForm('song');
}

// ─── Views and the dock ───────────────────────────────────────────────────────
// LISTEN, LIBRARY and EDIT are places: going to one never changes what plays. LISTEN
// is the player whole, over the scene; LIBRARY and EDIT each have it small, as a bar on
// the dock. They crossfade, each rising 16 px as it comes in and sinking as it goes.
function setView(v) {
  if (v === view) return;
  const was = view;
  view = v;
  if (was === 'listen') showSheet(null);
  if (was === 'library') leaveLibrary();
  if (v === 'library') enterLibrary();
  if (v === 'edit') enterEdit();
  showView();
}

// EDIT shows what plays, or what PLAY would play, and PLAY plays what it shows. While
// a stream or a list plays (or is starting), its settings, held there (see onceMore).
// With nothing playing: a link waiting, or the list's last, as your own; or else what
// you last made (see ownDraft); or, the first time, a roll of RANDOMIZE ALL.
let infiniteStarting = false;
function enterEdit() {
  if (currentMode === 'manual') return;
  if (infiniteRunning || infiniteStarting) { showStreamInEdit(); holdForEdit(); return; }
  const ready = playlist?.link ? planOf(playlist.entries[0]) : listEnded ? streamPlan : null;
  if (ready) { syncManualFrom(ready); editFrom(entryFor(ready).link); handOverToEdit(); return; }
  if (ownDraft()) { backToOwn(); return; }
  if (!anyInstruments()) randomizeAll();
  handOverToEdit();
}

function showView() {
  showOwnBack();
  infiniteUi.classList.toggle('away', view !== 'listen');
  manualUi.classList.toggle('shown', view === 'edit');
  libraryPage.classList.toggle('shown', view === 'library');
  playerBar.classList.toggle('shown', view !== 'listen');
  showDock();
  refreshPlayer();
}

function showDock() {
  dockBtns.forEach(b => {
    const on = b.dataset.go === view;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
}

dockBtns.forEach(b => b.addEventListener('click', () => setView(b.dataset.go)));

// HIDE folds Edit's settings away, to watch the scene (see #manual-ui-fold).
panelHideBtn.addEventListener('click', () => {
  const collapsed = manualUi.classList.toggle('collapsed');
  panelHideBtn.setAttribute('aria-expanded', String(!collapsed));
  manualUiFold.inert = collapsed;
});

// ─── Kaleidoscope ─────────────────────────────────────────────────────────────
// A view setting, the same in both modes and remembered between visits; share
// links describe the music, so they leave it out.
// The button goes round them: off, the kaleidoscope, and AUTO, a music video directed as
// the song plays (see visuals/auto.js, which is only loaded the first time it's on).
const VISUALS = ['off', 'on', 'auto'];
const VISUAL_NAMES = { off: 'OFF', on: 'KALEIDOSCOPE', auto: 'AUTO' };
const visualLabel = document.getElementById('visual-label');
let visual = null, autoView = null, labelTimer;
function setVisual(v) {
  visual = VISUALS.includes(v) ? v : 'off';
  post.kaleido = visual === 'on';
  if (visual === 'auto') autoView ??= import('./visuals/auto.js').then(m => m.auto);
  autoView?.then(a => a.set(visual === 'auto'))
    .catch(err => { console.error(err); autoView = null; if (visual === 'auto') setVisual('off'); });
  kaleidoBtn.classList.toggle('active', visual !== 'off');
  kaleidoBtn.classList.toggle('auto', visual === 'auto');
  kaleidoBtn.setAttribute('aria-pressed', String(visual !== 'off'));
  kaleidoBtn.setAttribute('aria-label', `Visuals: ${VISUAL_NAMES[visual].toLowerCase()}`);
  localStorage.setItem('orrery.kaleido', visual);
}
function nextVisual() {
  setVisual(VISUALS[(VISUALS.indexOf(visual) + 1) % VISUALS.length]);
  visualLabel.textContent = VISUAL_NAMES[visual];
  visualLabel.classList.add('shown');
  clearTimeout(labelTimer);
  labelTimer = setTimeout(() => visualLabel.classList.remove('shown'), 1400);
}
setVisual(localStorage.getItem('orrery.kaleido'));
// Held down, the scene alone (see show.js); pressed, the next of them.
onHold(kaleidoBtn, () => show.start(), nextVisual);

// ─── Keys ─────────────────────────────────────────────────────────────────────
// B toggles bloom, K goes round the visuals as the button does, F is the scene alone,
// full screen, M the 3D mirrors (no button: an extra), and 1–3 choose the mirrors' symmetry.
window.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, select, textarea')) return;
  const key = e.key.toLowerCase();
  if (key === 'b') post.bloom = !post.bloom;
  if (key === 'k' && !e.repeat) nextVisual();
  if (key === 'f' && !e.repeat) { if (show.on) show.stop(); else show.start(); }
  if (key === 'm') mirrors.on = !mirrors.on;
  if (mirrors.on && ['1', '2', '3'].includes(key)) useSymmetry(+key - 1);
});

// Space plays and pauses, as in any player. A control reached with Tab keeps
// Space for itself (that's how a keyboard presses it); one last clicked lets go
// of focus, or Space would press it again. A slider has no use for Space, and a
// select or a text field keeps it. (Not :focus-visible, which a key pressed on a
// clicked button turns on before this can ask.)
let tabbing = false;
window.addEventListener('pointerdown', () => { tabbing = false; }, true);
window.addEventListener('keydown', e => { if (e.key === 'Tab') tabbing = true; }, true);
window.addEventListener('keydown', e => {
  if (e.key !== ' ' || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  const t = e.target;
  if (t.closest?.('select, textarea, [contenteditable], input:not([type="range"], [type="checkbox"])')) return;
  if (t !== document.body && tabbing && t.type !== 'range') return;
  e.preventDefault();
  t.blur?.();
  startBtn.click();
});

// ─── Infinite mode ────────────────────────────────────────────────────────────
// Two ways to go on forever: ERAS, where everything -- key, tempo, instruments --
// changes every 38 seconds, and SONGS, one composed song after another, each
// from a genre's kit, with an intro, an outro and its sections in between
// (see src/audio/song.js).

// What's playing, in the words the controls use: a title, the key and tempo,
// where it has got to, and who's playing. Written every tick, so a line is
// only touched when it changes.
// For a song, the fourth line, who's playing, shows under MORE instead, below
// the title again (see #song-tools in index.html). Where it comes from is a line of
// its own, under the title (see showSource).
const nowPlaying = [...stateEl.children].filter(el => el !== fromEl);
function showNowPlaying(...lines) {
  nowPlaying.forEach((el, i) => {
    const text = lines[i] ?? '';
    if (el.textContent !== text) el.textContent = text;
  });
  for (const [el, text] of [[songMenuTitle, lines[0] ?? ''], [songMenuPlayers, lines[3] ?? '']]) {
    if (el.textContent !== text) el.textContent = text;
  }
}

// Before anything plays: what PLAY will play, and from how many genres.
function showIdle() {
  const on = GENRES.length - genresOff.size;
  const from = on === GENRES.length ? `FROM ALL ${on} GENRES` : `FROM ${on} OF ${GENRES.length} GENRES`;
  if (infiniteKind === 'songs') showNowPlaying('SONGS', 'ONE WHOLE SONG AFTER ANOTHER', from);
  else showNowPlaying('LOOPS', 'ONE SEAMLESS LOOP AFTER ANOTHER', from);
}

// A line of names, broken only between them: RUMBLE BASS never splits.
const nameLine = names => names.map(n => n.replace(/ /g, '\u00a0')).join(' · ');

// An instrument by the name its button has in Edit.
function partName(name, style) {
  if (name === 'bass')  return `${BASS_LABELS[style] ?? style} BASS`;
  if (name === 'drums') return `${DRUMS_LABELS[style] ?? style} DRUMS`;
  return voiceLabel(voiceByKey.get(name) ?? { key: name });
}

// The loop being heard (see heardLoop), from its plan: its name if you gave it one or its genre, its key, the tempo its
// bars are fitted to, its room, which time round it is and how far through, and who
// plays.
// The solfeggio tone an AURA song or loop is tuned to, or the two of one that climbs:
// '528 HZ', '396 → 417 HZ'. Null for anything else, or in a key without one.
// `s`: its song, if it's already composed.
const lifts = new WeakMap(); // plan → how far its song climbs
function toneText(plan, s = null) {
  const { language, rootMidi, scaleIdx } = plan.state;
  if (language !== SOLFEGGIO) return null;
  if (s || !lifts.has(plan)) lifts.set(plan, plan.song ? (s ?? songFor(plan)).sections.at(-1).shift : 0);
  const home = toneOf(rootMidi, scaleIdx), then = lifts.get(plan) ? toneOf(rootMidi, scaleIdx, lifts.get(plan)) : null;
  return home && `${home.hz}${then ? ` → ${then.hz}` : ''} HZ`;
}
const titleOfPlan = (plan, s) => [plan.genre, toneText(plan, s)].filter(Boolean).join(' · ');

function updateLoopDisplay() {
  const plan = streamPlan;
  if (!plan?.loop) return;
  showNowPlaying(...loopLines(plan, library.find(streamEntry?.link)?.name || titleOfPlan(plan), loopPosition(heardTime())));
}

// A loop's lines: `title`, its key, the tempo its bars are fitted to and its room,
// which time round it is and how far through (`p`, or its length if it isn't playing),
// and who plays.
function loopLines(plan, title, p) {
  const { rootMidi, scaleIdx, room } = plan.state;
  return [
    title,
    nameLine([`${ROOT_NAMES[rootMidi - ROOT_BASE_MIDI]} ${SCALE_LABELS[scaleIdx]}`, `${tempoText(loopShape(plan).tempo)} BPM`, ROOMS[room].label]),
    p ? `LOOP · ${p.pass > 1 ? `ROUND ${p.pass} · ` : ''}${clock(p.into)} / ${clock(p.seconds)}` : `LOOP · ${plan.loop.length}s`,
    nameLine(playersOf(plan)),
  ];
}
const playersOf = plan => [
  ...(plan.bassStyle ? [partName('bass', plan.bassStyle)] : []),
  ...plan.voices.map(n => n === 'drums' ? partName('drums', plan.drumStyle) : partName(n)),
];

const clock = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

// Where the song being heard is: its section, how far in, and who's playing.
// The clock counts what its length counts (see songSeconds): the lead-in, the
// beats, and then the last chord's ring, so it reaches the length as the ring ends.
function songPosition() {
  const s = song.current;
  if (!s) return null;
  const t = heardTime(), endAt = transport.timeAt(s.end);
  const b   = Math.min(s.end - 1e-6, Math.max(0, transport.beatAt(t)));
  const sec = song.sectionAt(b);
  const label = sec.n > 1 ? `${sec.label} ${sec.n}` : sec.label;
  const seconds = songSeconds(s);
  const into = Math.min(seconds, LOOKAHEAD + (t < endAt ? b * 60 / s.tempo : s.end * 60 / s.tempo + t - endAt));
  return { sec, label, into, seconds, at: clock(into), of: clock(seconds) };
}

// A song reaches the speakers the output's latency after it starts in the audio
// context (see heardTime), so for that long after a switch what's heard is still
// the last one -- ringing out, or fading. The display stays on it, counting on.
let outgoing = null; // { lines, label, seconds, into, from, until }
let songLines = null;

// Called just before the next song starts, then given `until`: when that one is heard.
function letSongGo() {
  const p = songPosition();
  outgoing = p && songLines && { lines: songLines, label: p.label.toUpperCase(), seconds: p.seconds, into: p.into, from: heardTime(), until: Infinity };
}

// Who plays in a section names the drums' level when it isn't the full kit:
// PULSE, LIGHT…
function updateSongDisplay() {
  if (outgoing && heardTime() < outgoing.until) {
    const { lines, label, seconds, into, from } = outgoing;
    showNowPlaying(lines[0], lines[1], `${label} · ${clock(Math.min(seconds, into + heardTime() - from))} / ${clock(seconds)}`, lines[3]);
    return;
  }
  outgoing = null;
  const p = songPosition();
  if (!p) return;
  songLines = linesOfSong(library.find(streamEntry?.link)?.name || titleOfPlan(streamPlan) + (streamEntry?.variation ? ' · VARIATION' : ''), p);
  showNowPlaying(...songLines);
}

// The song playing's lines, under `title`, where it has got to being `p` (see songPosition).
function linesOfSong(title, p) {
  const { sec } = p;
  const drums = () => partName('drums', drumsVoice.style) + (sec.drums && sec.drums !== 'full' ? ` (${sec.drums.toUpperCase()})` : '');
  const key = ROOT_NAMES[(song.base.rootMidi - ROOT_BASE_MIDI + sec.shift) % 12];
  return [
    title,
    nameLine([`${key} ${SCALE_LABELS[state.scaleIdx]}`, `${Math.round(state.tempo)} BPM`, ROOMS[state.room].label]),
    `${p.label.toUpperCase()} · ${p.at} / ${p.of}`,
    nameLine([...(sec.bass ? [partName('bass', bassVoice.style)] : []), ...sec.voices.map(n => n === 'drums' ? drums() : partName(n))]),
  ];
}

// Edit's music, or what PLAY would play: a name you gave it or its genre, then as a
// stream's. Not playing, a song says how long it is.
function updateEditDisplay() {
  const plan = manualSong();
  const p = manualPlaying && songPosition();
  const title = library.find(ownLink())?.name || titleOfPlan(plan, p ? song.current : null);
  if (p) { showNowPlaying(...linesOfSong(title, p)); return; }
  if (plan.loop) { showNowPlaying(...loopLines(plan, title, manualPlaying && loopPosition(heardTime()))); return; }
  showNowPlaying(title,
    nameLine([`${ROOT_NAMES[plan.state.rootMidi - ROOT_BASE_MIDI]} ${SCALE_LABELS[plan.state.scaleIdx]}`, `${plan.state.tempo} BPM`, ROOMS[plan.state.room].label]),
    `SONG · ${lengthValue.textContent}`,
    nameLine(playersOf(plan)));
}

// ─── Where it comes from ──────────────────────────────────────────────────────
// Under the title in LISTEN, and in the bar: SONGS, LOOPS, the library's list and
// where in it, or EDIT. SONGS or LOOPS is lit while it's that; before anything has
// played, it's the one PLAY plays.
function sourceText() {
  const from = sourceOnly();
  return exportNote ? `${from ? `${from} · ` : ''}${exportNote}` : from;
}
function sourceOnly() {
  if (currentMode === 'manual') return 'FROM EDIT · YOUR OWN';
  if (playlist?.link) return 'FROM A LINK';
  if (listEnded) return 'END OF THE LIST · PLAY STARTS IT AGAIN';
  if (playlist) {
    const i = playlist.entries.findIndex(e => e.link === streamEntry?.link);
    return `FROM LIBRARY · ${playlist.kind.toUpperCase()}${i < 0 ? '' : ` · ${i + 1} OF ${playlist.entries.length}`}`;
  }
  return infiniteRunning || streamPlan ? `FROM ${infiniteKind.toUpperCase()}` : '';
}

// Everything that follows from where the music comes from: the lights, the tools,
// what's shown.
function showSource() {
  // A link opened, once something else plays from the streams: it goes from the address
  // bar, or a reload would bring it back (Edit's own is forgotten as it changes, see
  // forgetStaleLink).
  if (linked !== null && currentMode === 'infinite' && !playlist?.link) {
    linked = null;
    history.replaceState(null, '', location.pathname + location.search);
  }
  stationBtns.forEach(b => {
    const on = currentMode === 'infinite' && !playlist && !listEnded && b.dataset.station === infiniteKind;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  showRepeat();
  updateKindUI();
  showKept();
  showOwnBack();
  refreshPlayer();
}

// The lines over the transport and the bar, now.
function refreshPlayer() {
  if (currentMode === 'manual') updateEditDisplay();
  else if (!infiniteRunning && !listEnded) showIdle();
  const from = sourceText();
  if (fromEl.textContent !== from) fromEl.textContent = from;
  updateBar(true);
}

// How far through what's playing is, 0 to 1.
function progress() {
  if (!infiniteRunning && !manualPlaying) return listEnded ? 1 : 0;
  const p = songPosition();
  if (p) return p.into / p.seconds;
  const l = loopPosition(heardTime());
  return l ? l.into / l.seconds : 0;
}

// The bar: its lines are LISTEN's, kept as they are written. Every tick asks; it's
// drawn ten times a second, or straight away when something changes.
let barDrawn = 0, barP = 0, markedPlaying = null;
function updateBar(now = false) {
  if (view === 'listen') return;
  const t = performance.now();
  if (!now && t - barDrawn < 100) return;
  barDrawn = t;
  const title = nowPlaying[0].textContent, from = fromEl.textContent || nowPlaying[1].textContent;
  if (barTitle.textContent !== title) barTitle.textContent = title;
  if (barFrom.textContent !== from) barFrom.textContent = from;
  const p = Math.max(0, Math.min(1, progress()));
  if (Math.abs(p - barP) > 0.001) {
    barProgress.style.transition = p < barP ? 'none' : ''; // back to the start: no sweep back
    barProgress.style.transform = `scaleX(${p})`;
    barP = p;
  }
  const playing = startBtn.classList.contains('playing');
  barPlay.classList.toggle('playing', playing);
  barPlay.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  // In EDIT, what plays stays put (see onceMore): NEW makes another there.
  barPrev.disabled = barNext.disabled = view === 'edit' || !nextBtn.classList.contains('shown');
  if (view === 'library') {
    const mark = playingMark();
    if (mark !== markedPlaying) { markedPlaying = mark; markPlaying(); }
  }
}
barPlay.addEventListener('click', () => startBtn.click());
barPrev.addEventListener('click', () => doPrev(barPrev));
barNext.addEventListener('click', () => doNext(barNext));
barAbout.addEventListener('click', () => setView('listen'));

function showNext(shown) {
  for (const [btn, on] of [[nextBtn, shown], [prevBtn, shown]]) {
    btn.classList.toggle('shown', on);
    btn.tabIndex = on ? 0 : -1;
    btn.setAttribute('aria-hidden', String(!on));
  }
  clearPending();
}

// PLAY or PAUSE, for whichever engine plays: LISTEN's and the bar's.
function showPlaying(on) {
  startBtn.textContent = on ? 'PAUSE' : 'PLAY';
  startBtn.classList.toggle('playing', on);
  updateBar(true);
}
const showInfinitePlaying = showPlaying;

// Infinite lets go: its ticks stop and its controls reset, and the music is
// left as it is, for a stop to silence or EDIT to take on (see handOverToEdit).
function releaseInfinite() {
  infiniteTicks?.();
  infiniteTicks    = null;
  infiniteRunning  = false;
  showNext(false);
  showInfinitePlaying(false);
  showSource();
}

function stopInfinite() {
  releaseInfinite();
  paused = false;
  muteAudio();
}

// A new song from a genre's kit and a varied feel. What keeps a playlist from
// sounding samey is partly what it just played: not one of the last few genres, if
// it can help it not the same mode as the last song, not a chord loop it has played
// lately, and above all not a hook close to one it has played lately (see alike.js). A
// few tries at that, then it takes the best it had.
const RECENT_GENRES = 4;
const RECENT_LOOPS  = 8;
const INFINITE_CROSSED = 0.35; // songs whose kit has guests from other genres (crossKit)
const recentGenres = [];
const recentLoops  = [];
const RECENT_HOOKS  = 24;
const heldBy = s => s.sections.find(x => x.hook)?.prog.join(' ') ?? '';

// A genre of those chosen, not one played lately (see above).
function freshGenre() {
  const allowed = GENRES.filter(x => !genresOff.has(x.name));
  const fresh = allowed.filter(x => !recentGenres.includes(x));
  const g = weightedGenre(GENRES.filter(x => !(fresh.length ? fresh
    : allowed.length > 1 ? allowed.filter(y => y !== recentGenres.at(-1)) : allowed).includes(x)));
  recentGenres.push(g);
  if (recentGenres.length > RECENT_GENRES) recentGenres.shift();
  return g;
}
const streamFeel = g => ({ octaveShift: 0, ...genreFeel(g, true), composer: LATEST_COMPOSER, rhythm: 'auto' });
const streamKit = () => (Math.random() < INFINITE_CROSSED ? crossKit : rollKit);

// The hooks of the last songs heard, or loops: read from their links, so they reach back
// past a reload, as the history does. Kept once read.
const hooksRead = new Map(); // link → hook, or null without one written down
const hookIn = plan => {
  const line = plan.loop ? lineOfLoop(plan) : null;
  return plan.loop ? line && hookOfLine(line, null) : hookOfWritten(songFor(plan));
};
function recentHooks(kind) {
  const links = historyOf(kind).slice(-RECENT_HOOKS).map(e => e.link);
  for (const link of hooksRead.keys()) if (!links.includes(link)) hooksRead.delete(link);
  for (const entry of historyOf(kind).slice(-RECENT_HOOKS)) {
    if (hooksRead.has(entry.link)) continue;
    const plan = planOf(entry);
    hooksRead.set(entry.link, plan && hookIn(plan));
  }
  return links.map(l => hooksRead.get(l)).filter(Boolean);
}

function composeInfiniteSong() {
  const g = freshGenre();
  const kit = streamKit();
  const heard = recentHooks('songs');
  const mood = moodOf(g);
  let plan = null, loop = '', least = Infinity;
  for (let tries = 0; tries < 8 && least > 0; tries++) {
    const p = planFromKeys(streamFeel(mood), kit(mood, true), newSeed());
    const held = heldBy(songFor(p)), hook = hookIn(p);
    const stale = (heard.some(h => alike(h, hook)) ? 4 : 0) + (recentLoops.includes(held) ? 2 : 0)
      + (p.state.scaleIdx === streamPlan?.state.scaleIdx ? 1 : 0);
    if (stale < least) { plan = p; loop = held; least = stale; }
  }
  recentLoops.push(loop);
  if (recentLoops.length > RECENT_LOOPS) recentLoops.shift();
  plan.genre = g.name;
  return plan;
}

// A loop for LOOPS: a genre's, as a song is, a length a picture or an ad might want,
// and played as its link plays it (see planOf), so what's kept is what was heard.
const LOOP_LENGTHS = [8, 10, 10, 12, 15, 16, 20]; // seconds
function composeInfiniteLoop() {
  const g = freshGenre();
  const mood = moodOf(g);
  const { song: { seed }, ...plan } = planFromKeys(streamFeel(mood), streamKit()(mood, true), newSeed());
  plan.loop = { seed, length: pick(LOOP_LENGTHS) };
  const heard = recentHooks('loops');
  for (let tries = 0; tries < 8 && heard.some(h => alike(h, hookIn(plan))); tries++) plan.loop.seed = newSeed();
  plan.genre = g.name;
  return planOf(entryFor(plan));
}
const composeInfinite = () => (infiniteKind === 'songs' ? composeInfiniteSong() : composeInfiniteLoop());

// MORE LIKE THIS: the same chords and the same hook (the writing seed, see writeSong
// in audio/song.js), in the same key and tempo, with new instruments and an arrangement
// of its own. Of a few kits rolled, the one furthest from this one, the hook's carrier
// changing above all, since that's the voice you'd notice. It has to keep the song's
// form, which decides what the hook is written over, and the drums decide the form: a
// roll whose drums would change it keeps this song's, and the rest of the roll.
function likeThis(plan, hook = plan.song.hook) {
  const g = moodOf(GENRES.find(x => x.name === plan.genre) ?? genreOfKit(plan), { tempo: plan.state.tempo });
  const carrierOf = p => carriersIn(p.voices, p.state.language)[0];
  const parts = p => new Set([...p.voices, p.bassStyle, p.drumStyle]);
  const was = parts(plan);
  let best = null, bestScore = -1;
  for (let tries = 0; g && tries < 16; tries++) {
    const p = planFromKeys(plan.state, rollKit(g, true), newSeed());
    if (formFor(p) !== formFor(plan)) {
      p.drumStyle = plan.drumStyle;
      p.voices = [...(plan.drumStyle ? ['drums'] : []), ...p.voices.filter(v => v !== 'drums')];
    }
    const score = [...parts(p)].filter(x => !was.has(x)).length + (carrierOf(p) !== carrierOf(plan) ? 3 : 0);
    if (score > bestScore) { best = p; bestScore = score; }
  }
  // No genre to roll from: the same players, arranged anew.
  best ??= { ...plan, song: { seed: newSeed() } };
  best.song.writing = plan.song.writing ?? plan.song.seed;
  if (hook) best.song.hook = hook;
  best.genre = plan.genre;
  return best;
}

// A song from before hooks were written down has its own read out of it first, and its
// variation is the latest composer's, in the language of its genre, given that hook.
async function moreLikeThis(plan) {
  if (plan.state.composer >= 2) return likeThis(plan);
  const language = LANGUAGE_NAMES.includes(plan.genre) ? plan.genre : 'ANY';
  return likeThis({ ...plan, state: { ...plan.state, composer: LATEST_COMPOSER, language } }, await hookOf(plan));
}


// ─── History ──────────────────────────────────────────────────────────────────
// LOOPS' and SONGS' are each a player's queue: PREV goes back through what it has
// played, NEXT forward through it again, and past the end there's a new one. They're
// the library's heard lists, so they reach back past a reload.
let streamEntry = null; // what's heard, as the library has it
const historyOf = kind => library.history(kind === 'songs' ? 'song' : 'loop');
const places = {        // where in each history what's playing is
  songs: historyOf('songs').length - 1,
  loops: historyOf('loops').length - 1,
};

// A song's entry, or a loop's: its link, and what the library shows of it.
function entryFor(plan) {
  const tone = toneText(plan);
  const about = { genre: plan.genre, root: plan.state.rootMidi, scale: plan.state.scaleIdx, at: Date.now(), ...(tone ? { tone } : {}) };
  if (plan.loop) {
    return { link: plan.link ?? linkForPlan(plan), kind: 'loop', ...about, tempo: +loopShape(plan).tempo.toFixed(1), seconds: plan.loop.length };
  }
  const s = songFor(plan);
  return {
    link: plan.link ?? linkForPlan(plan, s.target), kind: 'song', ...about, tempo: plan.state.tempo, seconds: Math.round(songSeconds(s)),
    ...(plan.song.writing === undefined && !plan.song.hook ? {} : { variation: true }),
  };
}

// An entry's song or loop, as Infinite plays them: at the octave it was written for.
// A loop from before loops repeated has no seed, and isn't one Infinite can play.
function planOf(entry) {
  const cfg = decodeConfig(entry.link);
  if (!cfg?.song && !cfg?.loop) return null;
  const plan = planFromConfig(cfg);
  plan.state.octaveShift = 0;
  plan.genre = entry.genre;
  // It is still that entry, under the link it was kept with: written again from the
  // plan, one from an older format or at another octave comes out different, and
  // the library's row and KEEP would no longer know it. Not copied by a spread, so
  // a plan made from this one (MORE LIKE THIS) gets a link of its own.
  Object.defineProperty(plan, 'link', { value: entry.link });
  return plan;
}

function fromHistory(i) {
  const plan = planOf(historyOf(infiniteKind)[i]);
  if (plan) places[infiniteKind] = i;
  return plan;
}

// One that isn't from the history goes in straight after the one playing, so PREV
// comes back to that one, and NEXT carries on from where it was.
function played(plan) {
  const kind = plan.loop ? 'loops' : 'songs';
  const entry = entryFor(plan);
  // HEARD, open, shows one it hasn't had yet. One it has stays where it is while you
  // look, or playing down the list would move each one to the top as it played.
  const fresh = view === 'library' && libraryTab === 'heard' && !entriesFor('heard').some(e => e.link === entry.link);
  places[kind] = library.played(entry, places[kind] + 1);
  if (fresh) queueMicrotask(() => renderLibrary());
  return plan;
}

// Played from the library, a song or loop brings the list it was in, as a player's
// playlist does: the tab as it was shown (its search too), of its kind. NEXT and PREV
// step through that list, and as one ends the next in it follows. At its end the
// music stops, as an album does, and PLAY starts the list again; REPEAT ALL takes it
// round by itself. Pressing SONGS or LOOPS, MORE LIKE THIS or changing anything in
// EDIT lets the list go.
let playlist = null;    // { kind, entries, at }
let listEnded = false;  // played to its end: PLAY starts it again
let listEndAt = null;   // the audio time a loop's last pass ends, when it's the list's last

// The next in the list that can be played, from `from`, `step` at a time; -1 if none.
function listIndex(from, step) {
  for (let i = from + step; i >= 0 && i < playlist.entries.length; i += step) {
    if (planOf(playlist.entries[i])) return i;
  }
  return -1;
}
function fromPlaylist(step) {
  let i = listIndex(playlist.at, step);
  if (i < 0 && step > 0 && repeat === 'all') i = listIndex(-1, 1);
  if (i < 0) return null;
  playlist.at = i;
  return played(planOf(playlist.entries[i]));
}
// Nothing after what's playing, and REPEAT doesn't take the list round.
const atListEnd = () => !!playlist && repeat !== 'all' && listIndex(playlist.at, 1) < 0;

// The list has played to its end: the music stops, the last one still shown, and
// PLAY starts the list again from the top.
function endList() {
  listEndAt = null;
  listEnded = true;
  stopInfinite();
  showSource();
}
function restartList() {
  listEnded = false;
  playlist.at = -1;
  if (listIndex(-1, 1) < 0) { playlist = null; showSource(); return; }
  startOn = () => fromPlaylist(1);
  startInfinite();
}

// A loop that's the list's last fades out as its last pass ends (see infiniteTick),
// unless something else is asked for before then.
function fadeOutAt(t) {
  for (const [p, level] of audio.faders) {
    p.cancelScheduledValues(t - 0.05);
    p.setValueAtTime(level, t - 0.05);
    p.linearRampToValueAtTime(0, t);
  }
}
function cancelListEnd() {
  if (listEndAt === null) return;
  listEndAt = null;
  if (!paused) unmuteAudio();
}

const planAfter = () => {
  if (playlist) return fromPlaylist(1) ?? streamPlan;
  const i = places[infiniteKind];
  return (i < historyOf(infiniteKind).length - 1 && fromHistory(i + 1)) || played(composeInfinite());
};
// At the top of the library's list, PREV plays the first again.
const planBefore = () => {
  if (playlist) return fromPlaylist(-1) ?? streamPlan;
  const i = places[infiniteKind];
  return (i > 0 && fromHistory(i - 1)) || streamPlan;
};

// What's heard is what KEEP, SHARE, EXPORT and the lines over the transport are about.
function hear(plan) {
  seePlan(plan); // its telescope
  streamPlan = plan;
  streamEntry = entryFor(plan);
  if (view === 'edit' && currentMode === 'infinite') showStreamInEdit();
  showSource();
  markPlaying();
}

function startStream(plan) {
  applyPlan(plan);
  startSession(audio.ctx.currentTime + START_DELAY);
  measureLive(plan);
  coming.length = 0;
  if (plan.loop) { loopPlaying = plan; coming.push({ from: transport.timeAt(0), plan }); }
  hear(plan);
  tick();
  if (plan.loop) updateLoopDisplay(); else updateSongDisplay();
}

// ─── LOOPS ────────────────────────────────────────────────────────────────────
// One loop after another, each going round for half a minute or so, then the next at
// the end of a pass, whole: its genre, feel and instruments from its first beat (see
// queueLoop). Which comes next is asked for there, when it starts, so the history
// moves when the music does. What's heard lags what's scheduled by the output's
// latency (two seconds over AirPlay): `coming` holds each loop from the audio time it
// starts, and the oldest that has started is the one heard.
const LOOP_GOES_ON = 30; // seconds, at least, that each goes round for
const roundsOf = seconds => Math.max(2, Math.ceil(LOOP_GOES_ON / seconds));
let loopPlaying = null;  // the loop the scheduler has: what EDIT carries on with
const coming = [];       // { from: audio time, plan }, oldest first

// The loop `choose()` gives, when its time comes.
const loopFrom = choose => t => {
  const plan = choose();
  loopPlaying = plan;
  coming.push({ from: t, plan });
  return plan;
};

function heardLoop() {
  const t = heardTime();
  while (coming.length > 1 && coming[1].from <= t) coming.shift();
  if (coming[0] && coming[0].plan !== streamPlan && coming[0].from <= t) hear(coming[0].plan);
}

// Another loop at the next bar line; paused, it plays again with it. Stopped, it starts.
async function goToLoop(choose, btn) {
  if (!infiniteRunning) { startOn = choose; startInfinite(); return; }
  if (paused && !await resumeInfinite()) return;
  queueLoop(nextBar(), loopFrom(choose));
  autoNext = false;
  if (btn) showPending(btn, loopDue());
}

// ─── SONGS ────────────────────────────────────────────────────────────────────
// Straight on to another song, with a quick fade instead of a cut. `plan` is asked for
// when it starts, so a press that's ignored here moves nothing in the history.
let switching = false;
function switchSong(plan) {
  if (switching) return;
  switching = true;
  muteAudio(0.15);
  setTimeout(() => {
    switching = false;
    if (!infiniteRunning) return;
    if (!paused) unmuteAudio(); // switched to LOOPS meanwhile: they're already playing
    if (infiniteKind === 'songs') {
      letSongGo();
      startStream(plan());
      if (outgoing) outgoing.until = transport.timeAt(0);
    }
  }, 170);
}
const nextSongNow = () => switchSong(planAfter);

// Another song, from wherever Infinite is: playing, it fades across; paused, it plays
// again with the change (a new song starts from silence, so it needs no fade); stopped,
// it starts.
let startOn = null;
async function goToSong(plan, btn = null) {
  if (btn) showPending(btn);
  if (!infiniteRunning) { startOn = plan; startInfinite(); return; }
  if (!paused) switchSong(plan);
  else if (await resumeInfinite()) startStream(plan());
}

// Another of whichever Infinite plays, as NEXT, PREV or the library ask.
const goTo = (choose, btn) => (infiniteKind === 'songs' ? goToSong(choose, btn) : goToLoop(choose, btn));

// In EDIT, what plays stays put, as with REPEAT 1: the loop whose settings are open
// goes round, a song (a stream's, the list's or Edit's own) starts again from its top,
// rather than moving on or stopping under them. NEXT and PREV are off there. Its source
// stays, so back in LISTEN or LIBRARY the stream or list carries on from it, and a
// change makes it Edit's.
// A loop someone sent goes round until paused, as a loop is meant to (a song from a
// link stops at its end, as a list of one does).
const onceMore = () => repeat === 'one' || view === 'edit' || (!!playlist?.link && infiniteKind === 'loops');
let autoNext = false; // the loop queued is the stream's or list's own next, not a press

// Into EDIT: a next loop the stream queued, not yet begun, is called off, and the
// list's last loop no longer fades out at the end of its pass.
function holdForEdit() {
  if (currentMode !== 'infinite' || !infiniteRunning || infiniteKind !== 'loops') return;
  if (autoNext && loop.supply && !loop.next) { holdLoop(); clearPending(); }
  autoNext = false;
  if (listEndAt !== null && listEndAt - audio.ctx.currentTime > 0.1) cancelListEnd();
}

function infiniteTick() {
  tick();
  if (infiniteKind === 'songs') {
    // The last chord has rung out: this one again (REPEAT 1, or in EDIT), the list's end, or the next.
    if (songOver() && audio.ctx.currentTime > transport.timeAt(song.current.end) + song.current.ring) {
      if (onceMore()) switchSong(() => streamPlan);
      else if (atListEnd()) { endList(); return; }
      else nextSongNow();
    }
    updateSongDisplay();
  } else {
    // A loop that has gone round its last time hands over at its end; NEXT counts
    // down to it just as if it had been pressed. With REPEAT 1 or in EDIT it goes on
    // round; the list's last fades as that pass ends, and the list ends when that's heard.
    if (loop.current && loopDue() === null && listEndAt === null && !onceMore() && loop.passes >= roundsOf(loop.current.seconds)) {
      if (atListEnd()) {
        listEndAt = transport.timeAt(loop.current.beats);
        fadeOutAt(listEndAt);
      } else {
        queueLoop(loop.current.beats, loopFrom(planAfter));
        autoNext = true;
        showPending(view === 'listen' ? nextBtn : barNext, loopDue());
      }
    }
    if (listEndAt !== null && heardTime() >= listEndAt) { endList(); return; }
    heardLoop();
    updateLoopDisplay();
  }
  updateBar();
  pauseIfSilenced();
}

// Holds the song (or loop) where it is, NEXT still offered; PLAY carries on.
function pauseInfinite() {
  infiniteTicks?.();
  infiniteTicks = null;
  pauseAudio();
  showInfinitePlaying(false);
}

async function resumeInfinite() {
  if (!await resumeAudio() || !infiniteRunning) return false;
  if (listEndAt !== null) fadeOutAt(listEndAt); // the pause's fade took the one waiting
  infiniteTicks ??= everyTick(infiniteTick);
  showInfinitePlaying(true);
  return true;
}

// ─── The transport ────────────────────────────────────────────────────────────
// One PLAY, PREV and NEXT for whatever plays: LISTEN's, and the bar's in LIBRARY and
// EDIT, which press the same. Idle, PLAY plays where the music comes from: SONGS or
// LOOPS, the library's list again, or Edit's settings.
startBtn.addEventListener('click', () => {
  if (currentMode === 'manual') { playEdit(); return; }
  if (listEnded) { restartList(); return; }
  if (infiniteRunning) {
    if (paused) resumeInfinite(); else pauseInfinite();
    return;
  }
  startInfinite();
});

const startInfinite = oneStart(async () => {
  infiniteStarting = true;
  try {
    if (!await startAudio()) return;
    if (currentMode === 'manual') { startOn = null; return; } // EDIT's meanwhile
  } finally { infiniteStarting = false; }

  showInfinitePlaying(true);
  startStream((startOn ?? (() => played(composeInfinite())))());
  startOn = null;
  infiniteRunning = true;
  showNext(true);
  infiniteTicks   = everyTick(infiniteTick);
  showSource();
});

// Songs: the next song, straight away. Loops: the next loop, at the next bar line.
// The list's last: the list ends. Edit's own music: another from your settings.
// Nothing while EDIT is open, where what plays stays put.
function doNext(btn) {
  if (view === 'edit') return;
  if (currentMode === 'manual') { if (manualPlaying) newTake(true, btn); return; }
  if (!infiniteRunning) return;
  if (atListEnd()) { endList(); return; }
  cancelListEnd();
  goTo(planAfter, btn);
}

// PREV, as any player has it: back to the top of this song, or if you've only just
// started it, to the one before. A loop goes round anyway: PREV is the one before.
const PREV_RESTARTS_AFTER = 3; // seconds

function doPrev(btn) {
  if (view === 'edit') return;
  if (currentMode === 'manual') { if (manualPlaying) takeBack(btn); return; }
  if (!infiniteRunning) return;
  cancelListEnd();
  if (infiniteKind === 'loops') { goToLoop(planBefore, btn); return; }
  const heard = transport.beatAt(heardTime()) * 60 / state.tempo;
  goToSong(heard > PREV_RESTARTS_AFTER ? () => streamPlan : planBefore, btn);
}
nextBtn.addEventListener('click', () => doNext(nextBtn));
prevBtn.addEventListener('click', () => doPrev(prevBtn));

// REPEAT: off, this one, and with a list, all of it. It stays as set, between visits;
// ALL means nothing without a list, so it's passed over then, and becomes off when the
// list goes.
const REPEAT_LABELS = { off: 'REPEAT', one: 'REPEAT 1', all: 'REPEAT ALL' };
function setRepeat(r) {
  repeat = r;
  localStorage.setItem('orrery.repeat', r);
  if (r !== 'off') cancelListEnd();
  showRepeat();
}
function showRepeat() {
  if (repeat === 'all' && !playlist) repeat = 'off';
  const label = repeat === 'off' ? 'Repeat: off' : `Repeat: ${repeat === 'one' ? 'this one' : 'the whole list'}`;
  repeatBtn.querySelector('.lbl').textContent = REPEAT_LABELS[repeat];
  libRepeatBtn.querySelector('.lbl').textContent = { off: 'REPEAT', one: '1', all: 'ALL' }[repeat];
  for (const b of [repeatBtn, libRepeatBtn]) {
    b.classList.toggle('on', repeat !== 'off');
    b.setAttribute('aria-label', label);
  }
}
// The library's is where a list is played, and REPEAT ALL is a list's.
for (const b of [repeatBtn, libRepeatBtn]) b.addEventListener('click', () => {
  setRepeat(repeat === 'off' ? 'one' : repeat === 'one' && playlist ? 'all' : 'off');
});

// ─── Keeping, MORE LIKE THIS and SHARE ───────────────────────────────────────
// The player's, for whatever plays: a stream's song or loop as it was heard, or what
// Edit's settings describe.
function showKeep(btn, kept, what = 'song') {
  (btn.querySelector('.lbl') ?? btn).textContent = kept ? 'KEPT' : 'KEEP';
  btn.classList.toggle('on', kept);
  btn.setAttribute('aria-pressed', String(kept));
  btn.title = kept ? 'In your library. Press to take it out' : `Keep this ${what} in your library`;
}
function showKept() {
  for (const b of [keepBtn, editKeepBtn]) {
    if (currentMode === 'manual') showKeep(b, library.isKept(ownLink()), manualForm);
    else showKeep(b, !!streamEntry && library.isKept(streamEntry.link), infiniteKind === 'songs' ? 'song' : 'loop');
  }
}

// Edit's settings as the library has them: a loop at the tempo its bars are fitted to.
function manualSong() {
  const plan = manualPlan();
  plan.genre = activeGenre?.name ?? genreOfKit(plan)?.name ?? 'CUSTOM';
  return plan;
}

// KEEP, SHARE and EXPORT are LISTEN's (the tools and MORE) and EDIT's (its page): the
// same, for whatever plays.
function toggleKeep() {
  if (currentMode === 'manual') {
    const link = ownLink();
    if (library.isKept(link)) library.unkeep(link);
    else library.keep({ ...entryFor(manualSong()), link });
  } else {
    if (!streamEntry) return;
    if (library.isKept(streamEntry.link)) library.unkeep(streamEntry.link);
    else library.keep(streamEntry);
  }
  showKept();
  markPlaying();
  refreshPlayer();
}
keepBtn.addEventListener('click', toggleKeep);
editKeepBtn.addEventListener('click', toggleKeep);

// MORE LIKE THIS: from SONGS (or the list), a new song in SONGS; from EDIT, the
// settings become it, and it plays from the top.
likeBtn.addEventListener('click', async () => {
  showPending(likeBtn);
  if (currentMode === 'manual') {
    const plan = manualSong();
    // The controls can have moved on from the song playing, which plays as it was
    // written (a genre pressed mid-song is only heard in the instruments). This means
    // what you hear.
    if (manualPlaying && song.current && plan.state.composer >= 2 && !plan.song.hook) {
      const heard = hookOfWritten(song.current);
      if (JSON.stringify(heard) !== JSON.stringify(hookOfWritten(songFor(plan)))) plan.song.hook = heard;
    }
    const like = await moreLikeThis(plan);
    if (currentMode !== 'manual') return; // moved on meanwhile
    like.song.length = songLength;
    editBack.push(takeOf());
    showSong(like);
    playFromTop();
    return;
  }
  const plan = streamPlan;
  if (!plan) return;
  const like = await moreLikeThis(plan);
  // If you've moved on while its hook was being read, this was for a song that's gone.
  if (plan === streamPlan && currentMode === 'infinite') {
    playlist = null;
    listEnded = false;
    goToSong(() => played(like));
    showSource();
  }
});

// SHARE: a link to what plays, as the library's LINK gives it. It opens in LISTEN,
// ready to play. Edit's goes in the address bar too, until something changes.
function shareWhatPlays(btn) {
  let link;
  if (currentMode === 'manual') {
    link = ownLink();
    linked = shareConfig();
    history.replaceState(null, '', `#c=${link}`);
  } else {
    if (!streamEntry) return;
    link = streamEntry.link;
  }
  navigator.clipboard.writeText(linkTo({ link })).then(
    () => { btn.textContent = 'COPIED!'; },
    () => { btn.textContent = 'FAILED'; });
  setTimeout(() => { btn.textContent = 'SHARE'; }, 1600);
}
songShareBtn.addEventListener('click', () => shareWhatPlays(songShareBtn));
editShareBtn.addEventListener('click', () => shareWhatPlays(editShareBtn));

// OPEN IN EDIT: its settings, to change. Looking changes nothing; changing makes it yours.
songEditBtn.addEventListener('click', () => setView('edit'));

// ─── The library ──────────────────────────────────────────────────────────────
// LIBRARY in the dock: a page over the scene, whatever is playing going on under it,
// shown in the player bar at its foot. The songs and the loops you've kept are a tab
// each, and HEARD is what SONGS and LOOPS have played lately (see library.js), newest
// first. A row's button plays it and the list it's in (see playlist); the rest of the
// row opens a sheet to name it, open it in EDIT, copy its link or take it out. Signed
// in (see sync.js), what's kept is the same on every device.
let libraryTab = 'songs';
let detailLink = null; // the entry the sheet is open on, by its link

// ── How the library moves ──
// As the rest of Orrery does: 0.3 s, eased, things rising 16 px as they fade in
// and sinking as they fade out, nothing jumping. With reduced motion, none of it.
const moving = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = { duration: 300, easing: 'ease' };
const fadeIn = el => el.animate([{ opacity: 0 }, { opacity: 1 }], EASE);

// `change` redraws `box`'s children. Those that stay (by data-key, or their class
// and place among their kind) glide from where they were to where they are, as
// the transport does; new ones fade in; ones gone fade where they stood, lifted
// out of the flow, so what's left closes up under them as a closing sheet does.
// Only what's on screen moves: a long list redrawn costs no more than a short one.
const keyOf = (c, seen) => {
  if (c.dataset.key) return c.dataset.key;
  const k = c.className || c.tagName;
  seen[k] = (seen[k] ?? 0) + 1;
  return `${k}:${seen[k]}`;
};
function reflow(box, change) {
  if (!moving() || !box.getClientRects().length) { change(); return; }
  const near = (r, b) => r.bottom > b.top - 24 && r.top < b.bottom + 24 && r.height > 0;
  const was = box.getBoundingClientRect(), view = box.parentElement.getBoundingClientRect();
  const before = new Map(), seen0 = {}, ghosts = [];
  for (const c of box.children) {
    if (c.classList.contains('lib-ghost')) { ghosts.push(c); continue; }
    const r = c.getBoundingClientRect();
    // Part-way through fading in, it carries on from there rather than starting over.
    const op = c.getAnimations().length ? +getComputedStyle(c).opacity : 1;
    before.set(keyOf(c, seen0), { c, r, op });
  }
  change();
  box.append(...ghosts); // still fading from the last time (a key pressed again): they finish
  const now = box.getBoundingClientRect(), seen1 = {};
  const on = r => near(r, box === libList ? now : view);
  for (const c of box.children) {
    const k = keyOf(c, seen1), old = before.get(k);
    before.delete(k);
    const r = c.getBoundingClientRect();
    if (!on(r)) continue;
    if (!old) { fadeIn(c); continue; }
    const d = (old.r.top - was.top) - (r.top - now.top);
    if (Math.abs(d) > 0.5) c.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], EASE);
    if (old.op < 0.99) c.animate([{ opacity: old.op }, { opacity: 1 }], EASE);
  }
  for (const { c, r, op } of before.values()) {
    if (!near(r, box === libList ? was : view)) continue;
    c.classList.add('lib-ghost');
    c.setAttribute('aria-hidden', 'true');
    Object.assign(c.style, {
      position: 'absolute', margin: '0', pointerEvents: 'none', boxSizing: 'border-box',
      top: `${r.top - was.top + box.scrollTop}px`, left: `${r.left - was.left}px`, width: `${r.width}px`,
    });
    box.append(c);
    c.animate([{ opacity: op }, { opacity: 0 }], { ...EASE, fill: 'forwards' }).onfinish = () => c.remove();
  }
}

// `change`, with the sheet (anchored by its foot) growing or shrinking to its new
// height rather than jumping there.
function glideSheet(sheet, change) {
  if (!moving() || sheet.hidden) { change(); return; }
  const h = sheet.getBoundingClientRect().height;
  change();
  const h2 = sheet.getBoundingClientRect().height;
  if (Math.abs(h2 - h) > 0.5) sheet.animate([{ height: `${h}px` }, { height: `${h2}px` }], EASE);
}

const scaleLabel = entry => `${ROOT_NAMES[entry.root - ROOT_BASE_MIDI]} ${SCALE_LABELS[entry.scale]}`;
const linkTo = entry => `${location.origin}${location.pathname}#c=${entry.link}`;
const isLoop = entry => entry.kind === 'loop';
const what = entry => (isLoop(entry) ? 'loop' : 'song');
// A name you gave it, or its genre, and the tone it's tuned to if it has one.
const genreText = entry => (entry.tone ? `${entry.genre} · ${entry.tone}` : entry.genre);
const titleOf = entry => entry.name || (entry.variation ? `${genreText(entry)} · VARIATION` : genreText(entry));
const lengthOf = entry => (isLoop(entry) ? `${entry.seconds}s` : clock(entry.seconds));
const metaOf = entry => [entry.name ? genreText(entry) : null, scaleLabel(entry), `${entry.tempo} BPM`].filter(Boolean).join(' · ');
// The kept entry for a link if there is one: it has the name.
const freshest = entry => library.find(entry.link) ?? entry;

function timeAgo(at) {
  const min = Math.round((Date.now() - at) / 60000);
  if (min < 1) return 'JUST NOW';
  if (min < 60) return `${min} MIN AGO`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `${hours} HR AGO`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'YESTERDAY' : `${days} DAYS AGO`;
}

function groupOf(at) {
  if (new Date(at).toDateString() === new Date().toDateString()) return 'TODAY';
  return Date.now() - at < 7 * 864e5 ? 'THIS WEEK' : 'EARLIER';
}

// The tab's entries. The heard lists are queues, so one played twice is there twice,
// and not always in the order it was played: here each once, the latest first.
function entriesFor(tab) {
  if (tab !== 'heard') return library.kept.filter(e => (isLoop(e) ? 'loops' : 'songs') === tab);
  const seen = new Set();
  return [...library.recent, ...library.recentLoops, ...library.made]
    .sort((a, b) => b.at - a.at)
    .filter(e => !seen.has(e.link) && seen.add(e.link));
}

// Every word somewhere in it: its name, genre, key, tempo or kind.
function matches(entry, words) {
  const text = [entry.name, genreText(entry), scaleLabel(entry), `${entry.tempo} BPM`, `${Math.round(entry.tempo)}BPM`, what(entry), entry.variation ? 'variation' : '', entry.own ? 'yours' : '']
    .join(' ').toUpperCase();
  return words.every(w => text.includes(w));
}

// What's playing, as the library's links: a stream's, or Edit's.
function playingLink() {
  if (currentMode === 'infinite') return infiniteRunning ? streamEntry?.link ?? null : null;
  return manualPlaying ? ownLink() : null;
}

function libraryRow(entry, playing) {
  const shown = freshest(entry);
  const row = document.createElement('div');
  row.className = 'lib-row';
  row.dataset.link = row.dataset.key = entry.link;
  row.classList.toggle('named', !!shown.name);
  row.classList.toggle('current', entry.link === playing);
  row.classList.toggle('playing', entry.link === playing && rowPauses());
  const play = document.createElement('button');
  play.className = 'lib-play';
  play.setAttribute('aria-label', `Play ${titleOf(shown)}`);
  play.innerHTML = '<svg class="i-play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg>'
    + '<svg class="i-pause" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z"/></svg>';
  // The one playing from here (the library's list, or your own) pauses and plays again,
  // as in any player; the one playing from a station takes this list on where it is;
  // another plays, with its list.
  play.addEventListener('click', () => {
    if (entry.link !== playingLink()) playEntry(entry, play);
    else if (playlist || currentMode === 'manual') startBtn.click();
    else playEntry(entry, play, true);
  });
  const open = document.createElement('button');
  open.className = 'lib-open';
  const name = document.createElement('div');
  name.className = 'lib-name';
  name.textContent = titleOf(shown);
  const meta = document.createElement('div');
  meta.className = 'lib-meta';
  meta.textContent = metaOf(shown) + (libraryTab === 'heard' && entry.own ? ' · YOURS' : '') + (libraryTab === 'heard' && library.isKept(entry.link) ? ' · KEPT' : '');
  open.append(name, meta);
  open.addEventListener('click', () => openDetail(entry));
  const len = document.createElement('span');
  len.className = 'lib-len';
  len.textContent = lengthOf(entry);
  row.append(play, open, len);
  sayState(row, entry.link === playing);
  return row;
}

// What a library link brought (see move.js), said in the library until it's closed.
let arrived = arrival;

// `how`: 'fade' for another tab (a different list, so it fades in as one), 'still'
// as the page opens (the page fades in), or by default each row moving as reflow says.
const searchWords = () => libSearch.value.toUpperCase().split(/\s+/).filter(Boolean);
function shownEntries() {
  const words = searchWords();
  return entriesFor(libraryTab).filter(e => !words.length || matches(freshest(e), words));
}
function renderLibrary(how) {
  const songs = library.kept.filter(e => !isLoop(e)).length, loops = library.kept.length - songs;
  libTabs.forEach(b => {
    const on = b.dataset.tab === libraryTab;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
    const n = { songs, loops }[b.dataset.tab];
    b.textContent = b.dataset.tab.toUpperCase() + (n ? ` ${n}` : '');
  });
  const words = searchWords();
  const entries = shownEntries();
  const playing = playingLink();
  const out = [];
  if (arrived) {
    const note = document.createElement('div');
    note.className = 'lib-note';
    const n = arrived.kept, m = arrived.recent;
    note.textContent = n || m ? `FROM YOUR OTHER BROWSER: ${n} KEPT${m ? ` AND ${m} HEARD` : ''}`
      : 'FROM YOUR OTHER BROWSER: NOTHING NEW, IT WAS ALL HERE ALREADY';
    out.push(note);
  }
  let group = null;
  for (const e of entries) {
    const g = groupOf(e.at ?? 0);
    if (g !== group) {
      const head = document.createElement('div');
      head.className = 'lib-group';
      head.textContent = head.dataset.key = group = g;
      out.push(head);
    }
    out.push(libraryRow(e, playing));
  }
  if (!entries.length) {
    const none = document.createElement('div');
    none.className = 'lib-none';
    none.textContent = words.length ? 'NOTHING MATCHES'
      : libraryTab === 'heard' ? 'THE SONGS AND LOOPS YOU HEAR IN SONGS AND LOOPS WILL BE HERE'
      : `PRESS KEEP WHILE A ${libraryTab === 'songs' ? 'SONG' : 'LOOP'} PLAYS, AND IT WILL BE HERE`;
    out.push(none);
  }
  const draw = () => libList.replaceChildren(...out);
  if (how === 'still' || view !== 'library') draw();
  else if (how === 'fade') { draw(); if (moving()) libList.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], EASE); }
  else reflow(libList, draw);
}

// Which row is playing, without drawing the list again (a press's progress bar is on it).
// The row of what plays says so beside its length, playing or paused.
function sayState(row, current) {
  const len = row.querySelector('.lib-len');
  if (current) len.dataset.state = startBtn.classList.contains('playing') ? 'PLAYING' : 'PAUSED';
  else delete len.dataset.state;
}
function markPlaying() {
  if (view !== 'library') return;
  const playing = playingLink(), on = rowPauses();
  for (const row of libList.querySelectorAll('.lib-row')) {
    const current = row.dataset.link === playing;
    row.classList.toggle('current', current);
    row.classList.toggle('playing', current && on);
    sayState(row, current);
    row.querySelector('.lib-play')?.setAttribute('aria-label', `${current && on ? 'Pause' : 'Play'} ${row.querySelector('.lib-name')?.textContent ?? ''}`);
  }
}
// The playing row's button pauses while it plays from here (see libraryRow).
const rowPauses = () => startBtn.classList.contains('playing') && (!!playlist || currentMode === 'manual');
// What's playing and whether it is: the rows change with either.
const playingMark = () => `${playingLink()}|${rowPauses()}|${!!playlist}|${startBtn.classList.contains('playing')}`;

// Into the library (see setView): the list as it is, still, since the page fades in.
function enterLibrary() {
  clearTimeout(pageSheetGone);
  // Your own, changed since it went in HEARD and still playing: in HEARD as it is now,
  // so the row of what plays is there to show it.
  if (currentMode === 'manual' && manualPlaying && ownChanged) rememberOwn();
  showLibrarySheet(null, true); // one left from the last time, still going with the page
  markedPlaying = playingMark();
  renderLibrary('still');
}
// Out of it: a sheet open goes with the page, as it fades, and is put away after.
function leaveLibrary() {
  if (detailEl.contains(document.activeElement)) document.activeElement.blur(); // a name being typed is kept
  detailLink = null;
  if (libSheet) {
    libSheet = null;
    if (moving()) pageSheetGone = setTimeout(() => showLibrarySheet(null, true), 300);
    else showLibrarySheet(null, true);
  }
  arrived = null;
}
let pageSheetGone = 0;

libTabs.forEach(b => b.addEventListener('click', () => {
  if (b.dataset.tab === libraryTab) return;
  libraryTab = b.dataset.tab;
  libList.scrollTop = 0;
  renderLibrary('fade');
}));
libSearch.addEventListener('input', renderLibrary);
library.onChange(() => {
  showKept();
  refreshPlayer(); // a name given here or on another device
  if (view !== 'library') return;
  renderLibrary();
  if (detailLink) openDetail({ link: detailLink }, true);
});

// Plays it, and the list it's in, from wherever the music came from: Edit's stops
// first. The library stays open over it.
// `inPlace`: it's playing already, from a station; it goes on, now in this list.
function playEntry(entry, btn, inPlace = false) {
  const plan = planOf(entry);
  if (!plan) return;
  const kind = plan.loop ? 'loops' : 'songs';
  // What NEXT plays from here: the rest of the list it was in (see playlist).
  const entries = shownEntries().filter(e => isLoop(e) === !!plan.loop);
  const at = entries.findIndex(e => e.link === entry.link);
  const list = at < 0 ? null : { kind, entries, at };
  if (inPlace) { playlist = list; showSource(); markPlaying(); return; }
  toStreams();
  if (kind === infiniteKind) { playlist = list; goTo(() => played(plan), btn); }
  else { setKind(kind, () => played(plan)); playlist = list; }
  showSource();
}

// From EDIT back to the streams' engine, Edit's music stopped; and from a list that
// had ended.
function toStreams() {
  cancelListEnd();
  listEnded = false;
  if (currentMode !== 'manual') return;
  if (ownChanged) rememberOwn();
  if (manualPlaying) stopManualPlayback();
  currentMode = 'infinite';
  updatePlayEnabled();
}

// OPEN IN EDIT, as LISTEN's: it plays (unless it is already), with its list, and EDIT
// shows it there, held (see onceMore); change anything and it's yours.
function openInEdit(entry) {
  if (entry.link !== playingLink()) playEntry(entry, null);
  setView('edit');
}

// ── Sheets (see .sheet in index.html) ──
// A set of sheets over one view, one open at a time, with a scrim: rising 16 px as
// it fades in, sinking as it fades out, the scrim fading with it. One replacing
// another just swaps. `now`: no move (a sheet put away after its page has faded).
function sheetSet(scrim, members, here) {
  let open = null;
  const fading = new Map(); // a sheet or the scrim fading out → its animation
  return function show(sheet, now = false) {
    const was = open;
    open = sheet;
    for (const [x, a] of fading) { a.cancel(); x.hidden = true; }
    fading.clear();
    const move = moving() && !now && here();
    const out = x => {
      if (!move) { x.hidden = true; return; }
      const a = x.animate(x === scrim ? [{ opacity: 1 }, { opacity: 0 }]
        : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px)' }], { ...EASE, fill: 'forwards' });
      fading.set(x, a);
      a.onfinish = () => { fading.delete(x); x.hidden = true; a.cancel(); };
    };
    for (const s of members) {
      if (s === sheet) continue;
      if (s === was && !s.hidden && !sheet) out(s); else s.hidden = true;
    }
    if (sheet && sheet !== was) {
      sheet.hidden = false;
      sheet.scrollTop = 0;
      if (move) sheet.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], EASE);
    }
    if (sheet && scrim.hidden) { scrim.hidden = false; if (move) fadeIn(scrim); }
    else if (!sheet && !scrim.hidden) out(scrim);
  };
}

// ── The library's sheet: one entry, or the account ──
let libSheet = null;
const libSheets = sheetSet(libScrim, [detailEl, accountEl], () => view === 'library');
function showLibrarySheet(sheet, now = false) {
  libSheet = sheet;
  libSheets(sheet, now);
}
function closeLibrarySheet() {
  if (detailEl.contains(document.activeElement)) document.activeElement.blur(); // a name being typed is kept
  detailLink = null;
  showLibrarySheet(null);
}
libScrim.addEventListener('click', closeLibrarySheet);
detailClose.addEventListener('click', closeLibrarySheet);
accountClose.addEventListener('click', closeLibrarySheet);

// `again`: the same entry, after a change elsewhere (a sync): what you're typing stays.
function openDetail(entry, again = false) {
  const kept = library.find(entry.link);
  const e = kept ?? entriesFor('heard').find(x => x.link === entry.link);
  if (!e) { closeLibrarySheet(); return; } // taken out on another device
  detailLink = e.link;
  detailEl.setAttribute('aria-label', what(e) === 'loop' ? 'Loop' : 'Song');
  detailTitle.textContent = titleOf(e);
  detailMeta.textContent = [metaOf(e), `${what(e).toUpperCase()} · ${lengthOf(e)}`, kept ? `KEPT ${timeAgo(e.at)}` : `HEARD ${timeAgo(e.at)}`].join(' · ');
  // Kept from the sheet, NAME comes in; the sheet grows to it rather than jumping.
  if (again && detailNameRow.hidden === !!kept && !detailEl.hidden) {
    glideSheet(detailEl, () => { detailNameRow.hidden = !kept; });
    if (kept && moving()) fadeIn(detailNameRow);
  } else detailNameRow.hidden = !kept;
  if (!again || document.activeElement !== detailName) detailName.value = kept?.name ?? '';
  detailKeep.textContent = kept ? 'REMOVE' : 'KEEP';
  detailKeep.classList.remove('pending');
  clearTimeout(removing);
  removing = 0;
  if (!again) showLibrarySheet(detailEl);
}

const detailEntry = () => library.find(detailLink) ?? entriesFor('heard').find(x => x.link === detailLink);
detailName.addEventListener('change', () => { if (detailLink) library.rename(detailLink, detailName.value); });
detailName.addEventListener('keydown', e => { if (e.key === 'Enter') detailName.blur(); });
detailPlay.addEventListener('click', () => { const e = detailEntry(); if (e) { closeLibrarySheet(); playEntry(e, null); } });
detailEdit.addEventListener('click', () => { const e = detailEntry(); if (e) { closeLibrarySheet(); openInEdit(e); } });
detailCopy.addEventListener('click', () => {
  const e = detailEntry();
  if (!e) return;
  navigator.clipboard.writeText(linkTo(e)).then(() => { detailCopy.textContent = 'COPIED!'; }, () => { detailCopy.textContent = 'FAILED'; });
  setTimeout(() => { detailCopy.textContent = 'COPY LINK'; }, 1600);
});
// KEEP, or REMOVE: twice, since one found by luck may not come round again.
let removing = 0;
detailKeep.addEventListener('click', () => {
  const e = detailEntry();
  if (!e) return;
  if (!library.isKept(e.link)) { library.keep(e); openDetail(e, true); return; }
  if (!removing) {
    detailKeep.textContent = 'SURE?';
    removing = setTimeout(() => { removing = 0; detailKeep.textContent = 'REMOVE'; }, 2500);
    return;
  }
  clearTimeout(removing);
  removing = 0;
  library.unkeep(e.link);
  closeLibrarySheet();
});

// ── Signing in, and letting people in ──
// The account button by LIBRARY says where things stand; pressed, the sheet: an email,
// then the code sent to it; then, until you're let in, who you are, so the owner
// knows; once in, how the sync stands, and for the owner, who's asking to join.
let accountStep = 'email'; // signed out: 'email' or 'code'
let accountEmail = '';
let accountError = '';
let accountBusy = false;

function accountLabel() {
  if (cloud.status === 'out') return { text: 'SIGN IN', dot: false };
  if (cloud.status === 'checking') return { text: 'SIGNING IN', dot: false };
  if (cloud.status === 'waiting') return { text: 'WAITING', dot: false };
  if (cloud.status === 'denied') return { text: 'NOT LET IN', dot: false };
  if (cloud.offline) return { text: 'OFFLINE', dot: true, off: true };
  return { text: cloud.syncing ? 'SYNCING' : 'SYNCED', dot: true };
}
function showAccountBtn() {
  accountBtn.hidden = !cloud.enabled;
  if (!cloud.enabled) return;
  const { text, dot, off } = accountLabel();
  accountBtn.classList.toggle('off', !!off);
  accountBtn.replaceChildren(...(dot ? [Object.assign(document.createElement('span'), { className: 'dot', textContent: '●', ariaHidden: 'true' })] : []), text);
  accountBtn.title = cloud.status === 'in' ? `Signed in as ${cloud.email}` : cloud.status === 'out' ? 'Keep your library on every device' : '';
}

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const action = (text, onClick, on = false, cls = 'kind-action') => {
  const b = el('button', { className: cls + (on ? ' on' : ''), textContent: text });
  b.addEventListener('click', onClick);
  return b;
};
const keyed = (e, key) => { e.dataset.key = key; return e; };
const field = (label, input) => el('label', { className: 'lib-field' }, label, input);

// Runs `job` with the sheet's buttons held, and says what went wrong if it did.
async function accountDo(job) {
  if (accountBusy) return;
  accountBusy = true;
  accountError = '';
  for (const b of accountBody.querySelectorAll('button')) b.disabled = true;
  try { await job(); } catch (err) { accountError = err.message; }
  accountBusy = false;
  renderAccount();
}

// Each screen of it (signing in, the code, waiting, in) crossfades into the next, the
// sheet growing or shrinking to it; on the same screen, rows move as reflow says
// (someone let in glides from ASKING to LET IN).
let accountScreen = '';
function renderAccount() {
  const s = cloud.status;
  const out = [];
  let heading = '';
  if (s === 'out' && accountStep === 'email') {
    heading = 'SIGN IN';
    const email = el('input', { type: 'email', value: accountEmail, placeholder: 'YOU@EXAMPLE.COM', autocomplete: 'email', spellcheck: false, required: true });
    const send = () => accountDo(async () => {
      accountEmail = email.value.trim();
      if (!/^\S+@\S+\.\S+$/.test(accountEmail)) throw new Error('THAT EMAIL DOESN\'T LOOK RIGHT');
      await cloud.sendCode(accountEmail);
      accountStep = 'code';
    });
    email.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
    out.push(
      el('p', { className: 'lib-text', textContent: 'Sign in to keep your songs and loops on every device. We\'ll email you a code. No password.' }),
      field('EMAIL', email),
      action('SEND CODE', send, true, 'kind-action lib-wide'),
      el('p', { className: 'lib-small', textContent: 'New here? Orrery\'s owner lets people in by hand. Until then, what you keep stays in this browser.' }),
    );
    queueMicrotask(() => email.focus());
  } else if (s === 'out') {
    heading = 'ENTER THE CODE';
    const code = el('input', { className: 'code', inputMode: 'numeric', autocomplete: 'one-time-code', placeholder: '000000', maxLength: 12, spellcheck: false });
    const go = () => accountDo(async () => {
      await cloud.signIn(accountEmail, code.value);
      accountStep = 'email';
    });
    code.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    out.push(
      el('p', { className: 'lib-text', textContent: `A code is on its way to ${accountEmail}. It works for an hour. If it isn't there, look in spam.` }),
      field('CODE', code),
      action('SIGN IN', go, true, 'kind-action lib-wide'),
      el('div', { className: 'lib-links' },
        action('← OTHER EMAIL', () => { accountStep = 'email'; accountError = ''; renderAccount(); }, false, 'lib-link'),
        action('SEND AGAIN', () => accountDo(() => cloud.sendCode(accountEmail)), false, 'lib-link')),
    );
    queueMicrotask(() => code.focus());
  } else if (s === 'checking') {
    heading = 'SIGNING IN';
    out.push(el('p', { className: 'lib-text', textContent: 'One moment…' }));
  } else if (s === 'waiting') {
    heading = 'WAITING TO BE LET IN';
    const name = el('input', { value: cloud.name, placeholder: 'YOUR NAME', maxLength: 80, autocomplete: 'name' });
    const save = () => accountDo(() => cloud.introduce(name.value));
    name.addEventListener('keydown', e => { if (e.key === 'Enter') save(); });
    out.push(
      el('p', { className: 'lib-text', textContent: `You're signed in as ${cloud.email}, and waiting for Orrery's owner to let you in. Until then, what you keep stays in this browser, and it all comes with you once you're in.` }),
      field('WHO ARE YOU? SO THE OWNER KNOWS', name),
      action(cloud.name ? 'SAVED. CHANGE IT' : 'SAVE', save, false, 'kind-action lib-wide'),
      el('div', { className: 'lib-links' }, action('CHECK AGAIN', () => accountDo(() => cloud.refresh()), false, 'lib-link'), action('SIGN OUT', () => accountDo(() => cloud.signOut()), false, 'lib-link')),
    );
  } else if (s === 'denied') {
    heading = 'NOT LET IN';
    out.push(
      el('p', { className: 'lib-text', textContent: `You're signed in as ${cloud.email}, but this library isn't open to you. What you keep stays in this browser, as it always has.` }),
      el('div', { className: 'lib-links' }, el('span'), action('SIGN OUT', () => accountDo(() => cloud.signOut()), false, 'lib-link')),
    );
  } else {
    heading = cloud.admin ? 'YOUR LIBRARY, AND WHO SHARES ORRERY' : 'YOUR ACCOUNT';
    const state = cloud.offline ? 'COULDN\'T REACH IT. KEPT HERE, SYNCS LATER'
      : cloud.syncing ? 'SYNCING…' : cloud.synced ? `SYNCED ${timeAgo(cloud.synced)}` : 'SYNCED';
    out.push(
      el('p', { className: 'lib-text', textContent: `Signed in as ${cloud.email}. What you keep is on every device you sign in on.` }),
      el('div', { className: 'account-status' },
        el('span', {}, el('span', { className: 'dot', textContent: '● ' }), `${state} · ${library.kept.length} KEPT`),
        action('SIGN OUT', () => accountDo(() => cloud.signOut()), false, 'kind-action')),
    );
    if (cloud.admin) {
      const by = st => cloud.people.filter(p => p.status === st);
      const person = (p, buttons) => keyed(el('div', { className: 'person' },
        el('div', { className: 'person-name', textContent: p.name ? p.name.toUpperCase() : '(NO NAME GIVEN)' }),
        el('div', { className: 'person-email', textContent: `${p.email} · ASKED ${timeAgo(Date.parse(p.asked_at))}` }),
        el('div', { className: 'person-actions' }, ...buttons)), p.id);
      const head = (key, text) => keyed(el('div', { className: 'people-head', textContent: text }), key);
      const decide = (p, st) => () => accountDo(() => cloud.decide(p.id, st));
      const asking = by('pending'), inside = by('approved'), out_ = by('denied');
      out.push(head('asking', `ASKING TO JOIN · ${asking.length}`));
      if (!asking.length) out.push(el('p', { className: 'lib-small', textContent: 'Nobody waiting. Anyone who signs in shows up here until you let them in or not.' }));
      for (const p of asking) out.push(person(p, [action('LET IN', decide(p, 'approved'), true), action('NO', decide(p, 'denied'))]));
      if (inside.length) {
        out.push(head('in', `LET IN · ${inside.length}`));
        for (const p of inside) out.push(person(p, [action('TAKE OUT', decide(p, 'denied'))]));
      }
      if (out_.length) {
        out.push(head('out', `NOT LET IN · ${out_.length}`));
        for (const p of out_) out.push(person(p, [action('LET IN', decide(p, 'approved'))]));
      }
    }
  }
  if (accountError) out.push(el('p', { className: 'lib-err', textContent: accountError, role: 'alert' }));
  const screen = heading, draw = () => { accountHeading.textContent = heading; accountBody.replaceChildren(...out); };
  if (libSheet !== accountEl || accountEl.hidden || !moving()) draw();
  else if (screen !== accountScreen) {
    glideSheet(accountEl, draw);
    for (const x of [accountHeading, accountBody]) fadeIn(x);
  } else glideSheet(accountEl, () => reflow(accountBody, draw));
  accountScreen = screen;
}

accountBtn.addEventListener('click', () => {
  if (libSheet === accountEl) { closeLibrarySheet(); return; }
  accountError = '';
  renderAccount();
  showLibrarySheet(accountEl);
  if (cloud.status !== 'out') cloud.refresh();
});
// What the sync says, as it says it: the sheet is drawn again unless you're typing in it.
cloud.onChange(() => {
  showAccountBtn();
  if (libSheet === accountEl && !accountBody.contains(document.activeElement)) renderAccount();
});
showAccountBtn();

// ─── LISTEN's sheets ──────────────────────────────────────────────────────────
// MORE's and the genre picker, over the scene as the library's are over its page
// (see sheetSet). Leaving LISTEN puts one away as the view fades.
let sheetShown = null; // 'menu', 'genres' or null
const listenScrim = document.getElementById('listen-scrim');
const genrePickerEl = document.getElementById('genre-picker');
const sheetEl = n => (n === 'genres' ? genrePickerEl : songMenuEl);
const listenSheets = sheetSet(listenScrim, [genrePickerEl, songMenuEl], () => true);

function showSheet(n) {
  const was = sheetShown;
  if (n === was) return;
  sheetShown = n;
  if (was === 'genres' && !shown.size) shown = chosenOnScreen();
  if (n === 'genres') showGenrePicker();
  for (const [btn, name] of [[genresBtn, 'genres'], [moreBtn, 'menu']]) {
    btn.setAttribute('aria-expanded', String(n === name));
  }
  listenSheets(n ? sheetEl(n) : null);
}
listenScrim.addEventListener('click', () => showSheet(null));

// ─── The genre picker ─────────────────────────────────────────────────────────
// Which genres SONGS draws from. Stored as the ones turned off, so a genre added
// later is on until you say otherwise. It takes effect from the next song.
// NONE clears the list, so picking one genre out of 39 is two presses, not 38. A
// playlist can't draw from nothing, so a cleared list is only on screen: the songs
// go on drawing from the last choice until a genre is picked, and closing the
// picker with none picked shows that choice again.
const GENRES_OFF_KEY = 'orrery.genresOff';
const genresOff = new Set((() => {
  try {
    const list = JSON.parse(localStorage.getItem(GENRES_OFF_KEY));
    return Array.isArray(list) ? list.filter(n => GENRES.some(g => g.name === n)) : [];
  } catch { return []; }
})());
if (genresOff.size >= GENRES.length) genresOff.clear();
const genresBtn        = document.getElementById('genres-btn');
const genrePickerList  = document.getElementById('genre-picker-list');
const genrePickerFoot  = document.getElementById('genre-picker-foot');
const genrePickerAll   = document.getElementById('genre-picker-all');
const genrePickerNone  = document.getElementById('genre-picker-none');
const genrePickerClose = document.getElementById('genre-picker-close');
const pickerButtons = new Map();
const chosenOnScreen = () => new Set(GENRES.filter(g => !genresOff.has(g.name)).map(g => g.name));
let shown = chosenOnScreen(); // what the picker shows chosen: the choice, or empty after NONE

// The choice is what's shown, once something is.
function choose(names) {
  shown = names;
  if (!shown.size) return;
  genresOff.clear();
  for (const g of GENRES) if (!shown.has(g.name)) genresOff.add(g.name);
  try { localStorage.setItem(GENRES_OFF_KEY, JSON.stringify([...genresOff])); } catch { /* private window */ }
}
function showGenrePicker() {
  // It chooses for SONGS and LOOPS: while a list or your own plays, not what comes next.
  const on = shown.size, playing = infiniteRunning && streamPlan && currentMode === 'infinite' && !playlist;
  const elsewhere = currentMode === 'manual' || !!playlist;
  for (const [g, btn] of pickerButtons) {
    const chosen = shown.has(g.name);
    btn.classList.toggle('active', chosen);
    btn.setAttribute('aria-pressed', String(chosen));
  }
  genrePickerAll.disabled = on === GENRES.length;
  genrePickerNone.disabled = on === 0;
  genrePickerFoot.textContent = on === 0 ? 'PICK ONE OR MORE. UNTIL THEN, THE LAST CHOICE PLAYS'
    : on === GENRES.length ? (elsewhere ? 'EVERY GENRE · FOR SONGS AND LOOPS' : 'EVERY GENRE')
    : `${on} OF ${GENRES.length} GENRES${playing ? `, FROM THE NEXT ${infiniteKind === 'songs' ? 'SONG' : 'LOOP'}` : elsewhere ? ' · FOR SONGS AND LOOPS' : ''}`;
  genresBtn.querySelector('.lbl').textContent = genresOff.size ? `GENRES ${GENRES.length - genresOff.size}` : 'GENRES';
  if (!infiniteRunning) showIdle();
}
for (const g of GENRES_AZ) {
  const btn = document.createElement('button');
  btn.className = 'genre-btn';
  btn.textContent = g.name;
  btn.addEventListener('click', () => {
    const next = new Set(shown);
    if (next.has(g.name)) next.delete(g.name); else next.add(g.name);
    choose(next);
    showGenrePicker();
  });
  pickerButtons.set(g, btn);
  genrePickerList.appendChild(btn);
}
genrePickerAll.addEventListener('click', () => { choose(new Set(GENRES.map(g => g.name))); showGenrePicker(); });
genrePickerNone.addEventListener('click', () => { choose(new Set()); showGenrePicker(); });

function setGenrePickerOpen(open) { showSheet(open ? 'genres' : sheetShown === 'genres' ? null : sheetShown); }
genresBtn.addEventListener('click', () => setGenrePickerOpen(sheetShown !== 'genres'));
genrePickerClose.addEventListener('click', () => setGenrePickerOpen(false));
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (libSheet) closeLibrarySheet();
  else if (sheetShown) showSheet(null);
});
showGenrePicker();
moreBtn.addEventListener('click', () => showSheet(sheetShown === 'menu' ? null : 'menu'));
songMenuClose.addEventListener('click', () => showSheet(null));

// The tools follow what plays: KEEP and MORE once there's something to keep, MORE
// LIKE THIS for a song. GENRES and REPEAT are always there.
function updateKindUI() {
  const edit = currentMode === 'manual';
  const songs = edit ? manualForm === 'song' : infiniteKind === 'songs';
  nextBtn.title = edit ? 'Another from these settings' : songs ? 'Next song' : 'Next loop';
  prevBtn.title = edit ? 'Back to the start, or the one before' : songs ? 'Back to the start, or the song before' : 'The loop before';
  barNext.title = nextBtn.title;
  barPrev.title = prevBtn.title;
  keepBtn.hidden = moreBtn.hidden = edit ? !anyInstruments() : !streamPlan;
  editKeepBtn.disabled = editShareBtn.disabled = editExportBtn.disabled = keepBtn.hidden;
  likeBtn.hidden = !songs;
  editExportBtn.title = songExportBtn.title = songs ? 'Save the whole of this song as a WAV' : 'Save this loop as a WAV: one pass, that plays straight into its own start';
  if (keepBtn.hidden && sheetShown === 'menu') showSheet(null);
}

// SONGS or LOOPS, as streams: a new one, from wherever the music came from. Pressed
// while it's already the one playing, it carries on (or plays, if paused).
function setKind(kind, first = null) {
  if (kind === infiniteKind) return;
  infiniteKind = kind;
  playlist = null;
  localStorage.setItem('orrery.infinite', infiniteKind);
  streamPlan = streamEntry = null; // KEEP and MORE are for the other kind's
  if (paused) stopInfinite();
  showSource();
  if (!infiniteRunning) {
    if (first) { startOn = first; startInfinite(); }
    return;
  }
  clearPending();
  showNext(true);
  startStream((first ?? (() => played(composeInfinite())))());
}

function tuneIn(kind) {
  if (repeat === 'one') setRepeat('off'); // new ones, as the station's name says
  const from = currentMode === 'manual' || !!playlist || listEnded;
  toStreams();
  if (!from && kind === infiniteKind) {
    if (!infiniteRunning) startInfinite();
    else if (paused) resumeInfinite();
    return;
  }
  playlist = null;
  if (kind !== infiniteKind) { setKind(kind, () => played(composeInfinite())); return; }
  showSource();
  if (infiniteRunning) goTo(() => played(composeInfinite()), null);
  else startInfinite();
}
stationBtns.forEach(b => b.addEventListener('click', () => tuneIn(b.dataset.station)));
showSource();

// ─── Manual helpers ───────────────────────────────────────────────────────────
function enabledBassSubtypes()  { return BASS_SUBTYPES.filter(s  => manualEnabled[`bass:${s}`]);  }
function enabledDrumsSubtypes() { return DRUMS_SUBTYPES.filter(s => manualEnabled[`drums:${s}`]); }
// Bass plays outside activeVoices, ticked only while a bass is chosen.
function soundingVoices() { return enabledBassSubtypes().length ? [bassVoice, ...activeVoices] : [...activeVoices]; }
function manualTick() { tick({ skipBass: enabledBassSubtypes().length === 0 }); }

// Live instrument changes: swap the voices and styles, leave the rest alone.
// In a song, the same song arranged for the new instruments.
function applyManualVoices() {
  const plan = manualPlan();
  if (song.current) rearrangeSong(plan);
  else setPlanVoices(plan);
}

// A plan from a feel and a set of instrument keys: a genre's kit, for
// Infinite mode's songs. One bass and one drum style, the first enabled.
function planFromKeys(feel, keys, seed) {
  const bass  = BASS_SUBTYPES.filter(s => keys.has(`bass:${s}`));
  const drums = DRUMS_SUBTYPES.filter(s => keys.has(`drums:${s}`));
  return {
    state: { era: 0, ...feel },
    bassStyle: bass[0] ?? null,
    drumStyle: drums[0] ?? null,
    voices: [
      ...(drums.length ? ['drums'] : []),
      ...SIMPLE_VOICES.filter(({ key }) => keys.has(key)).map(({ voice }) => voice.name),
    ],
    song: { seed },
  };
}

// The arrangement the manual controls describe, as plain data (see applyPlan):
// with FORM set to SONG, the song made from it, at LENGTH or, if that's less than
// the shortest it can be, at that (see songFloor). `asSet`: at LENGTH, whatever it is.
function manualPlan(asSet = false) {
  const bassSubs = enabledBassSubtypes(), drumSubs = enabledDrumsSubtypes();
  const asSong = manualForm === 'song';
  const plan = {
    state: {
      tempo:        parseInt(bpmSlider.value, 10),
      octaveShift:  parseInt(octaveSlider.value, 10),
      rootMidi:     ROOT_BASE_MIDI + parseInt(rootSelect.value, 10),
      scaleIdx:     parseInt(scaleSelect.value, 10),
      era:          0,
      density:      parseFloat(densitySlider.value),
      brightness:   parseFloat(brightSlider.value),
      spaciousness: parseFloat(spaceSlider.value),
      harmonyLock:  parseFloat(harmonySlider.value),
      chordBeats:   parseInt(chordSlider.value, 10),
      pump:         parseFloat(pumpSlider.value),
      sweep:        parseFloat(sweepSlider.value),
      room:         roomSelect.value,
      composer:     state.composer,
      language:     state.language,
      rhythm:       state.rhythm,
    },
    // A song picks from several the same way every time, so it plays as it
    // will export.
    bassStyle: !bassSubs.length ? null : bassSubs[(asSong ? manualSongSeed : manualLoopSeed) % bassSubs.length],
    drumStyle: !drumSubs.length ? null : drumSubs[(asSong ? manualSongSeed : manualLoopSeed) % drumSubs.length],
    voices: [
      ...(drumSubs.length ? ['drums'] : []),
      ...SIMPLE_VOICES.filter(({ key }) => manualEnabled[key]).map(({ voice }) => voice.name),
    ],
    ...(asSong ? { song: {
      seed: manualSongSeed, length: songLength,
      ...(manualWriting === null ? {} : { writing: manualWriting }),
      ...(manualHook === null ? {} : { hook: manualHook }),
    } } : { loop: { seed: manualLoopSeed, length: loopLength } }),
  };
  if (asSong && !asSet) plan.song.length = Math.max(songLength, songFloor());
  return plan;
}

async function manualInit() {
  if (!await startAudio()) return false;
  const plan = manualPlan();
  applyPlan(plan);
  seePlan(plan);
  startSession(audio.ctx.currentTime + START_DELAY);
  measureLive(plan);
  return true;
}

// ─── A live song's levels ─────────────────────────────────────────────────────
// What an export measures before it renders (see songLevels in src/render.js), a
// song playing here is measured as it starts, in a renderer of its own: its level,
// so the leveller doesn't sit at the last song's gain until the first drop and then
// pull that drop down, and its build trim, so the drop lands louder than the build.
// A song measured before starts at its levels straight away; a new one eases to
// them when they come, in its intro. Only the song playing is measured: skipping on
// while one is measured measures the newest next. At half the usual sample rate,
// which reads the same level (it's a mean square of the K-weighted mix) for half
// the work.
const measured = new Map(); // plan, as JSON → { levelMs, buildTrimDb }
let measuring = null, measureNext = null; // the plan being measured, and the one after
let playingKey = null; // the song that started last, as JSON

function measureLive(plan) {
  playingKey = plan.song ? JSON.stringify(plan) : null;
  if (!plan.song) return;
  const key = playingKey;
  const known = measured.get(key) ?? (plan.song.levelMs !== undefined ? plan.song : null);
  if (known) { setSongLevels(known, false); return; }
  if (measuring) { measureNext = plan; return; }
  measuring = key;
  const { frame, ready } = openRenderer();
  ready.then(w => w.songLevels(plan, 22050))
    .then(levels => {
      measured.set(key, { levelMs: levels.levelMs, buildTrimDb: levels.buildTrimDb });
      if (measured.size > 40) measured.delete(measured.keys().next().value);
      if (song.current && playingKey === key) setSongLevels(levels);
    })
    .catch(err => console.error(err))
    .finally(() => {
      frame.remove();
      measuring = null;
      const next = measureNext;
      measureNext = null;
      if (next && playingKey === JSON.stringify(next)) measureLive(next);
    });
}

// genre_key_scale_bpm.wav, and a song's seed: each song its own file.
function exportName(plan, genre) {
  const root   = ROOT_NAMES[plan.state.rootMidi - ROOT_BASE_MIDI].replace('#', 's');
  const scale  = SCALE_LABELS[plan.state.scaleIdx].toLowerCase().replace(/\s+/g, '-');
  const tone   = toneText(plan)?.toLowerCase().replace(' → ', '-').replace(' ', '');
  const prefix = (genre ? genre.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '_' : '') + (tone ? `${tone}_` : '');
  const kind   = plan.song ? `_song-${plan.song.seed.toString(36)}`
    : plan.loop ? `_loop-${plan.loop.seed.toString(36)}_${plan.loop.length}s` : '';
  const tempo  = plan.loop ? tempoText(loopShape(plan).tempo) : plan.state.tempo;
  return `${prefix}${root}_${scale}_${tempo}bpm${kind}.wav`;
}

function muteAudio(fadeSec = 0.04) {
  if (!audio.ctx) return;
  const now = audio.ctx.currentTime;
  audio.faders.forEach(([p]) => {
    p.cancelScheduledValues(now);
    p.setValueAtTime(p.value, now);
    p.linearRampToValueAtTime(0, now + fadeSec);
  });
}

function unmuteAudio() {
  if (!audio.ctx) return;
  const now = audio.ctx.currentTime;
  audio.faders.forEach(([p, target]) => {
    p.cancelScheduledValues(now);
    p.setValueAtTime(p.value, now);
    p.linearRampToValueAtTime(target, now + 0.05);
  });
}

const showManualPlaying = on => showPlaying(on);

function stopManualPlayback() {
  manualTicks?.();
  manualTicks = null;
  clearPending();
  muteAudio();
  manualPlaying = false;
  paused = false;
  showManualPlaying(false);
  showNext(false);
  updatePlayEnabled();
  refreshPlayer();
}

// ─── Pause ────────────────────────────────────────────────────────────────────
// Pausing suspends the audio context. Its clock stops, and every note already
// scheduled waits on it, so PLAY carries on from the moment it paused: the
// same song, the same bar, the drone still held.
function pauseAudio() {
  paused = true;
  silenced = false; // (the browser's doing, pauseIfSilenced says so after)
  muteAudio(PAUSE_FADE);
  const ctx = audio.ctx;
  // Not until the fade has reached the speakers, so it doesn't click and the
  // output holds only silence; not if PLAY came first.
  setTimeout(() => { if (paused && audio.ctx === ctx) ctx.suspend().catch(() => {}); }, silentAfter(PAUSE_FADE));
}

// The output queues what the context has rendered -- `outputLatency` of it,
// a tenth of a second on built-in speakers -- and a context stopped with
// music in that queue keeps it: Safari plays it first when audio next starts,
// in this page or the next, a moment of the old music mid-phrase. So the
// context only stops once a fade has gone through the queue: `silentAfter`
// milliseconds after one `fadeSec` long begins.
const PAUSE_FADE = 0.04;
const silentAfter = fadeSec => (fadeSec + (audio.ctx.outputLatency || audio.ctx.baseLatency || 0)) * 1000 + 100;

// PLAY waits on the browser before there's sound (see ensureAudioRunning): a
// moment for a fresh context, far longer while AirPlay opens. Pressed again
// meanwhile, it's the same start -- each press used to start a session, the
// second taking the music back to the top just after the first began.
function oneStart(start) {
  let starting = null;
  return () => starting ??= start().finally(() => { starting = null; });
}

// Resolves false if there's still no sound (see ensureAudioRunning). If the
// context had to be replaced, everything scheduled went with the old one, so
// the session starts again on the new one (see resumeSession). Pressed twice
// while waiting on the browser, it's one resume.
let resuming = null;
function resumeAudio() {
  return resuming ??= (async () => {
    const ctx = audio.ctx;
    if (!await startAudio()) return false;
    paused = silenced = false;
    if (audio.ctx !== ctx) resumeSession(audio.ctx.currentTime + START_DELAY);
    return true;
  })().finally(() => { resuming = null; });
}

// ─── Following the sound ──────────────────────────────────────────────────────
// The browser can stop the sound by itself (see audioStopped), and nothing
// else would tell the controls, so they'd go on offering PAUSE over silence.
// So they pause, as a player does when a call comes in, and PLAY carries on.
// Checked on every tick, and as soon as the context changes state.
async function startAudio() {
  if (!await ensureAudioRunning()) return false;
  audio.ctx.onstatechange = pauseIfSilenced;
  unmuteAudio();
  return true;
}

function pauseIfSilenced() {
  if (paused || !audioStopped()) return;
  if (infiniteRunning) pauseInfinite();
  if (manualPlaying)   pauseManual();
  silenced = true;
  if (show.on) carryOn();
}

// With the scene alone (see show.js) there are no controls to see it's paused by, and a
// room waiting: a speaker unplugged and back, or a projector taking the sound over, and
// it plays on by itself. Tried again every few seconds, until it does or someone's here.
// Paused by a person, it stays paused.
let silenced = false, carrying = null;
function carryOn(after = 800) {
  clearTimeout(carrying);
  carrying = setTimeout(() => {
    if (!silenced || !paused || !show.on) return;
    startBtn.click();
    carryOn(5000);
  }, after);
}

// Leaving the page (a reload, a link) while it plays: the same, or the next
// page would open on the end of this one's music (see silentAfter). The page
// mutes and waits while the audio thread fills the queue with silence, then
// closes -- a busy wait, since nothing else holds a page that's going, and at
// most LEAVE_WAIT_MS of it, which covers built-in speakers and headphones.
// Back from the back-forward cache, the closed context reads as stopped, so
// the controls pause and PLAY carries on in a new one (see resumeAudio).
const LEAVE_WAIT_MS = 300;
addEventListener('pagehide', () => {
  if (!audio.ctx || audio.ctx.state === 'closed') return;
  const audible = audio.ctx.state === 'running' && audio.masterGain.gain.value > 0;
  for (const [p] of audio.faders) {
    p.cancelScheduledValues(0);
    p.value = 0;
  }
  if (audible) for (const until = performance.now() + Math.min(LEAVE_WAIT_MS, silentAfter(0)); performance.now() < until;);
  audio.ctx.close().catch(() => {});
});

// ─── Edit's music ─────────────────────────────────────────────────────────────
// PLAY / PAUSE, from the one transport (see startBtn).
function playEdit() {
  if (manualPlaying) {
    if (paused) resumeManual(); else pauseManual();
    return;
  }
  if (anyInstruments()) startManual();
}

const startManual = oneStart(async () => {
  if (!await manualInit()) return;
  manualPlaying = true;
  rememberOwn();
  showManualPlaying(true);
  showNext(true);
  manualTick();
  refreshPlayer();
  manualTicks = everyTick(manualEveryTick);
});

// From the top, playing: a new take, or this one again.
function playFromTop() {
  if (manualPlaying) stopManualPlayback();
  startManual();
}

let editDrawn = 0;
function manualEveryTick() {
  manualTick();
  // A song ends when its last chord has rung out, in the speakers: again with REPEAT 1,
  // or while EDIT is open (see onceMore).
  if (songOver() && heardTime() > transport.timeAt(song.current.end) + song.current.ring) {
    if (onceMore()) playFromTop(); else stopManualPlayback();
    return;
  }
  const t = performance.now();
  if (t - editDrawn > 100) { editDrawn = t; refreshPlayer(); }
  pauseIfSilenced();
}

function pauseManual() {
  manualTicks?.();
  manualTicks = null;
  pauseAudio();
  showManualPlaying(false);
}

async function resumeManual() {
  if (!await resumeAudio() || !manualPlaying) return;
  manualTicks ??= everyTick(manualEveryTick);
  showManualPlaying(true);
}

// NEXT in EDIT: another from your settings, as NEW makes (a new seed). PREV: back to
// the top of a song, or just after it starts, the one NEXT moved on from; a loop goes
// round anyway, so PREV is the one before, or this one from the top.
const editBack = []; // the takes NEXT moved on from, latest last
function takeOf() {
  return manualForm === 'song'
    ? { form: 'song', seed: manualSongSeed, writing: manualWriting, hook: manualHook, composer: state.composer }
    : { form: 'loop', seed: manualLoopSeed, composer: state.composer };
}
function newTake(play, btn = null) {
  editBack.push(takeOf());
  if (editBack.length > 50) editBack.shift();
  latestComposer();
  if (manualForm === 'loop') manualLoopSeed = newSeed();
  else {
    manualSongSeed = newSeed();
    manualWriting = null;
    manualHook = null;
  }
  showLength();
  if (btn) showPending(btn);
  if (play) playFromTop();
}
function takeBack(btn) {
  const p = songPosition();
  if (p && p.into > PREV_RESTARTS_AFTER) { showPending(btn); playFromTop(); return; }
  const take = editBack.findLast(x => x.form === manualForm);
  if (take) {
    editBack.splice(editBack.lastIndexOf(take), 1);
    if (take.form === 'loop') manualLoopSeed = take.seed;
    else {
      ({ seed: manualSongSeed, writing: manualWriting, hook: manualHook } = take);
    }
    state.composer = take.composer;
    showComposer();
    showLength();
  }
  showPending(btn);
  playFromTop();
}

// ─── Manual export ────────────────────────────────────────────────────────────
function encodeWav(decoded, numSamples) {
  const nCh = decoded.numberOfChannels;
  const sr  = decoded.sampleRate;
  const n   = Math.min(decoded.length, numSamples);
  const pcm = n * nCh * 2;
  const ab  = new ArrayBuffer(44 + pcm);
  const dv  = new DataView(ab);
  const s4  = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  s4(0, 'RIFF'); dv.setUint32(4, 36 + pcm, true);
  s4(8, 'WAVE'); s4(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
  dv.setUint16(22, nCh, true); dv.setUint32(24, sr, true);
  dv.setUint32(28, sr * nCh * 2, true); dv.setUint16(32, nCh * 2, true);
  dv.setUint16(34, 16, true); s4(36, 'data'); dv.setUint32(40, pcm, true);
  const chs = Array.from({ length: nCh }, (_, c) => decoded.getChannelData(c));
  let off = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < nCh; c++) {
    const x = Math.max(-1, Math.min(1, chs[c][i]));
    dv.setInt16(off, x < 0 ? x * 0x8000 : x * 0x7FFF, true);
    off += 2;
  }
  return new Blob([ab], { type: 'audio/wav' });
}

// Export renders offline in a hidden iframe (src/render.js) — its own copy
// of the engine, so live playback carries on untouched while it renders.
// The build passes the bundled renderer's filename in as __RENDER_URL__.
const RENDER_URL = typeof __RENDER_URL__ !== 'undefined' ? __RENDER_URL__ : 'src/render.js';
let exportFrame = null;

function cancelExport() {
  exportId++;
  exportFrame?.remove();
  exportFrame = null;
}

// A fresh renderer each time: module state from one render can't reach the next.
function openRenderer() {
  const frame = document.createElement('iframe');
  frame.style.display = 'none';
  frame.srcdoc = `<script type="module" src="${RENDER_URL}"></script>`;
  const ready = new Promise((res, rej) => { frame.onload = () => res(frame.contentWindow); frame.onerror = rej; });
  document.body.appendChild(frame);
  return { frame, ready };
}

async function loadRenderer() {
  const { frame, ready } = openRenderer();
  exportFrame = frame;
  return ready;
}

// A song's hook, read in a renderer of its own, which what's playing and any export can't
// reach (see transcribeHook in render.js). Without one, what it can tell from the song
// alone: its chords, and a new hook written over them.
async function hookOf(plan) {
  const { frame, ready } = openRenderer();
  try {
    return (await ready).transcribeHook(plan);
  } catch (err) {
    console.error(err);
    const sec = hookSection(songFor(plan));
    return sec && transcribe(plan, sec, []);
  } finally {
    frame.remove();
  }
}

// A song is first measured -- its first hook and the build into it, a fraction of
// the work (the first tenth of the progress) -- so the leveller starts at the song's
// level and the drop lands louder than its build (see songLevels in src/render.js).
// Null if cancelled meanwhile.
//
// A loop is always 48 kHz, video's rate. The browser renders in blocks of 128 samples,
// and an oscillator whose pitch another drives (FM, vibrato) comes out differently
// depending on where in its block it starts: so every pass has to start where the
// last one did in its block, or the FM keys and the vibratos change from pass to pass
// and the file doesn't play into itself. A second at 48 kHz is 375 blocks exactly;
// at 44.1 kHz it's 344.53.
async function renderInFrame(plan, durationSec, onProgress) {
  const sampleRate = plan.loop ? 48000 : audio.ctx?.sampleRate ?? 48000;
  const id = exportId;
  let share = 1;
  if (plan.song && plan.song.levelMs === undefined) {
    const levels = await (await loadRenderer()).songLevels(plan, sampleRate);
    exportFrame?.remove();
    if (exportId !== id) return null;
    plan = { ...plan, song: { ...plan.song, ...levels } };
    onProgress(0.1);
    share = 0.9;
  }
  const render = await loadRenderer();
  return render.renderExport(plan, durationSec, sampleRate, f => onProgress(1 - share + share * f));
}

// Renders `plan` for `durationSec` and downloads it as `filename`; `progress`
// hears how far it has got (0…1). One export at a time: `button` started it,
// and is the one that can cancel it. Resolves 'saved', 'failed' or 'cancelled'.
async function renderAndSave(plan, durationSec, filename, button, progress) {
  const myId = ++exportId;
  exporting = true;
  exportBtn = button;
  updatePlayEnabled();
  let rendered = null;
  try {
    rendered = await renderInFrame(plan, durationSec, f => { if (exportId === myId) progress(f); });
  } catch (err) {
    console.error(err);
  }
  if (exportId !== myId) return 'cancelled';
  exportFrame?.remove();
  exportFrame = null;
  exporting = false;
  exportBtn = null;
  updatePlayEnabled();
  if (!rendered) return 'failed';
  const url = URL.createObjectURL(encodeWav(rendered, rendered.length));
  const a   = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return 'saved';
}

function stopExport() {
  cancelExport();
  exporting = false;
  exportBtn = null;
  updatePlayEnabled();
}

// How long an export of `plan` runs: a loop for its LENGTH; a song for its
// own length, its last chord rung out.
function exportSeconds(plan) {
  if (plan.song) return songSeconds(songFor(plan));
  return plan.loop.length; // one pass, which plays into itself
}

// EXPORT, in MORE: the whole of the song playing (or last played), from its first
// bar, wherever it has got to; a loop's one pass, which plays straight into its own
// start. A stream's as it was heard; Edit's as its settings say. Pressed again, it
// cancels. The press's own label counts up as it renders.
// Both EXPORT buttons say the same; while it renders, the line under the title says so
// too, wherever you are (see sourceText), since a sheet closed hides its button.
const exportBtns = [songExportBtn, editExportBtn];
function showExport(text, recording, note) {
  for (const b of exportBtns) { b.textContent = text; b.classList.toggle('recording', recording); }
  exportNote = note;
  refreshPlayer();
}
async function exportWhatPlays() {
  if (exporting) {
    if (exportBtn !== songExportBtn) return;
    stopExport();
    showExport('EXPORT', false, '');
    return;
  }
  const edit = currentMode === 'manual';
  const plan = edit ? manualSong() : streamPlan;
  if (!plan || (edit && !anyInstruments())) return;
  if (!window.OfflineAudioContext) { showExport('NOT IN THIS BROWSER', false, ''); return; }
  showExport('CANCEL 0%', true, 'EXPORTING 0%');
  const done = await renderAndSave(plan, exportSeconds(plan), exportName(plan, plan.genre), songExportBtn, f => {
    showExport(`CANCEL ${Math.round(f * 100)}%`, true, `EXPORTING ${Math.round(f * 100)}%`);
  });
  if (done === 'cancelled') return;
  const said = done === 'saved' ? 'SAVED' : 'FAILED';
  showExport(said, false, done === 'saved' ? 'WAV SAVED' : 'EXPORT FAILED');
  setTimeout(() => { if (!exporting) showExport('EXPORT', false, ''); }, 1600);
}
for (const b of exportBtns) b.addEventListener('click', exportWhatPlays);

// ─── Form: a loop, or a song ──────────────────────────────────────────────────
// LOOP plays the arrangement as it is, for as long as it plays (and exports
// for LENGTH). SONG composes a song from it (see src/audio/song.js), as near
// LENGTH as whole phrases come: the instruments come and go section by
// section and the feel follows each section's energy, around the controls'
// settings. The song is its seed and length: the same until NEW SONG, RANDOMIZE
// ALL or a new LENGTH, so what plays is what exports, and a share link carries both.
function setForm(form) {
  manualForm = form;
  formBtns.forEach(b => {
    const on = b.dataset.form === form;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  newSongBtn.textContent = form === 'song' ? 'NEW SONG' : 'NEW LOOP';
  newSongBtn.title = form === 'song' ? 'Compose a different song from the same settings' : 'A different loop from the same settings';
  loopFitRow.hidden = form === 'song';
  // min and max first, so the value isn't clamped to the other form's range.
  const asSong = form === 'song';
  lengthInput.min   = asSong ? songFloor() : 5;
  lengthInput.max   = asSong ? 360 : 300;
  // By the second: a song's, so a length it drew for itself can be set again; a
  // loop's, so it can be exactly as long as the picture it's for.
  lengthInput.step  = 1;
  lengthInput.value = asSong ? songLength : loopLength;
  showLength();
}

// The shortest the song the controls describe can be: what it's composed from
// but its length, so it's worked out again only when one of those changes. With
// no instruments, the shortest song at the tempo.
let floorFor = null, floorIs = 0;
function songFloor() {
  if (!Object.values(manualEnabled).some(v => v)) return shortestSong(parseInt(bpmSlider.value, 10));
  const plan = manualPlan(true);
  const key = JSON.stringify({ ...plan, song: { ...plan.song, length: 0 } });
  if (key !== floorFor) { floorFor = key; floorIs = shortestFor(plan); }
  return floorIs;
}

// A loop's LENGTH; a song's as composed, which is LENGTH unless even the
// shortest this song can be is longer.
function showLength() {
  forgetStaleLink();
  showGenre();
  const asSong = manualForm === 'song';
  let meterName = null, fitted = null;
  if (!asSong) {
    lengthValue.textContent = `${loopLength}s`;
    fitted = loopShape(manualPlan());
    loopFit.textContent = `${fitted.bars} BAR${fitted.bars === 1 ? '' : 'S'} AT ${tempoText(fitted.tempo)} BPM`;
    followLoop();
  } else {
    // A song's LENGTH goes down to the shortest this song can be, so the length set
    // is the length it comes out. A length below it (a link's, or the tempo slowed
    // since) stays as it was, and the song is as long as it must be: the floor.
    lengthInput.min   = songFloor();
    lengthInput.value = songLength;
    const any = Object.values(manualEnabled).some(v => v);
    const s = any ? songFor(manualPlan()) : null;
    lengthValue.textContent = clock(s ? songSeconds(s) : songFloor() > songLength ? songFloor() : songLength);
    if (s && s.meter.name !== '4/4') meterName = s.meter.name;
    else if (s?.change) meterName = s.change.kind === 'bridge' ? `${s.change.meter.name} BRIDGE` : s.change.kind === 'short' ? '2/4 BAR' : '6/4 BAR';
  }
  songSummary.textContent = [
    asSong ? 'SONG' : 'LOOP',
    asSong ? lengthValue.textContent : `${loopLength}s`,
    ...(fitted ? [`${fitted.bars} BARS`, `${tempoText(fitted.tempo)} BPM`] : []),
    ...(meterName ? [meterName] : []),
    state.composer >= 2 ? 'LATEST COMPOSER' : 'ORIGINAL COMPOSER',
    ...(state.rhythm === 'auto' ? [] : [`${state.rhythm.toUpperCase()} RHYTHM`]),
  ].join(' · ');
  // While the music is Edit's, the player shows what the settings now say.
  if (currentMode === 'manual') { showKept(); updateKindUI(); refreshPlayer(); }
}

// A loop's tempo: whole, or to a tenth where it isn't (10 s of 7 bars is 168 BPM;
// 7 s of 4 bars, 137.1).
function tempoText(t) { return Math.abs(t - Math.round(t)) < 0.05 ? String(Math.round(t)) : t.toFixed(1); }

// The loop playing follows Edit's controls: a change to what it is (its chords,
// its length, a tempo that fits another number of bars) starts it again from its
// top at the next bar line (see setLoop); anything else it plays as it goes.
function followLoop() {
  if (manualForm === 'loop' && manualPlaying && loop.current) setLoop(manualPlan());
}

// From the top, in the new form or with the new song: now if playing, at
// the next PLAY if paused.
function replayManual() {
  if (!manualPlaying) return;
  const wasPaused = paused;
  stopManualPlayback();
  if (wasPaused) return;
  startManual();
}

formBtns.forEach(b => b.addEventListener('click', () => {
  if (b.dataset.form === manualForm) return;
  setForm(b.dataset.form);
  replayManual();
}));
// NEW: another from the same settings, as NEXT makes, playing if the music was.
newSongBtn.addEventListener('click', () => newTake(manualPlaying && !paused, newSongBtn));
// The other composer, same settings and same seed: from the top, to compare them.
let setAside = null; // which of the later composers ORIGINAL was pressed from, and on what
composerBtns.forEach(b => b.addEventListener('click', () => {
  const wanted = b.dataset.composer === 'new';
  if (wanted === state.composer >= 2) return;
  // Back from ORIGINAL, a song or loop has the composer it came with, not a newer one.
  const seeds = `${manualSongSeed} ${manualLoopSeed}`;
  if (!wanted) setAside = { seeds, composer: state.composer };
  state.composer = !wanted ? 1 : setAside?.seeds === seeds ? setAside.composer : LATEST_COMPOSER;
  if (wanted && state.language === 'ANY') state.language = genreOfKit(manualPlan())?.name ?? 'ANY';
  showComposer();
  showLength();
  replayManual();
}));

// The same song with the other rhythm: from the top, to compare them.
rhythmBtns.forEach(b => b.addEventListener('click', () => {
  if (b.dataset.rhythm === state.rhythm) return;
  state.rhythm = b.dataset.rhythm;
  showRhythm();
  showLength();
  replayManual();
}));

// While a song plays, the FEEL controls set the song's own feel, which each
// section then varies; set straight onto the state, a section would undo them
// at its next beat.
function syncSongFeel() {
  if (!song.current || !manualPlaying) return;
  setSongFeel({
    density:      parseFloat(densitySlider.value),
    brightness:   parseFloat(brightSlider.value),
    spaciousness: parseFloat(spaceSlider.value),
    pump:         parseFloat(pumpSlider.value),
    rootMidi:     ROOT_BASE_MIDI + parseInt(rootSelect.value, 10),
  });
}
manualUiBody.addEventListener('input', syncSongFeel);
manualUiBody.addEventListener('change', syncSongFeel);

// ─── Clear instruments ────────────────────────────────────────────────────────
clearInstrumentsBtn.addEventListener('click', () => setInstruments(new Set()));

// ─── Collapsible sections ─────────────────────────────────────────────────────
// An accordion: opening one section closes the others, which keeps the panel
// short (the collapsed ones still show their summary line). A closed section's
// controls are inert, so Tab doesn't wander into what can't be seen.
const sections = document.querySelectorAll('.collapsible-section');
function openSection(open) {
  sections.forEach(s => {
    const shut = s !== open;
    s.classList.toggle('collapsed', shut);
    s.querySelector('.section-toggle').setAttribute('aria-expanded', String(!shut));
    s.querySelector('.section-body').inert = shut;
  });
}
openSection(null);
document.querySelectorAll('.section-header').forEach(header => {
  header.addEventListener('click', e => {
    if (e.target.closest('.header-btn')) return;
    const section = header.closest('.collapsible-section');
    openSection(section.classList.contains('collapsed') ? section : null);
  });
});

// ─── Share / restore config via URL hash ─────────────────────────────────────
// The link's format lives in share.js.

function applyConfig(cfg) {
  if (!cfg) return;
  state.rootMidi     = cfg.r ?? state.rootMidi;
  state.scaleIdx     = cfg.s ?? state.scaleIdx;
  state.tempo        = cfg.t ?? state.tempo;
  state.density      = cfg.d ?? state.density;
  state.brightness   = cfg.b ?? state.brightness;
  state.spaciousness = cfg.p ?? state.spaciousness;
  state.harmonyLock  = cfg.hl ?? state.harmonyLock;
  state.chordBeats   = cfg.cb ?? state.chordBeats;
  state.pump         = cfg.pu ?? 0;
  state.sweep        = cfg.sw ?? 0;
  state.room         = cfg.rm ?? state.room;
  state.composer     = cfg.cv ?? 1;
  state.language     = cfg.lg ?? 'ANY';
  state.rhythm       = cfg.rh ?? 'auto';
  showFeel();
  setInstruments(new Set(cfg.m || []));
  // The genre it was written in, as its language names it; a link without one is CUSTOM.
  setGenreHighlight(genreButtons.get(GENRES.find(g => g.name === state.language)) ?? null);
  if (cfg.song) {
    manualSongSeed = cfg.song.seed;
    manualWriting = cfg.song.writing ?? null;
    manualHook = cfg.song.hook ?? null;
    // A link from before songs had lengths: the length the song drew itself.
    songLength = cfg.song.length ?? songFor(planFromConfig(cfg)).target;
  }
  // A loop's seed and length; one from before loops repeated has neither, and is
  // a new loop at the length set.
  if (!cfg.song) {
    manualLoopSeed = cfg.loop?.seed ?? newSeed();
    if (cfg.loop?.length) loopLength = Math.max(5, Math.min(300, cfg.loop.length));
  }
  setForm(cfg.song ? 'song' : 'loop');
}

// The configuration as a link: the controls' own feel, not the state a song
// playing varies section by section (its key lifted, its density following
// the energy).
function shareConfig() {
  const plan = manualPlan(true); // the LENGTH set: whoever opens it works out the floor alike
  return encodeConfig(manualEnabled, plan.song ?? null, plan.state, plan.loop ?? null);
}

// The address bar carries a link once one is opened or SHARE is pressed. Once
// anything changes it no longer describes what's set -- reloading or copying it
// would bring the old configuration back -- so it goes, until the next SHARE.
function forgetStaleLink() {
  if (linked === null || shareConfig() === linked) return;
  linked = null;
  history.replaceState(null, '', location.pathname + location.search);
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
// The page writes with the latest composer unless a link says otherwise. The state's
// own default stays 1, so a plan that doesn't say is played as it was written.
state.composer = LATEST_COMPOSER;
startAnimation();
setForm(manualForm);
showFeel();
showView();

// Opened with a library link: the library, saying what came, there from the start
// rather than fading in (as a song's link opens straight into Edit).
if (arrival) {
  const still = [libraryPage, document.getElementById('lib-inner'), infiniteUi, playerBar];
  for (const x of still) x.style.transition = 'none';
  setView('library');
  void libraryPage.offsetWidth;
  for (const x of still) x.style.transition = '';
}

// Opened on a link: in LISTEN, ready to play, a list of one (FROM A LINK): PLAY plays
// it; a loop goes round until paused, a song stops at its end, PLAY playing it again. Its lines say what it is before
// it plays; KEEP, SHARE and OPEN IN EDIT are there for it from the start.
function readyLink(entry) {
  const plan = planOf(entry);
  const kind = plan.loop ? 'loops' : 'songs';
  if (kind !== infiniteKind) setKind(kind);
  playlist = { kind, entries: [entry], at: 0, link: true };
  listEnded = true;
  streamPlan = plan;
  streamEntry = entry;
  const title = library.find(entry.link)?.name || titleOfPlan(plan);
  if (plan.loop) showNowPlaying(...loopLines(plan, title, null));
  else {
    const s = songFor(plan);
    showNowPlaying(title,
      nameLine([`${ROOT_NAMES[plan.state.rootMidi - ROOT_BASE_MIDI]} ${SCALE_LABELS[plan.state.scaleIdx]}`, `${plan.state.tempo} BPM`, ROOMS[plan.state.room].label]),
      `SONG · ${clock(songSeconds(s))}`, nameLine(playersOf(plan)));
  }
  showSource();
}

// Restore config from URL hash (after all UI is wired)
const _hashMatch = location.hash.match(/[#&]c=([A-Za-z0-9\-_]+)/);
if (_hashMatch) {
  const cfg = decodeConfig(_hashMatch[1]);
  const entry = cfg && (applyConfig(cfg), { ...entryFor(manualSong()), link: _hashMatch[1] });
  if (entry && planOf(entry)) {
    linked = shareConfig();
    readyLink(entry);
  } else if (cfg) {
    linked = shareConfig();
    editFrom(_hashMatch[1]);
    // A link the player can't play (a loop from before loops repeated): it's Edit's, in
    // EDIT, ready to play; there from the start rather than fading in.
    currentMode = 'manual';
    updatePlayEnabled();
    const still = [infiniteUi, manualUi, manualUi.querySelector('.page-inner'), playerBar];
    for (const el of still) el.style.transition = 'none';
    setView('edit');
    showSource();
    void manualUi.offsetWidth;
    for (const el of still) el.style.transition = '';
  }
}
