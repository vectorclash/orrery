import { audio, heardTime } from '../audio/context.js';
import { song } from '../audio/song.js';
import { loop, playing } from '../audio/scheduler.js';
import { transport } from '../audio/transport.js';
import { camera, detail, fitWindow, renderer, scene } from './scene.js';
import { mirrors } from './mirrors.js';
import { directed } from './animate.js';
import { post } from './post.js';
import { chain, fx } from '../video/fx.js';
import { updateWarp } from '../video/warp.js';
import { planVideo, directScene, direct, rebaseDirector, blendPose, ease, styleFor, intensityFor, sceneTime } from '../video/director.js';

// ─── AUTO: the music video, live ──────────────────────────────────────────────
// The video maker's director (video/director.js), directing the live view: the camera
// and the looks, following each song's sections as it plays. Simpler than the studio's:
// the orrery as it is, the kaleidoscope, the 2D mirror, the squares, hexagons and
// triangles, the 3D mirrors, and the warp's streaks as the camera flies in (LOOK_AS),
// and of the effects only the moments a drop
// brings -- a flash, the camera punching in, the world slowing before it (KEEP). The
// studio's other effects blurred the live picture, and cost the machine more than they
// gave. A song is
// composed whole before its first note, so its film can be too: the moment the engine
// has the next song, that's planned, and it takes over when the song's first beat
// reaches the speakers. It's the film the studio makes of the same song on AUTO,
// but for what a room doesn't want: no fade to black between songs, no flying off
// at each one's end to fly in again at the next (an intro is shot as a verse, an
// outro as a breakdown: see EDGE_AS in director.js), and no widescreen bars. The
// camera stays in the room, as at a DJ's set, not a film's start and end: out of a
// song that winds down, the shot and the look go on through the next one's intro,
// changing only at its first verse or drop; a song that stops dead, or is skipped,
// is cut from on the next one's first beat (see take).
//
// A loop has no sections, so it gets phrases, about eight bars each (sixteen in the
// styles that glide), a whole number of passes or part of one, taking turns at being a
// verse, a chorus, a breakdown (ROUND): in the styles that cut, every new loop is a cut.
//
// Everything comes in and goes out over MIX seconds: on, the camera glides from its
// orbit to the film's shot as the look dissolves in; off, or paused, back again. The
// passes are only there while it's on, and loaded the first time it is (see setVisual
// in main.js).
//
// It keeps up with the machine it's on (see govern): where frames come late for a few
// seconds, it draws fewer pixels, and the 3D mirrors with fewer copies.

const MIX = 1.4;    // seconds to come in or go out
const ENTER = 3.5;  // seconds the camera takes from one song's last shot to the next one's first
const SLOW = 0.85;  // how far the world slows in the silence before a drop (1: to a stop)
const ROUND = ['mid', 'peak', 'low', 'peak', 'break', 'peak'];
const STRUCK = new Set(['button', 'stop']); // the endings with no winding down (song.js)

const STILL = matchMedia('(prefers-reduced-motion: reduce)');

// The studio's looks as the live view shows them: its shards as the kaleidoscope, and
// its tunnel as a flight in (the warp); the rest as they are.
const LOOK_AS = { shards: 'kaleidoscope', tunnel: 'warp' };
// The effects it has: the warp's streaks, and the flash as a drop lands. (Slow motion is
// the scene's clock, see before; the punch and shake are the camera's.)
const KEEP = new Set(['warp', 'flash']);

let wanted = false;  // AUTO chosen
let mix = 0;         // how far it has come in: 0 the plain view, 1 all the film's
let film = null;     // what's being heard: { plan, cut, intensity }
let coming = [];     // planned and not yet heard, oldest first
let clock = null;    // the audio time heard, smoothed (see listen)
let mirrorsWere = false;

export const auto = {
  get on() { return wanted; },
  set(on) {
    if (on === wanted) return;
    wanted = on;
    if (on && !directed.after) start();
  },
  // For looking at from the console, and the tests.
  get about() {
    return film && { style: film.style, t: film.t, shot: film.shot, looks: film.plan.shots.map(x => x.look), mix, tier, coming: coming.length, pixels: renderer.domElement.width * renderer.domElement.height };
  },
};

// ─── On and off ───────────────────────────────────────────────────────────────
// Every shader it may need, compiled before it comes in: the first time a look or an
// effect showed would stall the picture otherwise, and the music with it, on the beat.
let warm = null, ready = false;
const warmUp = async () => {
  await renderer.compileAsync(scene, camera); // the 3D mirrors' and the warp's
  await chain.warmGently();
  ready = true;
};

