// ─── What a music video can do ────────────────────────────────────────────────
// The names the studio page shows (studio.js), kept apart from the code that
// draws them (fx.js, director.js), which makes a WebGL scene as it loads.

// Each effect, and what it does (see fx.js).
export const EFFECTS = [
  ['trails',     'TRAILS',     'Light painting: the picture leaves fading trails that flow outward with the bass.'],
  ['spectrum',   'SPECTRUM',   'The trails turn through the colours as they fade, leaving rainbows (brings trails of its own if there are none).'],
  ['echo',       'ECHO',       'The moment each beat landed, held and ghosted under the picture as it flies outward, the beat before it fainter: the groove seen repeating.'],
  ['lens',       'LENS',       'Gravitational lensing: starlight bent round the planet into arcs, stronger with the bass.'],
  ['shock',      'SHOCKWAVE',  'Kicks on the bar\'s strong beats send a ring of refraction out from the planet.'],
  ['defocus',    'FILTER BLUR','The picture softens while a build\'s filter is shut (easing in over its first beat), and opens up into the drop.'],
  ['glints',     'GLINTS',     'Six-pointed stars on the brightest points, a mirrorball\'s, sparkling with the hats.'],
  ['streaks',    'STREAKS',    'Anamorphic lens flares: long blue streaks across bright points, with the lead.'],
  ['warp',       'WARP',       'Streaks of light flying at you out of the distance, as at warp speed, whenever the camera flies in (an arrival, a build\'s push), and over the tunnel, which flows out with them: faster as a build goes on, surging on the kick.'],
  ['zoom',       'ZOOM BLUR',  'The picture rushes outward from the middle on the kick, hardest as a drop lands.'],
  ['ripple',     'RIPPLE',     'Rings rolling out over the picture as over water, deeper with the bass.'],
  ['edges',      'NEON EDGES', 'Every edge in the picture drawn over in light, in the chord\'s colour, brighter with the snare.'],
  ['aberration', 'ABERRATION', 'Colour fringes toward the edges, kicked wider by the kick and snare.'],
  ['pixel',      'PIXELATE',   'The picture breaks into big pixels on the snare and sharpens again before the next.'],
  ['glitch',     'GLITCH',     'Bands torn sideways and colours slipping apart, on the snare; some come back recoloured (more in GLITCH and PRISM).'],
  ['crt',        'CRT',        'A curved tube: scanlines and an aperture grille.'],
  ['vhs',        'VHS',        'Tape: colour smeared sideways, wobbling lines, a tracking band, noise.'],
  ['film',       'FILM',       'Grain, red halation round highlights, gate weave, lifted blacks, a vignette.'],
  ['leaks',      'LIGHT LEAKS','Warm light leaking in at the edges of the frame, drifting, flaring up as a section starts.'],
  ['halftone',   'HALFTONE',   'The picture as dots of red, green and blue light on black, a screen seen close up, each dot as big as its colour is bright.'],
  ['grade',      'GRADE',      'The style\'s colour treatment (or the GRADE chosen above).'],
  ['letterbox',  'LETTERBOX',  'Widescreen bars, 2.39:1.'],
  ['flash',      'FLASH',      'A flash of the chord\'s colour as a drop or last chorus lands (never more than two a second).'],
  ['slowmo',     'SLOW MOTION','Through the silence before a drop the world slows almost to a stop (the camera glides on), then the drop snaps it back.'],
];

// The bench's groups, in order: every effect in one.
export const EFFECT_GROUPS = [
  ['LIGHT', ['trails', 'spectrum', 'echo', 'glints', 'streaks', 'edges', 'leaks']],
  ['ON THE BEAT', ['shock', 'zoom', 'ripple', 'aberration', 'pixel', 'glitch']],
  ['CAMERA', ['warp', 'lens', 'defocus', 'flash', 'slowmo', 'letterbox']],
  ['SCREEN', ['crt', 'vhs', 'film', 'halftone', 'grade']],
];

// How strongly, as the bench offers it: each a multiple of the style's own amount.
export const STRENGTHS = [['LOW', 0.5], ['MID', 1], ['HIGH', 1.5]];
export const nearestStrength = v => STRENGTHS.reduce((a, b) => (Math.abs(b[1] - v) < Math.abs(a[1] - v) ? b : a))[1];

// Moments, not levels: every style has them, as the music brings them.
export const EVENTS = new Set(['flash', 'slowmo']);

