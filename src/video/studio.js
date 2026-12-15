// ─── The music video studio ───────────────────────────────────────────────────
// A local page (video.html, `npm run video`) for making a music video of an
// Orrery song: pick it from your library or paste its share link, watch the
// preview with the song playing, choose the look, style and effects, and make
// the MP4. Never deployed: the site's build ships index.html alone.
//
// The preview is a stage (stage.js) in an iframe: the song's audio rendered
// as EXPORT renders it, played here, and the stage drawing the frame for the
// moment being heard -- from the same capture and plan the video is encoded
// from, so the preview is the video. MAKE VIDEO opens a fresh stage (its
// randomness seeded from the song, so the same link and settings make the same
// video) and shows it drawing every frame.
import { planFromShare } from '../share.js';
import { SCALE_NAMES } from '../state.js';
import { openStage, videoSeed, videoSupported } from './frame.js';
import { EFFECTS, EFFECT_GROUPS, STRENGTHS, nearestStrength, EVENTS, STYLE_ABOUT, STYLE_FX, LOOK_NAMES, GRADE_NAMES, styleUses } from './catalog.js';
import { videoBitrate } from './encoding.js';
import { songLibrary } from './library.js';
import { youtubeText, thumbnail, avatar, banner, THUMB, AVATAR, BANNER, LIMITS } from './youtube.js';

const SAMPLE_RATE = 48000;
const ROOTS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const SCALES = { aeolian: 'MINOR', dorian: 'DORIAN', phrygian: 'PHRYGIAN', minor_pent: 'MINOR PENTATONIC', major_pent: 'MAJOR PENTATONIC', lydian: 'LYDIAN', mixolydian: 'MIXOLYDIAN', major: 'MAJOR' };
const PREVIEW_MAX_HEIGHT = 1080; // device pixels: the preview's drawing size, at most
const STORE = 'orrery.video';
const SITE = 'https://orrery.vectorclash.com/';

const $ = id => document.getElementById(id);
const screen = $('screen'), stageBox = $('stage');

// ─── Settings ─────────────────────────────────────────────────────────────────
const defaults = {
  look: 'song', stars: 'auto', style: 'AUTO', camera: 'directed', variant: 0, intensity: null, grade: 'auto',
  allow: {}, strength: {}, solo: [],
  titles: { on: false, opening: { title: 'Orrery', about: '' }, closing: { title: 'Orrery', about: 'orrery.vectorclash.com' } },
  size: '1920x1080', fps: 30, motionBlur: 0, link: '', loopSeconds: 60, libraryOpen: false,
  youtube: { names: {}, given: {}, thumbName: true, thumbLogo: true, bannerLine: 'Generative music & visuals · orrery.vectorclash.com' },
};
// `v`: the settings' version. Before 2, titles were on by default and saved
// as on with everything else, so that one is forgotten: off is the default now.
// Before 3, the closing card's default named Orrery's old address. Before 4,
// a tick on the bench only allowed what the style used, and every tick was
// saved: now a tick adds an effect the style doesn't use, so only the effects
// switched off are kept.
// Before 5, a strength was anything from 0 to 200%: now LOW, MID or HIGH, the nearest.
const SETTINGS_VERSION = 5;
const saved = JSON.parse(localStorage.getItem(STORE) || '{}');
if ((saved.v ?? 1) < 4 && saved.allow) for (const k in saved.allow) if (saved.allow[k] !== false) delete saved.allow[k];
// MOTION BLUR was on or off; on is CAMERA's shutter now (half a frame), off 0.
if (typeof saved.motionBlur === 'boolean') saved.motionBlur = saved.motionBlur ? 0.5 : 0;
if ((saved.v ?? 1) < 5 && saved.strength) for (const k in saved.strength) saved.strength[k] = nearestStrength(saved.strength[k]);
if ((saved.v ?? 1) < 2 && saved.titles) delete saved.titles.on;
if ((saved.v ?? 1) < 3 && saved.titles?.closing?.about === 'vectorclash.com/orrery') saved.titles.closing.about = 'orrery.vectorclash.com';
const settings = { ...defaults, ...saved, titles: { ...defaults.titles, ...saved.titles }, youtube: { ...defaults.youtube, ...saved.youtube }, v: SETTINGS_VERSION };
const save = () => localStorage.setItem(STORE, JSON.stringify(settings));

