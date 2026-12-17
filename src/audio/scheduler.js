import { audio, beginSession, setEchoTime, setRoom, clearSpace, updateLowCuts, updateLevel, noteClock, gateGap, easeLevel, presetLevel, setTape, tapeFor, beginCycle } from './context.js';
import { state, tuneTo, SCALE_NAMES, TICK_MS, LOOKAHEAD, ROOT_BASE_MIDI, beat, clamp } from '../state.js';
import { seedStreams, reseedStreams, restream, newSeed, stream, within } from '../random.js';
import { harmony } from './harmony.js';
import { logChange } from './notes.js';
import { transport } from './transport.js';
import { ensemble } from './phrase.js';
import { song, composeSong, arrange, shortestOf } from './song.js';
import { barBeats, barOrigin } from './meter.js';
import { lines } from './lines.js';
import { loopShape, sameShape, loopLine, BAR } from './loop.js';
import { fxVoice } from './voices/fx.js';
import { SOLFEGGIO, toneOf, pitchOf } from './tones.js';

import { bassVoice }     from './voices/bass.js';
import { padVoice }      from './voices/pad.js';
import { melodyVoice }   from './voices/melody.js';
import { textureVoice }  from './voices/texture.js';
import { pluckVoice }    from './voices/pluck.js';
import { bellVoice }     from './voices/bell.js';
import { arpeggioVoice } from './voices/arpeggio.js';
import { malletVoice }   from './voices/mallet.js';
import { droneVoice }    from './voices/drone.js';
import { fluteVoice }    from './voices/flute.js';
import { choirVoice }    from './voices/choir.js';
import { stringsVoice }  from './voices/strings.js';
import { rhodesVoice }     from './voices/rhodes.js';
import { organVoice }      from './voices/organ.js';
import { glassVoice }      from './voices/glass.js';
import { harpVoice }       from './voices/harp.js';
import { brassVoice }      from './voices/brass.js';
import { drumsVoice }      from './voices/drums.js';
import { vibraphoneVoice } from './voices/vibraphone.js';
import { clavinetVoice }   from './voices/clavinet.js';
import { sitarVoice }      from './voices/sitar.js';
import { kalimbaVoice }    from './voices/kalimba.js';
import { supersawVoice }   from './voices/supersaw.js';
import { junoVoice }       from './voices/juno.js';
import { solinaVoice }     from './voices/solina.js';
import { synthbrassVoice } from './voices/synthbrass.js';
import { monoleadVoice }   from './voices/monolead.js';
import { stabVoice }       from './voices/stab.js';
import { voxVoice }        from './voices/vox.js';
import { sawpluckVoice }   from './voices/sawpluck.js';
import { guitarVoice }     from './voices/guitar.js';
import { pianoVoice }      from './voices/piano.js';
import { epianoVoice }     from './voices/epiano.js';
import { cowbellVoice }    from './voices/cowbell.js';
import { chipVoice }       from './voices/chip.js';
import { chiparpVoice }    from './voices/chiparp.js';
import { rockgtrVoice }    from './voices/rockgtr.js';
import { leadgtrVoice }    from './voices/leadgtr.js';
import { fmleadVoice }     from './voices/fmlead.js';
import { bowlVoice }       from './voices/bowl.js';
import { binauralVoice }   from './voices/binaural.js';
import { pumpVoice }       from './voices/pump.js';
import { sweepVoice }      from './voices/sweep.js';

export {
  bassVoice, padVoice, melodyVoice, textureVoice, pluckVoice,
  bellVoice, arpeggioVoice, malletVoice, droneVoice, fluteVoice,
  choirVoice, stringsVoice, rhodesVoice, organVoice, glassVoice,
  harpVoice, brassVoice, drumsVoice,
  vibraphoneVoice, clavinetVoice, sitarVoice, kalimbaVoice, supersawVoice,
  junoVoice, solinaVoice, synthbrassVoice, monoleadVoice,
  stabVoice, voxVoice, sawpluckVoice, guitarVoice,
  pianoVoice, epianoVoice, cowbellVoice, chipVoice, chiparpVoice,
  rockgtrVoice, leadgtrVoice, fmleadVoice, bowlVoice,
};