function start() {
  warm ??= warmUp().catch(err => { console.error(err); ready = true; });
  mirrorsWere = mirrors.on;
  seen = null; film = null; coming = []; clock = null;
  mix = 0;
  resetGovernor();
  directed.before = before;
  directed.after = after;
}

function stop() {
  directed.before = directed.after = null;
  post.chain = null;
  quiet();
  updateWarp(0); // out of the scene
  chain.clearTrails();
  mirrors.on = mirrorsWere;
  camera.up.set(0, 1, 0);
  if (camera.fov !== 60) { camera.fov = 60; camera.updateProjectionMatrix(); }
  if (detail.most !== Infinity) { detail.most = Infinity; fitWindow(); }
}

// Every effect at nothing, and the frame unfolded.
function quiet() {
  for (const k in fx) if (typeof fx[k] === 'number') fx[k] = 0;
  fx.warpSpeed = 1;
  fx.look.from = fx.look.to = 'orrery';
  fx.look.mix = 1;
}

// ─── What's playing ───────────────────────────────────────────────────────────
// The engine's music, as it changes: another song or loop, another pass, the tempo
// moved in EDIT. `seen` is it as last looked at.
let seen = null;

function follow() {
  if (!audio.started || !playing.plan) return;
  const t0 = transport.timeAt(0), spb = transport.timeAt(1) - t0;
  // (An old link's loop has no passes: one phrase after another.)
  if (!song.current && !loop.current && film && !film.song && !coming.length && clock > film.until - 0.5) coming.push(phrase(film.until, spb, Infinity));
  const now = { count: transport.count, song: song.current, loop: loop.current, t0, spb };
  const was = seen;
  if (was && was.count === now.count && was.song === now.song && was.loop === now.loop
    && Math.abs(was.t0 - t0) < 0.004 && Math.abs(was.spb - spb) < 1e-6) return;
  seen = now;
  if (song.current) {
    const same = was?.song === now.song && was.count === now.count; // only the tempo moved
    const f = filmOf({ cut: t0, duration: song.current.seconds }, song.current.seed, 0, spb);
    if (same && film) { if (coming.length) coming[coming.length - 1] = f; else take(f, true); }
    else { endAt(coming.at(-1) ?? film, f); coming.push(f); }
    return;
  }
  const beats = loop.current?.beats ?? Infinity;
  // A pass of the loop the phrase being filmed already covers.
  const last = coming.at(-1) ?? film;
  if (was && !was.song && was.loop === now.loop && last?.until > t0 + spb && Math.abs(was.spb - spb) < 1e-6 && was.count !== now.count) return;
  const f = phrase(t0, spb, beats);
  endAt(last, f);
  coming.push(f);
}

// Film `prev` ends where `f` starts: a shot of it that would start in its last half
// second never does, the one before held on instead. A skip lands on a bar line, where
// the old song's next section may start a moment before the new one's heard, and that
// was a shot of a frame or two before the cut.
function endAt(prev, f) {
  if (!prev) return;
  const end = f.cut - prev.cut, { shots } = prev.plan;
  const begun = prev === film ? prev.t : -Infinity; // one already showing stays
  while (shots.length > 1 && shots.at(-1).t0 > end - 0.5 && shots.at(-1).t0 > begun) shots.pop();
}

let round = 0; // whose turn it is, of ROUND
// The next phrase of a loop, from a pass's start at audio time `cut`: as many whole
// passes as come nearest a phrase, or a long pass in as many phrases as fit.
function phrase(cut, spb, beats) {
  const style = styleOf(), want = style === 'DRIFT' || style === 'CINEMA' ? 64 : 32;
  const free = !Number.isFinite(beats);
  const length = free ? 4 * want : beats * Math.max(1, Math.round(want / beats));
  const n = Math.max(1, Math.round(length / want)), each = Math.max(16, 4 * Math.round(length / n / 4));
  const sections = [];
  for (let b = 0; b < length - 1e-6;) {
    const end = length - (b + each) < 16 ? length : b + each;
    const role = ROUND[round++ % ROUND.length];
    sections.push({ kind: role, role, start: b, beats: end - b, t0: b * spb, t1: end * spb, impact: false, gap: 0, shift: 0 });
    b = end;
  }
  return filmOf({ cut, duration: length * spb, sections }, loop.current?.seed ?? 0, round, spb);
}