// ─── State ────────────────────────────────────────────────────────────────────
let plan = null, loaded = null;   // the song, and what its stage gave back
let preview = null, previewFrame = null;
let ctx = null, buffer = null, source = null, startedAt = 0, offset = 0, playing = false;
let shown = null;                 // while playing: the time of the frame on the screen
let jumped = false;               // the playhead was moved: the next frame drawn starts afresh
let making = null;                // the frame of a video being made
let autoStyle = 'CLUB', autoStars = null, autoIntensity = 1, sections = [], rhythm = null;

const style = () => (settings.style === 'AUTO' ? autoStyle : settings.style);
const outSize = () => settings.size.split('x').map(Number);
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ─── What's happening ─────────────────────────────────────────────────────────
// Loading a song or making a video shows in the transport's place, under the
// screen, with its progress (`fraction`, or null while it can't tell) and the
// tab's title counting up; it ends with a message (a saved file, an error), or
// none, and the transport comes back.
const TITLE = document.title;
let jobTimer = 0;
function job(text, fraction = null, cancellable = false) {
  clearTimeout(jobTimer);
  $('transport').hidden = true;
  const el = $('job');
  el.hidden = false;
  el.classList.remove('done', 'error');
  $('job-text').textContent = text;
  $('job-bar').firstElementChild.style.width = `${Math.round((fraction ?? 0) * 100)}%`;
  $('job-cancel').hidden = !cancellable;
  $('job-close').hidden = true;
  document.title = fraction === null ? `… ${TITLE}` : `${Math.round(fraction * 100)}% · ${TITLE}`;
}
function endJob(text = '', error = false) {
  clearTimeout(jobTimer);
  document.title = TITLE;
  if (!text) { $('job').hidden = true; $('transport').hidden = false; return; }
  job(text);
  document.title = TITLE;
  $('job').classList.add('done');
  $('job').classList.toggle('error', error);
  $('job-close').hidden = false;
  if (!error) jobTimer = setTimeout(() => endJob(), 12_000);
}

// ─── The screen ───────────────────────────────────────────────────────────────
// The video's shape, as large as fits.
function fitScreen() {
  const [vw, vh] = outSize();
  const box = stageBox.getBoundingClientRect();
  const scale = Math.min(box.width / vw, box.height / vh);
  screen.style.width = `${Math.floor(vw * scale)}px`;
  screen.style.height = `${Math.floor(vh * scale)}px`;
}
new ResizeObserver(() => { fitScreen(); redraw(); }).observe(stageBox);

// The preview's drawing size: the screen's, in device pixels, no taller than PREVIEW_MAX_HEIGHT.
function previewSize() {
  const r = screen.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  const k = Math.min(dpr, PREVIEW_MAX_HEIGHT / Math.max(1, r.height));
  return [Math.max(2, Math.round(r.width * k)), Math.max(2, Math.round(r.height * k))];
}

// ─── Loading a song ───────────────────────────────────────────────────────────
async function measureLevels(p) {
  // As Orrery's own export does (main.js): the hook and its build measured, in a renderer of its own.
  const frame = document.createElement('iframe');
  frame.style.display = 'none';
  frame.srcdoc = `<script type="module" src="src/render.js"></script>`;
  const ready = new Promise((res, rej) => { frame.onload = () => res(frame.contentWindow); frame.onerror = rej; });
  document.body.appendChild(frame);
  try { return await (await ready).songLevels(p, SAMPLE_RATE); } finally { frame.remove(); }
}

// A plan, ready to render: a song's levels measured first.
async function readyPlan(p) {
  if (p.song && p.song.levelMs === undefined) return { ...p, song: { ...p.song, ...await measureLevels(p) } };
  return p;
}

function describe(p, duration) {
  const key = `${ROOTS[p.state.rootMidi % 12]} ${SCALES[SCALE_NAMES[p.state.scaleIdx]] ?? ''}`.trim();
  const kit = [p.drumStyle && p.voices.includes('drums') ? `${p.drumStyle.replace(/_/g, ' ')} drums` : null,
    p.bassStyle ? `${p.bassStyle} bass` : null, ...p.voices.filter(v => v !== 'drums')].filter(Boolean).join(', ');
  return { key, line: `${key} · ${p.state.tempo} BPM · ${p.song ? 'SONG' : 'LOOP'} ${fmt(duration)} · ${kit.toUpperCase()}` };
}