// ─── Orchestration ────────────────────────────────────────────────────────────
// Each voice has a role in an arrangement: a harmonic bed, a lead line, something
// that moves, some air on top. A song's sections bring them in by role (see song.js).
const ROLES = {
  bed:    [padVoice, stringsVoice, choirVoice, organVoice, droneVoice, supersawVoice, junoVoice, solinaVoice, synthbrassVoice],
  lead:   [melodyVoice, fluteVoice, brassVoice, sitarVoice, vibraphoneVoice, monoleadVoice],
  motion: [arpeggioVoice, harpVoice, pluckVoice, kalimbaVoice, malletVoice, clavinetVoice, rhodesVoice],
  air:    [bellVoice, glassVoice, textureVoice, bowlVoice],
};
// The dance voices have none: they come in with their genre's kit.
const DANCE_VOICES = [stabVoice, voxVoice, sawpluckVoice, guitarVoice, pianoVoice, epianoVoice, cowbellVoice, chipVoice, chiparpVoice, rockgtrVoice, leadgtrVoice, fmleadVoice];
const ALL_VOICES = [bassVoice, drumsVoice, ...Object.values(ROLES).flat(), ...DANCE_VOICES];

export let activeVoices = [];

// The plan the engine has, for the visuals' director, which chooses by it (see
// visuals/auto.js): LOOPS' next loop's from the moment it's scheduled.
export const playing = { plan: null };

// A manual-mode arrangement as plain data, so the export renderer (its own
// copy of the engine, in an iframe) can play exactly what the controls say.
// { state: {...fields}, bassStyle, drumStyle, voices: [names], song?: { seed } }
// With `song`, the plan is a song's: it's composed from the plan and the seed
// (see song.js), and the voices are its instruments, which the conductor
// brings in and out section by section.
// With `loop` ({ seed, length }), a loop's: a whole number of bars that plays the
// same every time round, at the tempo that fits them into its length (see loop.js).
export function applyPlan(plan) {
  playing.plan = plan;
  Object.assign(state, plan.state);
  if (plan.bassStyle) bassVoice.setStyle(plan.bassStyle);
  if (plan.drumStyle) drumsVoice.setStyle(plan.drumStyle);
  loop.current = loop.next = loop.supply = null;
  loop.bass = !!plan.bassStyle;
  heardPasses.length = 0;
  endCycle();
  if (plan.song) {
    song.current = composeSong(plan, roleOf);
    song.current.buildTrimDb = plan.song.buildTrimDb ?? 0;
    song.base = { ...state };
    setActiveVoices([]);
  } else {
    song.current = null;
    if (plan.loop) {
      loop.current = loopShape(plan);
      state.tempo = loop.current.tempo;
    }
    setActiveVoices(voicesNamed(plan.voices));
  }
}

// The instruments and styles a plan names, for what's playing now, whatever it is:
// Edit's instruments changed while a loop plays.
export function setPlanVoices(plan) {
  playing.plan = plan;
  loop.bass = !!plan.bassStyle;
  if (plan.bassStyle) bassVoice.setStyle(plan.bassStyle);
  if (plan.drumStyle) drumsVoice.setStyle(plan.drumStyle);
  setActiveVoices(voicesNamed(plan.voices));
}

const voicesNamed = names => names.map(n => ALL_VOICES.find(v => v.name === n)).filter(Boolean);
const roleOf = name => ALL_VOICES.find(v => v.name === name)?.role ?? null;

// The song a plan describes, without playing it: for its length and sections.
export const songFor = plan => composeSong(plan, roleOf);
// The shortest the song a plan describes can be, in whole seconds (see shortestOf).
export const shortestFor = plan => shortestOf(plan, roleOf);

export function setActiveVoices(voices) {
  activeVoices = voices;
  ensemble.leads = voices.filter(v => v.role === 'lead').map(v => v.name);
  lines.follow(voices.map(v => v.name));
}

// A loop has no song to write its hook: it writes one for its own chords,
// and whoever can carry it has it, from beat `at`.
function writeFreeLine(at) {
  if (state.composer < 2 || song.current) return;
  lines.setFree(loopLine(stream('writing'), state, harmony.written.tokens), at, activeVoices.map(v => v.name), state.language);
}