const styleOf = () => (STILL.matches ? 'DRIFT' : styleFor(playing.plan));

function filmOf(take, seed, variant, spb) {
  const style = styleOf();
  const plan = planVideo(take, { style, look: 'song', camera: 'directed', seed, variant, lookAs: LOOK_AS, edges: false });
  const of = song.current;
  plan.live = { beatAt: t => t / spb, song: of, enter: 0, dissolve: 0, from: null, through };
  return { plan, style, cut: take.cut, until: take.cut + take.duration, song: of, intensity: intensityFor(playing.plan), t: 0, shot: null };
}

// On to film `f`. `same`: the one that was playing, timed afresh.
function take(f, same = false) {
  const { plan } = f;
  if (film) {
    const t = clock - f.cut;
    rebaseDirector(f.cut - film.cut);
    if (!same) {
      // From wherever the camera is, still going the way it was going and coming to
      // rest, into the first shot: another song's, or a gliding style's next phrase.
      // In a style that cuts, a loop's next phrase is a cut, on its bar line. And a
      // song that was struck off (a button, a stop: see song.js) or skipped is cut
      // from, on the next one's first beat, the look with it, as the band stopped.
      const cut = film.song && (STRUCK.has(film.song.ending) || f.cut < film.until - 1);
      // Otherwise, out of a song that wound down into another's intro, nothing changes
      // at all: the shot and the look go on through the intro as they were, as a DJ's
      // mix goes on, and the new song's first change is at its first verse or drop.
      const first = plan.shots[0], was = film.shot;
      if (!cut && film.song && first?.sec.role === 'intro' && was) {
        const d = f.cut - film.cut; // the old film's times in the new one's
        Object.assign(first, { kind: was.kind, k: was.k, symmetry: was.symmetry, look: was.look, lookFrom: was.lookFrom,
          t0: was.t0 - d, span: was.span ?? was.t1 - was.t0 });
        f.shot = was;
        film = f;
        return;
      }
      const glide = cut ? 0 : f.song || film.song ? ENTER : plan.style.glide;
      if (glide && pose) {
        const p = pose, v = { ...speed }; // as they are now
        const on = (k, s) => p[k] + v[k] * (1 - Math.exp(-s));
        plan.live.enter = Math.max(0, t) + glide;
        plan.live.dissolve = Math.min(2, glide);
        plan.live.from = s => {
          const x = Math.max(0, s - t);
          return { r: on('r', x), a: on('a', x), y: on('y', x), ty: on('ty', x), fov: on('fov', x), roll: on('roll', x), top: p.top };
        };
      }
      if (plan.shots.length) plan.shots[0].lookFrom = cut ? plan.shots[0].look : film.shot?.look ?? 'orrery';
    }
  }
  f.shot = film?.shot ?? null;
  film = f;
}

// ─── Each frame ───────────────────────────────────────────────────────────────
let pose = null, speed = null, orbit = null; // the camera's, as last placed, and how fast it's moving (a second)

// The film's pose, part-way from the live view's own orbit while it comes in or goes out.
let frameDt = 0;
function through(p) {
  const out = mix < 1 ? blendPose(orbit, p, ease(mix)) : p;
  keep(out);
  return out;
}
const LIMIT = { r: 6, a: 0.6, y: 4, ty: 1, fov: 20, roll: 0.5 }; // a cut isn't a speed
function keep(p) {
  if (pose && frameDt > 0) {
    speed ??= {};
    for (const k in LIMIT) {
      const v = (p[k] - pose[k]) / frameDt;
      speed[k] = Math.abs(v) < LIMIT[k] && !!p.top === !!pose.top ? v : 0;
    }
  } else speed = { r: 0, a: 0, y: 0, ty: 0, fov: 0, roll: 0 };
  pose = { ...p };
}

// The audio time reaching the speakers, moved on by the frame and drawn gently to the
// context's own clock, which goes in steps: read straight, it shook the camera.
function listen(dt) {
  if (!audio.started) return false;
  const now = heardTime();
  if (clock === null || Math.abs(now - clock) > 0.15) clock = now;
  else if (audio.ctx.state === 'running') clock += dt + (now - clock - dt) * Math.min(1, dt * 3);
  return audio.ctx.state === 'running';
}