async function load() {
  const link = $('link').value.trim();
  const p = planFromShare(link);
  if (!p) return endJob('That isn\'t an Orrery share link.', true);
  stop();
  settings.link = link; save();
  songs.show(songKey());
  songs.lock(true);
  $('loop-row').hidden = !!p.song;
  $('load').disabled = $('make').disabled = $('play').disabled = true;
  setPictures(false);
  // The last song's stage goes now, and the new one is the preview only once its
  // song is in: settings changed meanwhile are kept, and given to it then (apply,
  // below). Handed them before, a stage with no song yet drew nothing ever after.
  preview = null; loaded = null; buffer = null;
  previewFrame?.remove(); previewFrame = null;
  job(p.song ? 'LOADING · MEASURING THE SONG\'S LEVEL' : 'LOADING', p.song ? null : 0);
  try {
    plan = await readyPlan(p);
    $('empty').hidden = true;
    const { frame, ready } = openStage(videoSeed(plan), screen);
    previewFrame = frame;
    const stage = await ready;
    const got = await stage.load(plan, settings.loopSeconds, f => job(`LOADING · RENDERING THE AUDIO ${Math.round(f * 100)}%`, f));
    preview = stage; loaded = got;
    autoStyle = loaded.autoStyle;
    autoStars = loaded.autoStars;
    autoIntensity = loaded.autoIntensity;
    if (!ctx) ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
    buffer = new AudioBuffer({ length: loaded.channels[0].length, numberOfChannels: 2, sampleRate: SAMPLE_RATE });
    buffer.copyToChannel(loaded.channels[0], 0);
    buffer.copyToChannel(loaded.channels[1], 1);
    const d = describe(plan, loaded.duration);
    $('song-about').textContent = `${d.line} · AUTO STYLE ${autoStyle}`;
    if (!settings.titles.opening.about || settings.titles.autoAbout) {
      settings.titles.opening.about = `${d.key} · ${plan.state.tempo} BPM`;
      settings.titles.autoAbout = true;
    }
    offset = 0;
    showSettings();
    await apply();
    endJob();
    $('load').disabled = $('make').disabled = $('play').disabled = false;
    songs.lock(false);
    setPictures(true);
  } catch (err) {
    console.error(err);
    endJob(`Couldn't load it: ${err.message}`, true);
    $('load').disabled = false;
    songs.show(null);
    songs.lock(false);
  }
}

// ─── Settings to the stage ────────────────────────────────────────────────────
function stageSettings() {
  return {
    style: style(), look: settings.look, stars: settings.stars, camera: settings.camera, variant: settings.variant,
    intensity: settings.intensity, grade: settings.grade,
    allow: settings.allow, strength: settings.strength, solo: settings.solo,
    titles: settings.titles,
  };
}

async function apply() {
  save();
  showSettings();
  if (!preview) return;
  const got = preview.configure(stageSettings());
  if (got) { rhythm = got.rhythm ?? null; showSections(got.sections); }
  redraw();
}

let drawing = false;
// Asked while a frame is still drawing (clicks through the sections faster
// than they draw), it draws once more when that one's done, at the latest place.
let redrawAgain = false;
async function redraw() {
  if (!preview || playing) return;
  if (drawing) { redrawAgain = true; return; }
  drawing = true;
  const jump = jumped; jumped = false;
  try { await preview.drawAt(offset, ...previewSize(), jump); } finally { drawing = false; }
  if (redrawAgain) { redrawAgain = false; redraw(); }
}

// ─── Playback ─────────────────────────────────────────────────────────────────
const latency = () => ctx.outputLatency || ctx.baseLatency || 0;
const playhead = () => (playing ? ctx.currentTime - startedAt + offset - latency() : offset);

function play() {
  if (!buffer) return;
  if (ctx.state === 'suspended') ctx.resume();
  if (offset >= loaded.duration - 0.05) offset = 0;
  source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start(0, offset);
  startedAt = ctx.currentTime;
  shown = null;
  playing = true;
  $('play').textContent = 'PAUSE';
  requestAnimationFrame(tick);
}
// Paused, the playhead is the frame on the screen, not the sound's place a
// moment on: the picture builds up over time, so a still or a redraw at the
// sound's place would be a different picture from the one paused on.
function stop() {
  if (!playing) return;
  offset = Math.max(0, shown ?? playhead());
  source.stop();
  source.disconnect();
  playing = false;
  $('play').textContent = 'PLAY';
}
function seekTo(t) {
  const was = playing;
  stop();
  offset = Math.max(0, Math.min(loaded.duration, t));
  jumped = true;
  if (was) play(); else { redraw(); showTime(offset); }
}