// ─── Tuning ───────────────────────────────────────────────────────────────────
// AURA's band tuned to the solfeggio tone of its key (see tones.js), every other at
// A = 440. In a song, the tone of its own key `lifted` semitones up: the section's lift,
// or over the bar that prepares one, the key to come. Each tick too, since Edit moves the
// key and genre between ticks.
let lifted = 0;
function retune() {
  const aura = state.language === SOLFEGGIO;
  tuneTo(aura ? pitchOf(toneOf(song.current ? song.base.rootMidi : state.rootMidi, state.scaleIdx, song.current ? lifted : 0)) : 1);
}

// ─── Session ──────────────────────────────────────────────────────────────────
// Beat `from` (0, the start) falls at audio time `t`. Fresh buses, a fresh
// chord progression, and every voice re-enters on the grid. A song's session
// takes the song's seed, so it plays the same every time; any other, a fresh
// one. A song can start partway, at a section's first beat: each section is
// seeded on its own, so it plays as it would have (see levelOfSong in render.js).
export function startSession(t, from = 0) {
  restart(t, from);
  logChange(t);
}

function restart(t, from) {
  seedStreams(song.current ? song.current.seed : loop.current ? loop.current.seed : newSeed());
  beginSession();
  transport.start(t, from);
  setEchoTime(beat() * 0.75, t);
  if (loop.current) harmony.setForm(loop.current.prog, loop.current.colours, 0);
  else harmony.reroll(0);
  ensemble.reset();
  ensemble.hold = state.composer >= 2; // composer 2's motifs hold for a section
  lines.clear();
  writeFreeLine(0);
  for (const v of ALL_VOICES) v.reset();
  if (state.composer >= 2 && !song.current) bassVoice.newSection(); // a song's sections do this
  pumpVoice.reset();
  sweepVoice.reset();
  fxVoice.reset();
  binauralVoice.reset();
  lifted = 0;
  retune();
  songBeat = from;
  songBass = false;
  heard = null;
  audio.level.holdsAt = song.current ? levelHoldsAt : null;
  const g = audio.sectionGain.gain;
  g.cancelScheduledValues(0);
  g.setValueAtTime(1, t);
  trimmed = null;
  if (loop.current) { loop.passes = 0; enterPass(); }
}

// ─── Changes ──────────────────────────────────────────────────────────────────
// Beat position at which a change of arrangement made now is heard in full,
// given the voices sounding before it. A voice that joins waits for its next
// `entry` grid line (a bar for drums and most leads, a beat for the rest);
// anything else -- a new key, tempo or style, a voice dropping out -- is
// heard as soon as the notes already scheduled have played.
export function changeLandsAt(before, after) {
  const now = audio.ctx.currentTime;
  let at = transport.beatAt(now + LOOKAHEAD);
  for (const v of after) if (!before.includes(v)) at = Math.max(at, (v.entry === 'bar' ? transport.nextBeat(now, barBeats(), barOrigin()) : transport.nextBeat(now, v.entry)));
  // Another loop waiting for its bar line (see setLoop) is heard from there.
  if (pending()) at = Math.max(at, loop.nextAt);
  return at;
}

// ─── Song ─────────────────────────────────────────────────────────────────────
// The conductor: plays the loaded song (song.current) beat by beat. Like an
// loop's end, every voice is run up to the beat first, then the beat is
// applied, so nothing is scheduled with the last section's chords or players.
// At a section's first beat: its chords and instruments, every voice
// restarting there, and every random stream reseeded from the kind of section
// it is, so each verse, chorus or drop plays what the first one did. Every
// beat: the feel, from the section's energy and the song's own (song.base).
// Near a build's end, the chord it holds (see BUILDS in song.js).
let songBeat = 0;     // the next beat the conductor acts on
let songBass = false; // whether the bass plays in this section

// It acts on every beat, or every half beat in a meter whose bars end on one (7/8),
// so a section that starts mid-beat still starts.
function conduct(now, skipBass) {
  const end = song.current.end;
  const step = barBeats() % 1 ? 0.5 : 1;
  while (songBeat <= end && transport.timeAt(songBeat) < now + LOOKAHEAD) {
    runVoices(now, transport.timeAt(songBeat), skipBass || !songBass);
    onBeat(songBeat);
    songBeat += step;
  }
  runVoices(now, now + LOOKAHEAD, skipBass || !songBass);
}