let directing = false;
function before(dt) {
  const runs = listen(dt);
  follow();
  while (coming.length && (coming[0].cut <= clock || !film)) take(coming.shift());
  directing = wanted && runs && !!film && ready;
  // (It waits for the kaleidoscope to have dissolved away: the passes draw without it.)
  if (!post.chain && directing && !post.folded) post.chain = chain;
  const to = directing && post.chain ? 1 : 0;
  mix = to > mix ? Math.min(1, mix + dt / MIX) : Math.max(to, mix - dt / MIX);
  if (!film || !post.chain) return 1;
  film.t = Math.max(0, clock - film.cut);
  const shot = shotNow();
  if (shot) shot.symmetry = Math.min(shot.symmetry, TIERS[tier].symmetry);
  directScene(film.plan, film.t);
  if (mix < 0.5) mirrors.on = false;
  // Slow motion, through the silence before a drop.
  if (STILL.matches || !(dt > 0)) return 1;
  const from = Math.max(0, film.t - dt);
  return film.t > from ? 1 - mix * (1 - (sceneTime(film.plan, film.t, SLOW) - sceneTime(film.plan, from, SLOW)) / (film.t - from)) : 1;
}

function after(dt, sceneDt) {
  govern(dt);
  if (!wanted && mix <= 0) { stop(); return; }
  if (!film || !post.chain) return;
  // Where the live view's orbit has just put the camera.
  const { x, y, z } = camera.position;
  orbit = { r: Math.hypot(x, z), a: Math.atan2(x, z), y, ty: 0, fov: 60, roll: 0, top: false };
  frameDt = dt;
  film.shot = shotNow();
  // Paused, the film stands still where it is, and the camera goes back to its orbit.
  direct(film.plan, film.t, directing ? dt : 0, film.intensity, amounts);
  if (mix < 1) {
    // Between the orrery as it is and the film's look: dissolved, as its effects come up.
    if (fx.look.mix >= 1) { fx.look.from = 'orrery'; fx.look.mix = mix; }
    if (mix <= 0) quiet();
  }
  updateWarp(sceneDt); // after the camera's placed: the streaks fly at it
}

function shotNow() {
  const { shots } = film.plan;
  let i = shots.length - 1;
  while (i > 0 && shots[i].t0 > film.t) i--;
  return shots[i] ?? null;
}

// How much of each effect: only the ones it keeps, and less while it comes in or goes out.
const amounts = (name, v) => (KEEP.has(name) ? v * mix : 0);

// ─── Keeping up ───────────────────────────────────────────────────────────────
// What it draws at, from everything down: `most` pixels, and how many reflections the 3D
// mirrors may have (see mirrors.js: 24, 48, 120). A phone starts part-way. A step down is
// for as long as AUTO's on, or the window keeps its size: going back up to see would
// stutter each time.
const TIERS = [
  { most: 3840 * 2160, symmetry: 2 },
  { most: 2560 * 1440, symmetry: 1 },
  { most: 1920 * 1080, symmetry: 0 },
  { most: 1280 * 720, symmetry: 0 },
];
const LATE = 1 / 45;  // seconds a frame: slower than this, and it's late
const WINDOW = 2;     // seconds of frames looked at together, by their median
const PATIENCE = 3;   // windows running that must be late: composing the next song makes one or two so
let tier = 0, frames = [], span = 0, late = 0, first = null, settled = false;

const startTier = () => (matchMedia('(pointer: coarse)').matches ? 2 : 0);
function resetGovernor() {
  frames = []; span = 0; late = 0; first = null; settled = false;
  setTier(startTier());
}
function setTier(n) {
  tier = n;
  detail.most = TIERS[n].most;
  const { width, height } = renderer.domElement;
  fitWindow();
  if (renderer.domElement.width !== width || renderer.domElement.height !== height) frames = [];
}
let sized = '';
function govern(dt) {
  // Another window size (full screen, another display): judged afresh.
  const size = `${innerWidth}x${innerHeight}`;
  if (size !== sized) { if (sized) resetGovernor(); sized = size; }
  if (settled || !post.chain || document.hidden || dt <= 0) return;
  frames.push(dt); span += dt;
  if (span < WINDOW) return;
  const median = frames.sort((a, b) => a - b)[frames.length >> 1];
  frames = []; span = 0;
  late = median > LATE ? late + 1 : 0;
  if (late < PATIENCE) return;
  late = 0;
  // Two steps down and no quicker: it's not the drawing (a phone saving its battery
  // draws 30 frames a second whatever's in them), so there's no sense in less of it.
  if (first && tier >= first.tier + 2 && median > 0.9 * first.median) { settled = true; setTier(first.tier); return; }
  first ??= { tier, median };
  if (tier < TIERS.length - 1) setTier(tier + 1); else settled = true;
}