async function tick() {
  if (!playing) return;
  const t = Math.max(0, playhead());
  if (t >= loaded.duration) { stop(); offset = 0; showTime(0); return; }
  showTime(t);
  if (!drawing) {
    drawing = true;
    shown = t; // what the screen shows once drawn, as it will be if paused meanwhile
    const jump = jumped; jumped = false;
    try { await preview.drawAt(t, ...previewSize(), jump); } finally { drawing = false; }
  }
  requestAnimationFrame(tick);
}

function showTime(t) {
  $('time').textContent = `${fmt(t)} / ${fmt(loaded?.duration ?? 0)}`;
  $('playhead').style.left = `${(t / (loaded?.duration || 1)) * 100}%`;
}

function showSections(list) {
  sections = list;
  const bar = $('sections');
  bar.querySelectorAll('button').forEach(b => b.remove());
  for (const s of list) {
    if (s.t1 <= s.t0) continue;
    const b = document.createElement('button');
    b.style.flex = `${s.t1 - s.t0} 0 0`;
    b.textContent = s.label;
    b.title = `${s.label} — ${fmt(s.t0)}`;
    b.dataset.role = s.role;
    b.addEventListener('click', e => {
      const r = b.getBoundingClientRect();
      seekTo(s.t0 + (e.clientX - r.left) / r.width * (s.t1 - s.t0));
    });
    bar.insertBefore(b, $('playhead'));
  }
  showTime(playhead());
  showYoutube();
}

// ─── Making the video ─────────────────────────────────────────────────────────
function fileName() {
  const [vw, vh] = outSize();
  const key = `${ROOTS[plan.state.rootMidi % 12].replace('♯', 's')}-${SCALE_NAMES[plan.state.scaleIdx]}`.toLowerCase();
  const id = plan.song ? `_song-${plan.song.seed.toString(36)}` : '';
  return `orrery_${style().toLowerCase()}_${key}_${plan.state.tempo}bpm${id}_${vw}x${vh}_${settings.fps}fps.mp4`;
}

async function make() {
  if (making) { // CANCEL
    making.remove(); making = null;
    finishMaking('CANCELLED');
    return;
  }
  stop();
  const [vw, vh] = outSize();
  previewFrame.style.visibility = 'hidden';
  const { frame, ready } = openStage(videoSeed(plan), screen);
  making = frame;
  $('make').textContent = 'CANCEL';
  $('load').disabled = $('play').disabled = true;
  songs.lock(true);
  setPictures(false);
  const began = performance.now();
  job('MAKING THE VIDEO · RENDERING THE AUDIO', 0, true);
  try {
    const stage = await ready;
    await stage.load(plan, settings.loopSeconds, f => job(`MAKING THE VIDEO · RENDERING THE AUDIO ${Math.round(f * 100)}%`, f * 0.05, true));
    if (making !== frame) return;
    stage.configure(stageSettings());
    const videoBegan = performance.now();
    const blob = await stage.encode({
      width: vw, height: vh, fps: settings.fps, motionBlur: settings.motionBlur,
      tags: { title: settings.titles.opening.title || 'Orrery', artist: 'Orrery', genre: style(), comment: settings.link, beatsPerMinute: plan.state.tempo },
    }, f => {
      const left = (performance.now() - videoBegan) / 1000 * (1 / Math.max(f, 1e-3) - 1);
      const done = 0.05 + f * 0.95; // the audio was the first 5%
      job(`MAKING THE VIDEO · ${Math.round(done * 100)}%${f > 0.02 ? ` · ABOUT ${fmt(left)} LEFT` : ''}`, done, true);
    });
    if (making !== frame) return;
    const url = URL.createObjectURL(new Blob([blob], { type: 'video/mp4' }));
    const a = document.createElement('a');
    a.href = url; a.download = fileName();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    finishMaking(`SAVED ${fileName()} · ${(blob.size / 1e6).toFixed(0)} MB in ${fmt((performance.now() - began) / 1000)}`);
  } catch (err) {
    console.error(err);
    if (making === frame) finishMaking(`Couldn't make it: ${err.message}`, true);
  }
}
function finishMaking(text, error = false) {
  making?.remove();
  making = null;
  previewFrame.style.visibility = '';
  $('make').textContent = 'MAKE VIDEO';
  $('load').disabled = $('play').disabled = false;
  songs.lock(false);
  setPictures(true);
  endJob(text, error);
  redraw();
}