function onBeat(b) {
  if (b === song.current.end) {
    // Over: nobody starts another note, and long notes (the drone) let go. A song
    // that ends on a stop lets go of everything: the band has stopped, and only
    // the room rings.
    if (song.current.ending === 'stop') for (const v of [...sounding(false).keys(), binauralVoice]) v.release(transport.timeAt(b));
    setActiveVoices([]);
    songBass = false;
    ensemble.hold = false;
    lines.clear();
    for (const v of ALL_VOICES) v.reset(b);
    return;
  }
  const sec = song.sectionAt(b);
  if (b === sec.start) enterSection(sec, b);
  setFeel(song.energyAt(sec, b));
  if (b === sec.holdFrom && !sec.turnFrom) harmony.setForm([sec.build.hold], [0.5], b);
  if (b === sec.turnFrom) {
    harmony.setForm([sec.turn], null, b);
    lifted = song.sectionAt(sec.start + sec.beats)?.shift ?? lifted;
    retune();
  }
  const end = sec.start + sec.beats;
  if (sec.gap && b === end - sec.gap) gateGap(transport.timeAt(b), transport.timeAt(end));
}

// Where a section's lines stop (see lines.set).
// A 6/4 bar's held beats are the chords' alone too (see changeFor in song.js).
const restOf = sec => Math.min(state.composer >= 4 && sec.turnFrom != null ? sec.turnFrom : Infinity, sec.extraFrom ?? Infinity);

// A build is turned down by the song's buildTrimDb (see songLevels in render.js), so
// the drop lands louder than its last bars: eased down over its first two bars,
// while the build is still thin, and straight back up on the next section's
// downbeat, under the drop's impact.
let trimmed = null; // the gain a build was turned down to, or null

function trimFor(sec, b) {
  const g = audio.sectionGain.gain, t = transport.timeAt(b);
  const trim = sec.build ? song.current.buildTrimDb : 0;
  if (trim < 0) {
    g.cancelScheduledValues(t);
    g.setValueAtTime(1, t);
    trimmed = 10 ** (trim / 20);
    g.linearRampToValueAtTime(trimmed, transport.timeAt(b + Math.min(8, sec.beats / 2)));
  } else if (trimmed !== null) {
    g.cancelScheduledValues(t - 0.02);
    g.setValueAtTime(trimmed, t - 0.02); // where the ramp ended: a build is longer than it
    g.linearRampToValueAtTime(1, t);
    trimmed = null;
  }
}

function enterSection(sec, b) {
  // In a song that changes meter, this section's meter and the bars it counts from.
  if (song.current.change) song.current.now = { meter: sec.meter ?? song.current.meter, grid: { at: sec.start, bar: sec.bar0 } };
  trimFor(sec, b);
  reseedStreams(sec.kind);
  // A build that teases the hook plays its motif, as the drop will.
  const hook = sec.hook || !!sec.build?.tease;
  restream('ensemble', hook ? 'hook' : sec.kind);
  state.rootMidi = ROOT_BASE_MIDI + ((song.base.rootMidi - ROOT_BASE_MIDI + sec.shift) % 12 + 12) % 12;
  lifted = sec.shift;
  retune();
  harmony.setForm(sec.prog, sec.colours, b);
  // A 6/4 bar's last two beats hold its chord: set now, so a voice looking ahead to
  // them (a Rhodes anticipating the next chord) already sees it held.
  if (sec.extraFrom != null && !sec.turnFrom) harmony.hold(sec.extraFrom, sec.start + sec.beats);
  ensemble.reset();
  ensemble.hold = hook || state.composer >= 2;
  lines.set(sec.lines, b, sec.beats, sec.shift, restOf(sec));
  setActiveVoices(voicesNamed(sec.voices));
  songBass = sec.bass;
  for (const v of ALL_VOICES) v.reset(b);
  bassVoice.newSection();
  fxVoice.reset(b);
  binauralVoice.reset(b);
}