// The looks: the frame folded (fx.js), or the 3D mirrors (visuals/mirrors.js).
export const LOOK_NAMES = [
  ['orrery', 'ORRERY'], ['kaleidoscope', 'KALEIDOSCOPE'], ['triangles', 'TRIANGLES'], ['squares', 'SQUARES'],
  ['hexagons', 'HEXAGONS'], ['mirror', 'MIRROR'], ['shards', 'SHARDS'], ['tunnel', 'TUNNEL'], ['warp', 'WARP'], ['mirrors', '3D MIRRORS'],
];

export const GRADE_NAMES = ['neutral', 'cool', 'warm', 'neon', 'teal', 'mono', 'dream', 'acid', 'prism'];

// How much of each effect a style uses (before the section's level and the
// intensity, see director.js): what isn't listed, it doesn't use -- unless
// it's ticked on the bench, when it comes in at its GUEST level.
export const STYLE_FX = {
  DRIFT:  { warp: 0.25, trails: 0.35, lens: 0.3, defocus: 0.4, glints: 0.15, ripple: 0.45, leaks: 0.3, film: 0.25, grade: 0.6 },
  CLUB:   { warp: 0.5, trails: 0.15, lens: 0.5, shock: 0.5, defocus: 1, glints: 0.1, streaks: 0.3, zoom: 0.5, edges: 0.25, aberration: 0.6, film: 0.1, grade: 0.7 },
  DISCO:  { trails: 0.2, echo: 0.5, lens: 0.25, shock: 0.25, defocus: 0.8, glints: 0.85, streaks: 0.2, ripple: 0.2, aberration: 0.25, film: 0.15, grade: 0.8 },
  RETRO:  { warp: 0.7, trails: 0.2, lens: 0.3, shock: 0.25, defocus: 0.8, glints: 0.2, streaks: 0.8, edges: 0.55, aberration: 0.4, pixel: 0.2, crt: 0.8, grade: 0.9 },
  FILM:   { trails: 0.2, lens: 0.2, shock: 0.1, defocus: 0.6, glints: 0.1, film: 0.75, vhs: 0.3, leaks: 0.55, grade: 0.8 },
  CINEMA: { warp: 0.45, trails: 0.2, lens: 0.6, shock: 0.15, defocus: 0.6, streaks: 0.6, zoom: 0.25, film: 0.3, leaks: 0.3, grade: 0.8, letterbox: 1 },
  GLITCH: { warp: 0.35, trails: 0.12, echo: 0.3, lens: 0.8, shock: 0.45, defocus: 0.8, zoom: 0.4, aberration: 0.8, pixel: 0.55, glitch: 0.8, vhs: 0.15, grade: 0.7 },
  PRISM:  { warp: 0.4, trails: 0.3, spectrum: 1, echo: 0.35, lens: 0.3, shock: 0.3, defocus: 0.6, glints: 0.6, streaks: 0.3, ripple: 0.3, edges: 0.3, aberration: 0.5, glitch: 0.25, grade: 0.9 },
};

// An effect ticked on the bench in a style that doesn't use it: this much.
export const GUEST = {
  warp: 0.6, trails: 0.25, spectrum: 0.8, echo: 0.4, lens: 0.4, shock: 0.3, defocus: 0.6, glints: 0.5, streaks: 0.5,
  zoom: 0.4, ripple: 0.35, edges: 0.45, aberration: 0.4, pixel: 0.4, glitch: 0.5,
  crt: 0.7, vhs: 0.4, film: 0.5, leaks: 0.45, halftone: 0.8, grade: 0.8, letterbox: 1,
};

// Whether a style has an effect, before the bench says otherwise.
export const styleUses = (style, name) => EVENTS.has(name) || STYLE_FX[style]?.[name] !== undefined;

export const STYLE_ABOUT = {
  DRIFT:  'Zen, ambient, dream: no cuts, slow glides, short light trails, water ripples, no flashes.',
  CLUB:   'House, techno, trance: cuts on the bar, zoom blur and shockwaves on the kick, builds blur and push in to the drop.',
  DISCO:  'Nu-disco, funk, afro house: mirrorball glints on the hats, echoes of the last beat, tiles on the chorus, warm.',
  RETRO:  'Synthwave: a neon CRT, warp speed into the drop, neon edges, anamorphic streaks, mirrors and tunnels.',
  FILM:   'Lo-fi, jazz, blues, folk: grain, light leaks, warmth and worn tape, long takes.',
  CINEMA: 'Orchestral, epic, dark: widescreen, slow dolly moves, lens flares.',
  GLITCH: 'Trap, future bass: glitches and pixels on the snare that recolour as they tear, the lens on the 808, fast cuts, shards.',
  PRISM:  'Colour above all: kaleidoscopes and tiles, rainbow trails, every colour turned round the wheel with the chords. Chosen, never AUTO.',
};