// ─── For YouTube ──────────────────────────────────────────────────────────────
// The upload's text, made again whenever the song, its sections or the style
// change; the song's name kept for each song (by its link), and until one's
// typed, the one it has in your library. The pictures are stills of the
// playhead's moment from the preview's stage, saved as files.
const codeOf = link => /(?:^|[#&])c=([A-Za-z0-9_-]+)/.exec(link)?.[1] ?? link;
const songKey = () => codeOf(settings.link); // the song's code: the same whichever address its link has
function songName() {
  if (!settings.link) return '';
  const names = settings.youtube.names, key = songKey();
  return names[settings.link] ?? Object.entries(names).find(([link]) => codeOf(link) === key)?.[1] ?? songs.nameOf(key);
}

// The titles given out: { [the song's code]: title }, kept when a song's text
// is copied (so taken to YouTube), so another song described the same in every
// word gets a numeral (youtube.js).
let lastText = null;

function showYoutube() {
  if (!plan || !loaded) return;
  const key = songKey();
  const taken = Object.entries(settings.youtube.given).filter(([k]) => k !== key).map(([, title]) => title);
  const t = lastText = youtubeText({
    p: plan, key: describe(plan, loaded.duration).key, name: songName(),
    style: style(), sections, duration: loaded.duration, taken, rhythm,
  });
  const show = (id, text, limit) => {
    $(id).value = text;
    $(`${id}-count`).textContent = `${text.length} / ${limit}`;
    $(`${id}-count`).classList.toggle('over', text.length > limit);
  };
  show('yt-title', t.title, LIMITS.title);
  show('yt-description', t.description, LIMITS.description);
  show('yt-tags', t.tags, LIMITS.tags);
  $('yt-about').textContent = plan.song
    ? (t.chapters ? `${t.chapters} CHAPTERS, FROM THE SONG'S SECTIONS` : 'NO CHAPTERS: YOUTUBE NEEDS THREE OR MORE, EACH 10 S OR LONGER')
    : 'A LOOP HAS NO SECTIONS, SO NO CHAPTERS';
}

function setPictures(on) {
  for (const id of ['thumb', 'avatar', 'banner']) $(id).disabled = !on;
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// A still of the playhead's moment at `size`, made into a picture by `make`.
async function picture(size, make, name) {
  if (!preview || making) return;
  stop();
  setPictures(false);
  try {
    const blob = await make(await preview.still(offset, ...size));
    saveBlob(blob, name);
    endJob(`SAVED ${name} · ${size.join('×')} · ${Math.round(blob.size / 1000)} KB`);
  } catch (err) {
    console.error(err);
    endJob(`Couldn't make it: ${err.message}`, true);
  } finally {
    setPictures(true);
    redraw();
  }
}
const stem = () => fileName().replace(/_\d+x\d+_\d+fps\.mp4$/, '');

$('yt-name').addEventListener('input', e => {
  if (!settings.link) return;
  settings.youtube.names[settings.link] = e.target.value;
  save();
  showYoutube();
});
for (const b of document.querySelectorAll('[data-copy]')) {
  b.addEventListener('click', async () => {
    // Copying the text is taking it to YouTube: its title is given out.
    if (lastText) { settings.youtube.given[songKey()] = lastText.title; save(); }
    await navigator.clipboard.writeText($(b.dataset.copy).value);
    b.textContent = 'COPIED';
    setTimeout(() => { b.textContent = 'COPY'; }, 1500);
  });
}
$('thumb-name').addEventListener('change', e => { settings.youtube.thumbName = e.target.checked; save(); });
$('thumb-logo').addEventListener('change', e => { settings.youtube.thumbLogo = e.target.checked; save(); });
$('banner-line').addEventListener('change', e => { settings.youtube.bannerLine = e.target.value; save(); });
$('thumb').addEventListener('click', () => picture(THUMB, f => thumbnail(f, settings.youtube.thumbName ? songName() : '', { mark: settings.youtube.thumbLogo }), `${stem()}_thumbnail.jpg`));
$('avatar').addEventListener('click', () => picture(AVATAR, avatar, 'orrery_avatar.png'));
$('banner').addEventListener('click', () => picture(BANNER, f => banner(f, { line: settings.youtube.bannerLine }), 'orrery_banner.jpg'));

// ─── Controls ─────────────────────────────────────────────────────────────────
function choice(id, key, parse = v => v) {
  const el = $(id);
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    settings[key] = parse(b.dataset.v);
    if (key === 'size') fitScreen();
    apply();
  });
}
choice('look', 'look');
choice('stars', 'stars');
choice('style', 'style');
choice('camera', 'camera');
choice('grade', 'grade');
choice('size', 'size');
choice('fps', 'fps', Number);
choice('blur', 'motionBlur', Number); // the shutter, in frames: 0 none

$('intensity').addEventListener('input', e => { settings.intensity = e.target.value / 100; apply(); });
$('intensity-auto').addEventListener('click', () => { settings.intensity = null; apply(); });
$('titles-on').addEventListener('change', e => { settings.titles.on = e.target.checked; apply(); });
for (const [id, card, field] of [['title-open', 'opening', 'title'], ['title-open-about', 'opening', 'about'], ['title-close', 'closing', 'title'], ['title-close-about', 'closing', 'about']]) {
  $(id).addEventListener('change', e => {
    settings.titles[card][field] = e.target.value;
    if (id === 'title-open-about') settings.titles.autoAbout = false;
    apply();
  });
}
$('loop-seconds').addEventListener('change', e => { settings.loopSeconds = Math.max(10, Number(e.target.value) || 60); save(); });
$('load').addEventListener('click', load);
$('link').addEventListener('keydown', e => { if (e.key === 'Enter') load(); });
// The field keeps the last song's link. Clicked into, it's all selected, so a
// paste replaces it (the click's own mouseup would otherwise drop the
// selection for a caret; a second click places one, to edit); and a pasted
// link loads at once.
let selectOnUp = false;
$('link').addEventListener('focus', e => { e.target.select(); selectOnUp = true; });
$('link').addEventListener('mouseup', e => { if (selectOnUp) { e.preventDefault(); selectOnUp = false; } });
$('link').addEventListener('paste', () => setTimeout(() => {
  if (!$('load').disabled && planFromShare($('link').value.trim())) load();
}));
// Your library: a row fills in its link and loads it (library.js).
const songs = songLibrary({
  open: settings.libraryOpen,
  onOpen: open => { settings.libraryOpen = open; save(); },
  onPick: entry => { $('link').value = `${SITE}#c=${entry.link}`; load(); },
  onNames: () => { if (loaded) { $('yt-name').value = songName(); showYoutube(); } },
});
$('play').addEventListener('click', () => (playing ? stop() : play()));
$('make').addEventListener('click', make);
$('job-cancel').addEventListener('click', () => { if (making) make(); });
$('job-close').addEventListener('click', () => endJob());
window.addEventListener('keydown', e => {
  if (e.target.closest('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (key === ' ') { e.preventDefault(); if (!$('play').disabled) playing ? stop() : play(); }
  else if (key === 's') shuffle();
  else if (key === 'e') shuffleEffects();
  else if (key === 'b') shuffleBack();
});
// Leaving the page loses the song's render, a video being made, and a made
// video's download (its file is cleared at the next start): with a song in,
// the browser asks first. (Its own wording; it asks only once the page has
// been clicked or typed in, which loading a song always has been.)
window.addEventListener('beforeunload', e => {
  if (!plan && !making) return;
  e.preventDefault();
  e.returnValue = ''; // older Safari asks only when this is set
});

// ─── Shuffle ──────────────────────────────────────────────────────────────────
// Another video of the same song at a press: a style, look, grade, intensity
// and camera drawn at random, the effects too, and a new draw of the
// director's shots (the variant). The effects are drawn as a person would
// pick them: most of the style's own, at a strength somewhere either side of
// its own (LOW, MID or HIGH), a guest or two from outside it (never two
// screens -- CRT, VHS, film, halftone -- at once), and trails, spectrum and
// shockwave rarely and LOW, as they're too much at full. BACK undoes a shuffle, as far back as
// thirty.
const SHUFFLED = ['look', 'style', 'camera', 'variant', 'intensity', 'grade', 'allow', 'strength', 'solo'];
const GENTLE = new Set(['trails', 'spectrum', 'shock']);
const SCREENS = new Set(['crt', 'vhs', 'film', 'halftone']);
const backs = [];
const pick = a => a[Math.floor(Math.random() * a.length)];
const between = (a, b) => Math.round((a + Math.random() * (b - a)) * 20) / 20; // to 5%

function remember() {
  backs.push(JSON.parse(JSON.stringify(Object.fromEntries(SHUFFLED.map(k => [k, settings[k]])))));
  if (backs.length > 30) backs.shift();
  $('shuffle-back').disabled = false;
}

function drawEffects(st) {
  const allow = {}, strength = {};
  let guests = 0, screens = Object.keys(STYLE_FX[st] ?? {}).filter(n => SCREENS.has(n)).length;
  for (const [n] of EFFECTS) {
    const own = styleUses(st, n);
    if (n === 'grade') continue;
    if (EVENTS.has(n)) { if (n === 'slowmo' && Math.random() < 0.25) allow[n] = false; continue; }
    if (n === 'letterbox') { if (!own && Math.random() < 0.1) allow[n] = true; continue; }
    if (GENTLE.has(n)) {
      const on = Math.random() < (own ? 0.4 : 0.1);
      if (on !== own) allow[n] = on;
      if (on) strength[n] = 0.5;
    } else if (own) {
      if (Math.random() < 0.2) allow[n] = false;
      else strength[n] = pick([0.5, 1, 1, 1.5]);
    } else if (guests < 3 && Math.random() < 0.15 && !(SCREENS.has(n) && screens)) {
      allow[n] = true;
      strength[n] = pick([0.5, 1]);
      guests++;
      if (SCREENS.has(n)) screens++;
    }
  }
  settings.allow = allow; settings.strength = strength; settings.solo = [];
}

function shuffle() {
  remember();
  settings.style = Math.random() < 0.2 ? 'AUTO' : pick(Object.keys(STYLE_FX));
  settings.look = Math.random() < 0.45 ? 'song' : pick(LOOK_NAMES.map(([v]) => v));
  settings.camera = Math.random() < 0.85 ? 'directed' : 'orbit';
  settings.grade = Math.random() < 0.4 ? 'auto' : pick(GRADE_NAMES);
  settings.intensity = Math.random() < 0.4 ? null : between(0.6, 1.2);
  settings.variant = 1 + Math.floor(Math.random() * 9999);
  drawEffects(style());
  apply();
}
function shuffleEffects() {
  remember();
  drawEffects(style());
  apply();
}
function shuffleBack() {
  if (!backs.length) return;
  Object.assign(settings, backs.pop());
  $('shuffle-back').disabled = !backs.length;
  apply();
}
// The style's own effects at their own strengths, and the director's own shots.
function shuffleReset() {
  remember();
  Object.assign(settings, { variant: 0, intensity: null, grade: 'auto', allow: {}, strength: {}, solo: [] });
  apply();
}
$('shuffle').addEventListener('click', shuffle);
$('shuffle-fx').addEventListener('click', shuffleEffects);
$('shuffle-back').addEventListener('click', shuffleBack);
$('shuffle-reset').addEventListener('click', shuffleReset);

// The effects, in groups: each a row of a switch (in the video or not; the
// style switches its own on), its name, how strongly (LOW, MID or HIGH: half,
// all or one and a half of the style's own amount), and ALONE, to see it with
// every other effect off. What an effect does shows in the line above the
// list while it's pointed at. Choosing a strength switches an effect on.
const effectsEl = $('effects');
const ABOUT_FX = 'Point at an effect to read what it does.';
const effectInfo = Object.fromEntries(EFFECTS.map(([n, label, hint]) => [n, { label, hint }]));
function setOn(name, on) {
  if (on === styleUses(style(), name)) delete settings.allow[name]; // as the style has it: the style's again
  else settings.allow[name] = on;
}
for (const [group, names] of EFFECT_GROUPS) {
  const head = document.createElement('div');
  head.className = 'fx-group'; head.textContent = group;
  effectsEl.append(head);
  for (const name of names) {
    const { label, hint } = effectInfo[name];
    const row = document.createElement('div');
    row.className = 'fx-row'; row.dataset.effect = name; row.title = hint;
    row.innerHTML = `<button class="switch" role="switch" aria-label="${label}"></button><span class="name">${label}</span>`
      + `<span class="levels">${STRENGTHS.map(([w, v]) => `<button data-level="${v}">${w}</button>`).join('')}</span>`
      + `<button class="alone" title="See this effect with every other effect off">ALONE</button>`;
    row.querySelector('.switch').addEventListener('click', () => { setOn(name, !(settings.allow[name] ?? styleUses(style(), name))); apply(); });
    row.querySelector('.name').addEventListener('click', () => { setOn(name, !(settings.allow[name] ?? styleUses(style(), name))); apply(); });
    for (const b of row.querySelectorAll('[data-level]')) b.addEventListener('click', () => {
      settings.strength[name] = Number(b.dataset.level);
      if (settings.strength[name] === 1) delete settings.strength[name];
      setOn(name, true);
      apply();
    });
    row.querySelector('.alone').addEventListener('click', () => {
      const on = settings.solo.includes(name);
      settings.solo = on ? settings.solo.filter(n => n !== name) : [...settings.solo, name];
      apply();
    });
    row.addEventListener('mouseenter', () => { $('fx-about').textContent = `${label}: ${hint}`; });
    row.addEventListener('mouseleave', () => { $('fx-about').textContent = ABOUT_FX; });
    effectsEl.append(row);
  }
}
$('fx-about').textContent = ABOUT_FX;
// The line is as tall as the longest description, whichever is showing:
// changing height as the pointer ran down the list, it pushed the list about.
function sizeFxAbout() {
  const el = $('fx-about'), was = el.textContent;
  el.style.height = 'auto';
  let tallest = 0;
  for (const [, label, hint] of EFFECTS) { el.textContent = `${label}: ${hint}`; tallest = Math.max(tallest, el.offsetHeight); }
  el.textContent = was;
  el.style.height = `${tallest}px`;
}
document.fonts.ready.then(sizeFxAbout);
let fxWidth = 0;
new ResizeObserver(([e]) => { if (e.contentRect.width !== fxWidth) { fxWidth = e.contentRect.width; sizeFxAbout(); } }).observe($('effects'));
$('fx-all').addEventListener('click', () => { settings.solo = []; apply(); });

function showSettings() {
  for (const [id, key] of [['look', 'look'], ['stars', 'stars'], ['style', 'style'], ['camera', 'camera'], ['grade', 'grade'], ['size', 'size'], ['fps', 'fps'], ['blur', 'motionBlur']]) {
    $(id).querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === String(settings[key])));
  }
  $('style').querySelector('[data-v="AUTO"]').textContent = loaded ? `AUTO (${autoStyle})` : 'AUTO';
  $('stars').querySelector('[data-v="auto"]').textContent = loaded && autoStars ? `AUTO (${autoStars.toUpperCase()})` : 'AUTO';
  $('style-about').textContent = STYLE_ABOUT[style()] ?? '';
  const k = settings.intensity ?? autoIntensity;
  $('intensity').value = Math.round(k * 100);
  $('intensity-v').textContent = `${Math.round(k * 100)}%${settings.intensity === null ? ' AUTO' : ''}`;
  $('titles-on').checked = settings.titles.on;
  $('title-open').value = settings.titles.opening.title;
  $('title-open-about').value = settings.titles.opening.about;
  $('title-close').value = settings.titles.closing.title;
  $('title-close-about').value = settings.titles.closing.about;
  $('loop-seconds').value = settings.loopSeconds;
  $('yt-name').value = songName();
  $('thumb-name').checked = settings.youtube.thumbName;
  $('thumb-logo').checked = settings.youtube.thumbLogo;
  $('banner-line').value = settings.youtube.bannerLine;
  for (const row of effectsEl.querySelectorAll('.fx-row')) {
    const n = row.dataset.effect, on = settings.allow[n] ?? styleUses(style(), n);
    const level = nearestStrength(settings.strength[n] ?? 1);
    row.classList.toggle('on', on);
    row.querySelector('.switch').setAttribute('aria-checked', on);
    for (const b of row.querySelectorAll('[data-level]')) b.classList.toggle('chosen', Number(b.dataset.level) === level);
    row.querySelector('.alone').classList.toggle('chosen', settings.solo.includes(n));
  }
  $('fx-solo').hidden = !settings.solo.length;
  $('fx-solo-text').textContent = `SEEING ${settings.solo.map(n => effectInfo[n]?.label ?? n).join(', ')} ALONE`;
  const [vw, vh] = outSize();
  const secs = loaded?.duration ?? 0;
  const mb = secs ? ((videoBitrate(vw, vh, settings.fps) + 320_000) * secs / 8 / 1e6) : 0;
  showYoutube();
  $('video-about').textContent = `${vw}×${vh} · ${settings.fps} FPS${settings.motionBlur ? (settings.motionBlur > 1 ? ' · DREAMY BLUR' : ' · MOTION BLUR') : ''}${secs ? ` · ${fmt(secs)} · ABOUT ${Math.round(mb)} MB` : ''}`;
}

// ─── Start ────────────────────────────────────────────────────────────────────
// The last session's video, left in the browser's storage for its download
// (see openFile in stage.js): gigabytes, for a 4K song, that nothing shows.
navigator.storage?.getDirectory?.().then(async dir => {
  for await (const name of dir.keys()) if (name.startsWith('video-')) await dir.removeEntry(name).catch(() => {});
}).catch(() => {});

$('link').value = settings.link;
showSettings();
fitScreen();
if (!videoSupported()) {
  endJob('This browser can\'t make videos: it needs WebCodecs and OfflineAudioContext.suspend (Chrome or Safari).', true);
  $('load').disabled = true;
  songs.lock(true);
}