// Fuller, brighter, drier and pumping harder the higher the energy.
function setFeel(e) {
  const f = song.base;
  state.density      = clamp(f.density * (0.4 + 0.7 * e), 0.05, 1);
  state.brightness   = clamp(f.brightness + (e - 0.7) * 0.5, 0.05, 0.95);
  state.spaciousness = clamp(f.spaciousness + (0.6 - e) * 0.25, 0.05, 0.95);
  state.pump         = f.pump * clamp((e - 0.3) / 0.5, 0, 1);
}

// The leveller sets a song's level from its hook sections -- choruses, drops,
// the top of a swell -- and holds still through the rest (see rideLevel), so
// an intro stays quieter than a drop, a build grows into it, and one song's
// choruses are about as loud as the next one's.
function levelHoldsAt(t) {
  const b = transport.beatAt(t), sec = song.sectionAt(b);
  return !sec || !sec.hook || song.energyAt(sec, b) < 0.6;
}

// A live song's levels, measured once it had started (see songLevels in render.js
// and main.js): the build trim for builds still to come, and the leveller eased to
// the song's level if it hasn't yet heard a hook of its own to set it by.
// `ease` false: the song has only just started, so the leveller goes straight there.
export function setSongLevels({ levelMs, buildTrimDb }, ease = true) {
  const s = song.current;
  if (!s) return;
  s.buildTrimDb = buildTrimDb ?? 0;
  const first = s.sections.find(x => x.hook && x.energy[0] >= 0.6);
  if (!levelMs || !first || songBeat >= first.start) return;
  if (ease) easeLevel(levelMs, audio.ctx.currentTime);
  else presetLevel(levelMs);
}

// Whether the loaded song has played its last chord.
export const songOver = () => !!song.current && songBeat > song.current.end;

// The session again where it was paused, on a new audio context: the old one's
// clock died while paused (the output device changed) and took everything
// scheduled with it. A song starts again from the top of the section it had
// reached, which plays as it did (each section is seeded on its own); a loop
// from its top.
export function resumeSession(t) {
  const s = song.current;
  const sec = s && song.sectionAt(Math.min(songBeat, s.end) - 1);
  restart(t, sec ? sec.start : 0); // the same music, so no change to log
}

// The song's own feel and key, which the sections vary from: Edit mode's
// controls, moved while it plays.
export function setSongFeel(fields) {
  if (!song.current) return;
  Object.assign(song.base, fields);
  if ('rootMidi' in fields) {
    const sec = song.sectionAt(songBeat - 1);
    state.rootMidi = ROOT_BASE_MIDI + ((fields.rootMidi - ROOT_BASE_MIDI + (sec?.shift ?? 0)) % 12 + 12) % 12;
  }
}

// New instruments for the song playing: the same song, arranged for them.
export function rearrangeSong(plan) {
  if (plan.bassStyle) bassVoice.setStyle(plan.bassStyle);
  if (plan.drumStyle) drumsVoice.setStyle(plan.drumStyle);
  arrange(song.current, plan, roleOf);
  const sec = song.sectionAt(songBeat - 1);
  if (!sec) return;
  lines.set(sec.lines, sec.start, sec.beats, sec.shift, restOf(sec));
  setActiveVoices(voicesNamed(sec.voices));
  songBass = sec.bass;
}

// ─── Loop ─────────────────────────────────────────────────────────────────────
// A loop's passes (see loop.js). Each runs from beat 0 to the loop's length. At
// its end every voice is run up to it, as at a song's section; then the clock counts
// from beat 0 again (transport.restartAt), and the pass starts as the first did:
// the random streams from the loop's seed, the chords from the top, the hook
// written again (the same, from the same stream), and every voice restarting on
// beat 0. Whatever counts bars -- a drum fill every fourth, the sweep's sixteen,
// a bass figure's second bar -- counts the same bars each time round, so a pass
// plays what the last did. Only what's still ringing from the last pass is new to
// the first, which is why an export plays a few passes and keeps the last (see
// render.js). The room isn't touched: the tails ring on into the next pass.
//
// A change to the loop itself (another seed, length or chords, a tempo that fits
// another number of bars) waits for the next bar line, and the loop starts again
// from its top there with it (see setLoop).
//
// LOOPS, one loop after another, hands over to the next whole: its genre, key, feel
// and instruments as well as its shape, all at its first beat. What
// comes next is asked for then, not before (see queueLoop), so the history moves on
// when the music does.
export const loop = {
  current: null, // its shape (see loopShape), or null: not a loop
  next: null,    // a shape to start at `nextAt` (a beat), or null
  nextAt: 0,
  supply: null,  // or, for LOOPS: what gives the next loop's plan at `nextAt`
  passes: 0,     // passes begun since it started
  bass: true,    // whether it has a bass: LOOPS' plans say, at their own first beat
};

const pending = () => loop.next !== null || loop.supply !== null;

function conductLoop(now, skipBass) {
  for (;;) {
    const end = pending() ? loop.nextAt : loop.current.beats;
    if (!(transport.timeAt(end) < now + LOOKAHEAD)) break;
    runVoices(now, transport.timeAt(end), skipBass || !loop.bass);
    const t = transport.timeAt(end);
    if (pending()) {
      for (const v of [...sounding(skipBass || !loop.bass).keys(), binauralVoice]) v.release(t);
      if (loop.supply) {
        const supply = loop.supply;
        loop.supply = null;
        takeOver(supply(t), t);
      } else {
        loop.current = loop.next;
        loop.next = null;
      }
      loop.passes = 0;
      seedStreams(loop.current.seed);
      state.tempo = loop.current.tempo;
    }
    transport.restartAt(t);
    setEchoTime(beat() * 0.75, t);
    enterPass();
  }
  runVoices(now, now + LOOKAHEAD, skipBass || !loop.bass);
}

// Another of LOOPS' loops, whole, from audio time `t`: its plan's feel, kit and
// shape. The room it asks for takes over there as the last one's tail rings out
// (see setRoom), and the visuals hear the key change then (see logChange).
function takeOver(plan, t) {
  const era = state.era;
  Object.assign(state, plan.state);
  state.era = era + 1; // the visuals' palette moves on (see animate.js)
  setPlanVoices(plan);
  retune();
  loop.current = loopShape(plan);
  setRoom(state.room, t);
  setTape(tapeFor(state.language), t);
  logChange(t);
}

// LOOPS' next loop: at beat `at` (the end of the pass, or NEXT's bar line, see
// nextBar), whatever `supply(t)` gives then, `t` being the audio time it starts at.
// Asked again before it's played, the sooner of the two beats and the later supply.
export function queueLoop(at, supply) {
  if (!loop.current || !audio.started) return;
  loop.nextAt = loop.supply ? Math.min(loop.nextAt, at) : at;
  loop.supply = supply;
  loop.next = null;
}

// The next bar line that nothing has been scheduled past, as a beat of this pass: at
// the latest, the pass's end. (The pass can have come within the lookahead of its end
// since the last tick, and a beat past it would never come: it starts again at 0.)
export function nextBar() {
  const at = transport.nextBeat(audio.ctx.currentTime + LOOKAHEAD, BAR);
  return loop.current ? Math.min(at, loop.current.beats) : at;
}

// Nothing queued: the loop playing goes round for good (Edit, taking it over).
export function holdLoop() {
  loop.supply = null;
  loop.next = null;
}

// The beat a queued loop starts on, or null.
export const loopDue = () => (pending() ? loop.nextAt : null);

// The top of a pass, at beat 0. Everything drawn here outside a voice draws from
// the loop's own stream, so nothing comes from Math.random.
function enterPass() {
  const l = loop.current;
  loop.passes++;
  beginCycle(transport.timeAt(0), l.seconds);
  heardPasses.push({ from: transport.timeAt(0), seconds: l.seconds, pass: loop.passes });
  if (heardPasses.length > 8) heardPasses.shift();
  within(stream('loop'), () => {
    reseedStreams('loop');
    harmony.setForm(l.prog, l.colours, 0);
    harmony.setCycle(l.beats);
    ensemble.reset();
    ensemble.hold = state.composer >= 2;
    lines.clear();
    writeFreeLine(0);
    for (const v of ALL_VOICES) v.reset(0);
    bassVoice.newSection(); // every composer: composer 1's bass mutates its pattern bar by bar
    pumpVoice.reset(0);
    sweepVoice.reset(0);
    binauralVoice.reset(0);
  });
}

// No loop: free modulation reads audio time again (see cycleTime).
const endCycle = () => beginCycle(audio.ctx?.currentTime ?? 0, null);

// Another shape for the loop playing (Edit's controls, NEW LOOP): from the next bar
// line, from its top. The same shape changes nothing.
export function setLoop(plan) {
  if (!loop.current || !audio.started) return;
  const shape = loopShape(plan);
  if (sameShape(shape, loop.next ?? loop.current)) return;
  loop.supply = null;
  loop.next = shape;
  loop.nextAt = nextBar();
}

// How far into its pass the loop being heard at audio time `t` is, in seconds, and how
// long that pass is. What's heard is behind what's scheduled (two seconds over
// AirPlay), so it can be a pass of the loop before a change, another length.
const heardPasses = []; // { from: audio time, seconds }, the last few passes begun, newest last
export function loopPosition(t) {
  if (!loop.current) return null;
  const p = heardPasses.findLast(x => x.from <= t + 1e-9) ?? heardPasses[0];
  if (!p) return { into: 0, seconds: loop.current.seconds, pass: 1 };
  return { into: Math.min(p.seconds, Math.max(0, t - p.from)), seconds: p.seconds, pass: p.pass };
}

// ─── Letting go ───────────────────────────────────────────────────────────────
// A change made between ticks -- Edit's controls, live -- can leave notes ringing
// that no longer belong: a pad's sixteen-beat chord in the old key, a shimmer
// from an instrument that has gone. Each tick compares what it plays with what
// the last one left playing, and lets go (see voice.release) of any voice that
// has left or changed style, and of all of them if the octave or chord length
// moved. If the key, mode, genre or composer moved, it's another loop: the room
// starts again empty as well, so the old one's tail doesn't hang on under it
// (see clearSpace). The release falls where the last tick's scheduling stopped,
// so nothing scheduled since the change is touched. The scheduler's own changes
// (another of LOOPS' loops, a song's section) happen inside a tick, so this doesn't
// see them: a loop lets go itself (see conductLoop), and a song's sections end on
// their chords.
let heard = null; // { key, grid, voices: Map(voice → style), to } as the last tick left them
const keyOf  = () => [state.rootMidi, state.scaleIdx, state.language, state.composer].join();
const gridOf = () => [state.octaveShift, state.chordBeats].join();

function sounding(skipBass) {
  const out = new Map(activeVoices.map(v => [v, v.style ?? null]));
  if (!skipBass && (!song.current || songBass)) out.set(bassVoice, bassVoice.style);
  return out;
}

function letGoOfChanges(now, skipBass) {
  if (!heard) return;
  const t = Math.max(now, heard.to), playing = sounding(skipBass);
  const another = keyOf() !== heard.key, moved = another || gridOf() !== heard.grid;
  for (const [v, style] of heard.voices) if (moved || playing.get(v) !== style) v.release(t);
  if (another) { binauralVoice.release(t); clearSpace(t); }
}

// ─── Tick ─────────────────────────────────────────────────────────────────────
function runVoices(now, horizon, skipBass) {
  pumpVoice.tick(now, horizon);
  sweepVoice.tick(now, horizon);
  if (song.current) fxVoice.tick(now, horizon);
  binauralVoice.tick(now, horizon);
  if (!skipBass) bassVoice.tick(now, horizon);
  for (const v of activeVoices) v.tick(now, horizon);
}

export function tick({ skipBass = false } = {}) {
  if (!audio.started) return;
  if (loop.current && !song.current && !loop.bass) skipBass = true; // a loop with none
  const now = audio.ctx.currentTime;
  updateLowCuts(!skipBass && (!song.current || songBass));
  updateLevel();
  noteClock();
  setTape(tapeFor(state.language), now);
  retune();

  letGoOfChanges(now, skipBass);
  if (transport.tick(now)) setEchoTime(beat() * 0.75, now);
  harmony.tick(now);

  if (song.current) conduct(now, skipBass);
  else if (loop.current) conductLoop(now, skipBass);
  else runVoices(now, now + LOOKAHEAD, skipBass); // neither: an old loop link's plan, as it was
  heard = { key: keyOf(), grid: gridOf(), voices: sounding(skipBass), to: now + LOOKAHEAD };
}

export { TICK_MS };
