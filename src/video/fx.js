import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { renderer, camera, scene, resizeHandlers } from '../visuals/scene.js';
import { drawScene, addBloom, sceneFrame } from '../visuals/post.js';
import { music, pcAngle, pcHue } from '../visuals/music.js';
import { state } from '../state.js';
import { seeded } from '../random.js';

// ─── A video's post-processing ────────────────────────────────────────────────
// What a music video does to the finished frame (the scene and its bloom, as
// the live view draws them), in order:
//
//   scene  trails · lens · shockwave · filter blur · glints and streaks · echo
//   look   the frame folded: the orrery as it is, a kaleidoscope, triangle,
//          square or hexagonal tiles, a mirror, shards, a tunnel -- one look
//          dissolving into the next
//   lens   ripple · zoom blur · neon edges · chromatic aberration · pixelate
//          · glitch · CRT · VHS · film · light leaks · halftone · grade
//   finish letterbox · flash · fade · titles · dither, to the screen
//
// Each effect has a strength in `fx` (0 is off, and skipped), set each frame
// by the director (video/director.js), and its own way of hearing the music
// (music.js): the kick, the snare, the bass, the chord. The frame is 8-bit and
// in display space, as the live view's is (see post.js), so a threshold or a
// grade reads it as you see it; in between, the passes work in half floats so
// trails and blurs don't band.
//
// Additive light burns out to white when it stacks, so what adds light --
// trails, glints -- keeps to the brightest parts or decays fast; trails take
// the brighter of the frame and their memory, never the sum.

export const LOOKS = ['orrery', 'kaleidoscope', 'squares', 'hexagons', 'mirror', 'tunnel', 'triangles', 'shards'];

export const fx = {
  trails: 0, lens: 0, shock: 0, defocus: 0, glints: 0, streaks: 0,
  aberration: 0, glitch: 0, crt: 0, vhs: 0, film: 0, grade: 0, letterbox: 0,
  echo: 0, zoom: 0, ripple: 0, edges: 0, pixel: 0, leaks: 0, halftone: 0,
  warp: 0, warpSpeed: 1, // the warp's streaks (warp.js): how many and bright, how fast
  spectrum: 0,      // the trails turning through the colours as they fade
  glitchColour: 0.5, // how many of the glitch's torn bands come back recoloured (the style's)
  flash: 0, fade: 0,
  punch: 0,         // a drop landing, from 1 falling away (the director's)
  beat: 0,          // the song's beat, counting up
  sectionAge: 0,    // seconds into the section
  gradeKind: 'neutral',
  look: { from: 'orrery', to: 'orrery', mix: 1 }, // `from` dissolving into `to`
  tunnel: 0.15,  // the tunnel's speed: how fast it falls inward (log-radius a second)
  titles: null,  // a texture of text over the picture (see titles.js), and
  titleAlpha: 0, // how much of it shows
};

const VERT = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const HEAD = /* glsl */`
  uniform sampler2D tIn;
  uniform vec2 res;       // the target's size, pixels
  uniform float aspect, time, amount;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  // Centred on the screen, in screen heights.
  vec2 centred(vec2 uv) { return (uv - 0.5) * vec2(aspect, 1.0); }
  vec2 fromCentred(vec2 p) { return p / vec2(aspect, 1.0) + 0.5; }
  // Mirror-repeat past the edges, so nothing reads off the frame.
  vec2 mirrored(vec2 uv) { return 1.0 - abs(1.0 - mod(uv, 2.0)); }
  // A colour turned round the colour wheel by \`a\` radians, its brightness kept
  // (a rotation of its chroma, in YIQ).
  vec3 hueTurn(vec3 c, float a) {
    vec3 yiq = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312) * c;
    yiq.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * yiq.yz;
    return mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703) * yiq;
  }
`;

function pass(fragment, uniforms = {}, blending = THREE.NoBlending) {
  return new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: {
      tIn: { value: null }, res: { value: new THREE.Vector2() }, aspect: { value: 1 },
      time: { value: 0 }, amount: { value: 0 }, ...uniforms,
    },
    vertexShader: VERT,
    fragmentShader: HEAD + fragment,
    depthTest: false, depthWrite: false, blending, transparent: blending !== THREE.NoBlending,
  }));
}

const target = (scale = 1) => new THREE.WebGLRenderTarget(1, 1, {
  type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
});

// ─── Scene passes ─────────────────────────────────────────────────────────────

// Trails: the brighter of the frame and the last one, drawn a little larger
// and turned (light flows outward, like a long exposure falling away from
// the camera), fading. The bass pushes the flow; each new chord turns it.
const trails = pass(/* glsl */`
  uniform sampler2D tPrev;
  uniform float decay, zoom, turn, hue;
  void main() {
    vec4 c = texture2D(tIn, vUv);
    vec2 q = fromCentred(rot(turn) * centred(vUv) / zoom);
    vec4 h = texture2D(tPrev, q) * decay;
    if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) h = vec4(0.0);
    // SPECTRUM: what the trails remember turns round the colour wheel a little
    // each frame, so the older a trail the further on its colour: rainbows.
    if (hue != 0.0) h.rgb = max(vec3(0.0), hueTurn(h.rgb, hue));
    gl_FragColor = max(c, h);
  }`, { tPrev: { value: null }, decay: { value: 0 }, zoom: { value: 1 }, turn: { value: 0 }, hue: { value: 0 } });

// Gravitational lens: the sky behind the planet -- the stars and nebulae,
// drawn on their own (see drawSplit) -- bent round it as a point mass bends
// light: stars near it smeared into arcs, and what lies right behind it
// spread into a ring at the Einstein radius, with a shadow inside it (the
// lens's second image is left out: it only ever showed as a smear). Then the
// orrery itself added over it, unbent. Additive light clips at white, as the
// screen does.
const lens = pass(/* glsl */`
  uniform sampler2D tFg;   // the rest of the scene
  uniform vec2 centre;     // the planet, in uv
  uniform float einstein;  // screen heights
  void main() {
    vec2 d = (vUv - centre) * vec2(aspect, 1.0);
    float r = max(length(d), 1e-4);
    vec2 src = d * max(0.0, 1.0 - einstein * einstein / (r * r));
    vec3 bent = texture2D(tIn, mirrored(src / vec2(aspect, 1.0) + centre)).rgb * smoothstep(0.9 * einstein, einstein, r);
    vec3 sky = mix(texture2D(tIn, vUv).rgb, bent, amount);
    gl_FragColor = vec4(min(vec3(1.0), sky + texture2D(tFg, vUv).rgb), 1.0);
  }`, { tFg: { value: null }, centre: { value: new THREE.Vector2(0.5, 0.5) }, einstein: { value: 0 } });

// Shockwave: a kick on the bar's strong beats a ring of refraction racing out
// from the planet, its colours split a little at the front. (Every kick was
// too much: a ring on every beat of four-on-the-floor.)
const KICK_WAVES = 4;
const shock = pass(/* glsl */`
  uniform vec2 centre;
  uniform vec4 waves[${KICK_WAVES}]; // radius (screen heights), strength, width
  void main() {
    vec2 d = (vUv - centre) * vec2(aspect, 1.0);
    float r = max(length(d), 1e-4);
    vec2 n = d / r;
    float off = 0.0, edge = 0.0;
    for (int i = 0; i < ${KICK_WAVES}; i++) {
      float x = (r - waves[i].x) / waves[i].z;
      float g = exp(-x * x);
      off += waves[i].y * x * g;
      edge += waves[i].y * g;
    }
    vec2 k = n / vec2(aspect, 1.0);
    vec2 uv = vUv - k * off * 0.1;
    vec3 c = vec3(texture2D(tIn, mirrored(uv - k * edge * 0.007)).r, texture2D(tIn, mirrored(uv)).g,
                  texture2D(tIn, mirrored(uv + k * edge * 0.007)).b);
    gl_FragColor = vec4(c * (1.0 + 0.25 * edge), 1.0);
  }`, { centre: { value: new THREE.Vector2(0.5, 0.5) }, waves: { value: Array.from({ length: KICK_WAVES }, () => new THREE.Vector4(0, 0, 0.05, 0)) } });

// A quarter-size copy, each pixel the average of the 4×4 it stands for (four
// bilinear taps), so a star of a pixel or two isn't caught or missed.
const down = pass(/* glsl */`
  uniform vec2 texel; // one pixel of tIn
  void main() {
    vec3 c = texture2D(tIn, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(tIn, vUv + texel * vec2(1.0, -1.0)).rgb
           + texture2D(tIn, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(tIn, vUv + texel * vec2(1.0, 1.0)).rgb;
    gl_FragColor = vec4(c * 0.25, 1.0);
  }`, { texel: { value: new THREE.Vector2() } });

// Filter blur, in two: a wide soft blur of the quarter-size copy (a disc of
// samples on the golden angle), then the frame mixed part way toward it and
// a little dimmer -- what a lowpass filter does to a sound, done to the
// picture, with the orrery still there to see through it.
const defocusBlur = pass(/* glsl */`
  uniform float radius; // screen heights
  void main() {
    vec3 acc = vec3(0.0);
    for (int i = 0; i < 32; i++) {
      float f = (float(i) + 0.5) / 32.0;
      float a = float(i) * 2.39996323;
      acc += texture2D(tIn, vUv + sqrt(f) * radius * vec2(cos(a) / aspect, sin(a))).rgb;
    }
    gl_FragColor = vec4(acc / 32.0, 1.0);
  }`, { radius: { value: 0.03 } });
const defocusMix = pass(/* glsl */`
  uniform sampler2D tBlur;
  void main() {
    vec3 c = mix(texture2D(tIn, vUv).rgb, texture2D(tBlur, vUv).rgb, amount);
    c *= 1.0 - 0.15 * amount;
    gl_FragColor = vec4(c, 1.0);
  }`, { tBlur: { value: null } });

// The points of light: what's much brighter than the ring of pixels round it
// -- stars, moons, sparks -- at half size, and not the broad glow of the
// core, which a flare would only burn out to white.
const points = pass(/* glsl */`
  uniform vec2 texel;       // a few pixels of the frame, at 1080 lines
  uniform float threshold;
  void main() {
    vec3 c = texture2D(tIn, vUv).rgb, n = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398;
      n += texture2D(tIn, vUv + vec2(cos(a), sin(a)) * texel).rgb;
    }
    vec3 p = max(vec3(0.0), c - n / 8.0 * 1.15);
    gl_FragColor = vec4(p * smoothstep(threshold, threshold + 0.3, max(p.r, max(p.g, p.b))), 1.0);
  }`, { texel: { value: new THREE.Vector2() }, threshold: { value: 0.25 } });

// Glints and streaks, from the points: each drawn out into a six-pointed star
// (a cross-screen filter's, a mirrorball's), and into long horizontal streaks,
// faintly blue (an anamorphic lens's). Added to the frame after.
const flare = pass(/* glsl */`
  uniform vec2 texel;       // one pixel of tIn
  uniform float glints, streaks, spin;
  vec3 bright(vec2 uv) { return texture2D(tIn, uv).rgb; }
  void main() {
    vec3 acc = vec3(0.0);
    if (glints > 0.0) {
      for (int a = 0; a < 3; a++) {
        float ang = spin + float(a) * 1.0471976;
        vec2 dir = vec2(cos(ang), sin(ang)) * texel * (res.y / 360.0);
        for (int k = 1; k <= 14; k++) {
          float w = pow(0.8, float(k));
          acc += (bright(vUv + dir * float(k)) + bright(vUv - dir * float(k))) * w;
        }
      }
      acc *= 0.9 * glints;
    }
    if (streaks > 0.0) {
      vec3 s = vec3(0.0);
      vec2 dir = vec2(texel.x * res.y / 180.0, 0.0);
      for (int k = 1; k <= 24; k++) {
        float w = pow(0.88, float(k));
        s += (bright(vUv + dir * float(k)) + bright(vUv - dir * float(k))) * w;
      }
      acc += s * vec3(0.55, 0.75, 1.25) * 0.9 * streaks;
    }
    gl_FragColor = vec4(acc, 1.0);
  }`, { texel: { value: new THREE.Vector2() }, glints: { value: 0 }, streaks: { value: 0 }, spin: { value: 0 } });
// Echo: the frame of a beat ago and of two beats ago (kept at half size, see
// render), ghosted in under this one -- the brighter of the three, so it never
// burns out -- each a little larger and turned round the colour wheel the
// older it is: the groove seen repeating.
const echo = pass(/* glsl */`
  uniform sampler2D tEcho1, tEcho2;
  uniform float zoom1, zoom2, hue1, hue2;
  void main() {
    vec3 c = texture2D(tIn, vUv).rgb;
    vec3 a = max(vec3(0.0), hueTurn(texture2D(tEcho1, fromCentred(centred(vUv) / zoom1)).rgb, hue1));
    vec3 b = max(vec3(0.0), hueTurn(texture2D(tEcho2, fromCentred(centred(vUv) / zoom2)).rgb, hue2));
    gl_FragColor = vec4(max(c, max(a * 0.8 * amount, b * 0.45 * amount)), 1.0);
  }`, { tEcho1: { value: null }, tEcho2: { value: null }, zoom1: { value: 1 }, zoom2: { value: 1 }, hue1: { value: 0 }, hue2: { value: 0 } });

const addFlare = pass(/* glsl */`
  uniform sampler2D tFlare;
  void main() { gl_FragColor = vec4(texture2D(tIn, vUv).rgb + texture2D(tFlare, vUv).rgb, 1.0); }
`, { tFlare: { value: null } });

// ─── The look ─────────────────────────────────────────────────────────────────
// The frame folded into a pattern, one look dissolving into the next. All of
// them hear the music as the live kaleidoscope does (post.js): the kick
// punches the pattern outward, the snare twists it, the bass ripples it, and
// each chord glides the slice it mirrors to its root's place on the circle of
// fifths. The tiles are mirror-symmetric cells (square ones with four mirror
// lines, hexagonal ones with six), which meet without seams; the triangles are
// a kaleidoscope's own, three mirrors round an equilateral triangle, each
// triangle the mirror image of its neighbours; the shards a mirror broken
// into pieces, each showing the picture a little moved and turned, jumping
// on the kick; the tunnel maps the frame onto rings that fall endlessly
// inward (log-polar, mirrored from ring to ring).
const fold = pass(/* glsl */`
  uniform float lookA, lookB, mixAB, wedgesA, wedgesB;
  uniform float angle, sweep, zoom, ripple, phase, tile, depth, twist, shatter;
  uniform vec2 planetUv;   // where the planet is, and
  uniform float planetR;   // how big its cages look (screen heights)
  uniform sampler2D tHeld;
  vec4 src(vec2 uv) { return texture2D(tIn, uv); }
  // A mirrored wedge of n round a centre: the point's distance kept, its angle
  // folded (the folds turned by spin), then turned to the slice it mirrors.
  vec2 wedge(vec2 p, float n, float spin) {
    float r = length(p), w = 6.28318531 / n;
    float a = mod(atan(p.y, p.x) + spin, w);
    a = min(a, w - a) + sweep;
    return r * vec2(cos(a), sin(a));
  }
  vec2 hexCentre(vec2 p) {
    const vec2 s = vec2(1.0, 1.7320508);
    vec4 c = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
    vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s);
    return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? c.xy * s : (c.zw + 0.5) * s;
  }
  // The shards: the nearest of a grid of jittered points, and how far the
  // next nearest is beyond it (so the cracks between pieces, where it's not).
  vec3 shard(vec2 p) {
    vec2 q = p * tile * 1.2, g = floor(q), f = q - g;
    float best = 8.0, second = 8.0;
    vec2 id = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y)), c = g + o;
      float d = length(o + 0.15 + 0.7 * vec2(hash(c), hash(c + 7.31)) - f);
      if (d < best) { second = best; best = d; id = c; } else if (d < second) second = d;
    }
    return vec3(id, second - best);
  }
  vec2 lookAt(float look, float n, vec2 p) {
    if (look < 0.5) return fromCentred(p);                          // the orrery
    if (look > 5.5 && look < 6.5) {                                 // triangles
      // Where the point is on a grid of triangles, as weights on the three
      // corners of its triangle; the grid's corners coloured three ways, so
      // that across every edge the same colours face each other, and the
      // weights given to the slice's corners of those colours: the mirror image.
      vec2 q = rot(angle * 0.3) * p * tile * 0.9;
      vec2 uv = vec2(q.x - 0.57735027 * q.y, 1.15470054 * q.y);
      vec2 cell = floor(uv), f = uv - cell;
      vec3 w = f.x + f.y < 1.0 ? vec3(1.0 - f.x - f.y, f.x, f.y) : vec3(f.x + f.y - 1.0, 1.0 - f.y, 1.0 - f.x);
      float k = mod(cell.x + 2.0 * cell.y, 3.0);
      w = k < 0.5 ? w : k < 1.5 ? w.zxy : w.yzx;
      // The slice: a triangle over the cages' wires, turning round the planet with the chord.
      vec2 m = 0.45 * planetR * vec2(cos(sweep), sin(sweep));
      float R = 0.8 * planetR;
      vec2 s = m + R * (w.x * vec2(cos(sweep), sin(sweep)) + w.y * vec2(cos(sweep + 2.0943951), sin(sweep + 2.0943951))
                     + w.z * vec2(cos(sweep + 4.1887902), sin(sweep + 4.1887902)));
      return planetUv + s / vec2(aspect, 1.0);
    }
    if (look > 6.5) {                                               // shards
      vec3 sh = shard(p);
      float h1 = hash(sh.xy + 3.1), h2 = hash(sh.xy + 9.7), h3 = hash(sh.xy + 1.3);
      vec2 q = rot((h3 - 0.5) * 0.6 * shatter) * p * (0.92 + 0.16 * h1) + (vec2(h1, h2) - 0.5) * 0.16 * shatter;
      return fromCentred(q);
    }
    if (look < 1.5) return fromCentred(wedge(p, n, angle));         // kaleidoscope
    if (look < 3.5) {                                               // squares, hexagons
      // The cells' own mirrors stay square to the grid, or they'd stop meeting.
      vec2 q = rot(angle * 0.3) * p * tile;
      vec2 c = look < 2.5 ? floor(q) + 0.5 : hexCentre(q);
      // Each cell mirrors a slice of the cages -- their wires, not the white of
      // the core, nor the empty sky past them, whichever way the slice points --
      // sized to the planet however near the camera is, and gliding round it
      // with the chord.
      vec2 s = wedge(q - c, look < 2.5 ? 4.0 : 6.0, 0.0) * 1.1 * planetR + 0.45 * planetR * vec2(cos(sweep), sin(sweep));
      return planetUv + s / vec2(aspect, 1.0);
    }
    if (look < 4.5) return fromCentred(vec2(abs(p.x), p.y));         // mirror
    // (look 5: the tunnel)
    float r = max(length(p), 1e-4), period = 1.3862944;             // tunnel: each ring 4× the next
    float lr = mod(log(r) + depth, 2.0 * period);
    lr = lr > period ? 2.0 * period - lr : lr;
    float th = atan(p.y, p.x) + angle + twist * lr;
    return fromCentred(0.11 * exp(lr) * vec2(cos(th), sin(th)));
  }
  void main() {
    vec2 p = centred(vUv);
    float r = length(p);
    p *= zoom * (1.0 + ripple * sin(r * 40.0 - phase));
    vec4 c = src(mirrored(lookAt(lookB, wedgesB, p)));
    if (mixAB < 1.0) c = mix(src(mirrored(lookAt(lookA, wedgesA, p))), c, smoothstep(0.0, 1.0, mixAB));
    // The shards' cracks: a line of light along each, faint.
    float shards = (lookB > 6.5 ? smoothstep(0.0, 1.0, mixAB) : 0.0) + (lookA > 6.5 && mixAB < 1.0 ? 1.0 - smoothstep(0.0, 1.0, mixAB) : 0.0);
    if (shards > 0.0) c.rgb += vec3(0.75, 0.85, 1.0) * 0.35 * shards * (1.0 - smoothstep(0.0, 0.025, shard(p).z));
    gl_FragColor = c;
  }`, {
  lookA: { value: 0 }, lookB: { value: 0 }, mixAB: { value: 1 }, wedgesA: { value: 6 }, wedgesB: { value: 6 },
  angle: { value: 0 }, sweep: { value: 0 }, zoom: { value: 1 }, ripple: { value: 0 }, phase: { value: 0 },
  tile: { value: 2.5 }, depth: { value: 0 }, twist: { value: 0.35 }, shatter: { value: 1 },
  planetUv: { value: new THREE.Vector2(0.5, 0.5) }, planetR: { value: 0.2 },
});

// ─── Lens passes ──────────────────────────────────────────────────────────────

// Ripple: the picture seen through water -- rings rolling out from the middle
// (the planet, or the pattern's centre), deeper with the bass, the light caught
// on their crests, and a slow swell across them.
const ripple = pass(/* glsl */`
  uniform vec2 centre;
  uniform float depth, phase;
  void main() {
    vec2 d = (vUv - centre) * vec2(aspect, 1.0);
    float r = max(length(d), 1e-4);
    float w = sin(r * 26.0 - phase) * exp(-r * 1.1) + 0.45 * sin(r * 11.0 - phase * 0.55 + 1.7);
    vec2 off = d / r * w * depth + vec2(sin(vUv.y * 8.0 + phase * 0.3), cos(vUv.x * 6.0 + phase * 0.23)) * depth * 0.4;
    vec3 c = texture2D(tIn, mirrored(vUv + off / vec2(aspect, 1.0))).rgb;
    c *= 1.0 + clamp(w, -1.0, 1.0) * min(0.2, depth * 12.0);
    gl_FragColor = vec4(c, 1.0);
  }`, { centre: { value: new THREE.Vector2(0.5, 0.5) }, depth: { value: 0 }, phase: { value: 0 } });

// Zoom blur: the picture smeared outward along lines from the middle, as if
// rushing toward it -- a little always, a lot on the kick and as a drop lands.
const zoomBlur = pass(/* glsl */`
  uniform vec2 centre;
  uniform float spread;
  void main() {
    vec2 d = vUv - centre;
    vec3 acc = vec3(0.0);
    float sum = 0.0;
    for (int i = 0; i < 24; i++) {
      float f = float(i) / 23.0, w = 1.0 - 0.7 * f;
      acc += texture2D(tIn, centre + d * (1.0 - spread * f)).rgb * w;
      sum += w;
    }
    gl_FragColor = vec4(acc / sum, 1.0);
  }`, { centre: { value: new THREE.Vector2(0.5, 0.5) }, spread: { value: 0 } });

// Neon edges: wherever the picture changes sharply (a Sobel filter on its
// brightness), a line of the chord's colour, the picture dimmed under it.
const edges = pass(/* glsl */`
  uniform vec3 tint;
  uniform float glow;
  float l(vec2 o) { return luma(texture2D(tIn, vUv + o).rgb); }
  void main() {
    vec2 px = 1.5 * max(1.0, res.y / 1080.0) / res;
    float tl = l(vec2(-px.x, px.y)), t = l(vec2(0.0, px.y)), tr = l(px);
    float ml = l(vec2(-px.x, 0.0)), mr = l(vec2(px.x, 0.0));
    float bl = l(-px), b = l(vec2(0.0, -px.y)), br = l(vec2(px.x, -px.y));
    float gx = tr + 2.0 * mr + br - tl - 2.0 * ml - bl, gy = tl + 2.0 * t + tr - bl - 2.0 * b - br;
    float e = smoothstep(0.08, 0.6, length(vec2(gx, gy)));
    vec3 c = texture2D(tIn, vUv).rgb * (1.0 - 0.45 * amount);
    gl_FragColor = vec4(min(vec3(1.0), c + tint * e * glow), 1.0);
  }`, { tint: { value: new THREE.Vector3(1, 1, 1) }, glow: { value: 0 } });

// Pixelate: the picture in big pixels (a cell's middle for all of it), with a
// faint grid between them once they're big enough to see.
const pixelate = pass(/* glsl */`
  uniform float block; // pixels a side
  void main() {
    vec2 cells = res / block;
    vec3 c = texture2D(tIn, (floor(vUv * cells) + 0.5) / cells).rgb;
    vec2 f = fract(vUv * cells);
    c *= 1.0 - 0.18 * step(1.0 - 1.5 / block, max(f.x, f.y)) * step(6.0, block);
    gl_FragColor = vec4(c, 1.0);
  }`, { block: { value: 1 } });

const aberration = pass(/* glsl */`
  uniform float spread;
  void main() {
    vec2 d = vUv - 0.5;
    float k = spread * (0.3 + dot(d, d) * 3.0);
    gl_FragColor = vec4(texture2D(tIn, 0.5 + d * (1.0 + k)).r, texture2D(tIn, vUv).g,
                        texture2D(tIn, 0.5 + d * (1.0 - k)).b, 1.0);
  }`, { spread: { value: 0 } });

// Glitch: bands of the picture torn sideways, their colours slipping apart,
// some blown up into blocks -- a new tear each time it fires. Some of the torn
// bands come back recoloured (as many as \`colour\` says): their channels
// swapped round, their colours turned to the opposite side of the wheel, or
// flooded with the chord's colour by brightness. Each keeps its brightness,
// so a band never flashes white out of a dark frame.
const glitch = pass(/* glsl */`
  uniform float seed, colour;
  uniform vec3 tint;
  void main() {
    vec2 uv = vUv;
    float rows = 6.0 + floor(hash(vec2(seed, 3.0)) * 30.0);
    float row = floor(uv.y * rows);
    float torn = step(1.0 - 0.7 * amount, hash(vec2(row, seed)));
    uv.x += torn * (hash(vec2(row, seed + 1.0)) - 0.5) * 0.25 * amount;
    float blocky = torn * step(0.6, hash(vec2(row, seed + 2.0)));
    vec2 cell = vec2(aspect, 1.0) * (20.0 + 60.0 * hash(vec2(row, seed + 4.0)));
    uv = mix(uv, (floor(uv * cell) + 0.5) / cell, blocky);
    float slip = (0.004 + (0.02 + 0.02 * colour) * torn) * amount;
    vec3 c = vec3(texture2D(tIn, fract(uv + vec2(slip, 0.0))).r, texture2D(tIn, fract(uv)).g,
                  texture2D(tIn, fract(uv - vec2(slip, 0.0))).b);
    float recolour = torn * step(1.0 - colour * 0.85, hash(vec2(row, seed + 6.0)));
    if (recolour > 0.0) {
      float l = luma(c), kind = hash(vec2(row, seed + 5.0));
      vec3 alt = kind < 0.3 ? c.gbr
               : kind < 0.55 ? c.brg
               : kind < 0.8 ? vec3(l) + (vec3(l) - c) * 1.6               // the opposite colour
               : tint * (0.25 + 1.6 * l);                                  // the chord's colour
      alt *= l / max(luma(alt), 1e-3);                                     // at the band's brightness
      c = mix(c, clamp(alt, 0.0, 1.0), recolour);
    }
    gl_FragColor = vec4(c, 1.0);
  }`, { seed: { value: 0 }, colour: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) } });

// CRT: a curved tube, scanlines and an aperture grille, and a glow -- the
// same number of lines however large the video.
const CRT_GAIN = '1.28';
const crt = pass(/* glsl */`
  void main() {
    vec2 q = vUv * 2.0 - 1.0;
    q *= 1.0 + amount * 0.06 * dot(q, q);
    vec2 uv = q * 0.5 + 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    vec3 c = texture2D(tIn, uv).rgb;
    vec3 glow = (texture2D(tIn, uv + vec2(2.0, 0.0) / res).rgb + texture2D(tIn, uv - vec2(2.0, 0.0) / res).rgb) * 0.5;
    c = max(c, glow * 0.8);
    float line = 0.5 + 0.5 * cos(uv.y * 270.0 * 6.28318531);
    c *= mix(1.0, 0.55 + 0.6 * line, amount);
    float sub = mod(floor(gl_FragCoord.x / max(1.0, res.y / 1080.0)), 3.0);
    vec3 mask = sub < 1.0 ? vec3(1.0, 0.7, 0.7) : sub < 2.0 ? vec3(0.7, 1.0, 0.7) : vec3(0.7, 0.7, 1.0);
    c *= mix(vec3(1.0), mask * 1.2, amount * 0.6);
    // The lines, the grille and the tube's curve take a quarter of the light;
    // a tube made it up in the lines, so the picture is about as bright as it
    // was (measured over RETRO frames: 25% darker before this, 8% at 1.2).
    c *= mix(1.0, ${CRT_GAIN}, amount);
    c *= 1.0 - amount * 0.5 * pow(length(q) * 0.72, 4.0);
    gl_FragColor = vec4(c, 1.0);
  }`);

// VHS: the colour smeared sideways past the picture (chroma has a fraction of
// a tape's bandwidth), the lines wobbling, a tracking band rolling up, noise.
const vhs = pass(/* glsl */`
  vec3 yiq(vec3 c) { return mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312) * c; }
  vec3 rgb(vec3 c) { return mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703) * c; }
  void main() {
    vec2 uv = vUv;
    float band = fract(time * 0.07);
    float inBand = smoothstep(0.04, 0.0, abs(uv.y - band));
    uv.x += amount * (0.0015 * sin(uv.y * 300.0 + time * 7.0) + 0.012 * inBand * (hash(vec2(floor(uv.y * 200.0), floor(time * 30.0))) - 0.5));
    float px = 1.0 / res.x * (res.y / 480.0);
    vec3 y = yiq(texture2D(tIn, uv).rgb);
    vec2 iq = vec2(0.0);
    for (int k = -4; k <= 4; k++) iq += yiq(texture2D(tIn, uv + vec2(float(k) * 3.0 * px + 4.0 * px, 0.0)).rgb).yz;
    vec3 c = rgb(vec3(y.x, mix(y.yz, iq / 9.0, amount)));
    float n = hash(vUv * res + floor(time * 30.0));
    c += amount * ((n - 0.5) * 0.06 + inBand * n * 0.15);
    c = mix(c, c * vec3(1.05, 0.98, 0.9), amount * 0.6);
    gl_FragColor = vec4(c, 1.0);
  }`);

// Film: grain (more in the mid-tones, as on stock), a red glow round the
// highlights (halation), the frame weaving in the gate, lifted blacks, a vignette.
const film = pass(/* glsl */`
  uniform vec2 weave;
  void main() {
    vec2 uv = vUv + weave * amount;
    vec3 c = texture2D(tIn, uv).rgb;
    vec3 halo = vec3(0.0);
    for (int i = 0; i < 16; i++) {
      float a = float(i) * 2.39996323, f = (float(i) + 0.5) / 16.0;
      vec3 h = texture2D(tIn, uv + vec2(cos(a) / aspect, sin(a)) * 0.008 * sqrt(f)).rgb;
      halo += h * smoothstep(0.7, 1.0, luma(h));
    }
    c += halo / 16.0 * vec3(0.9, 0.25, 0.08) * amount;
    float l = luma(c);
    float g = hash(vUv * res + fract(time) * 100.0) - 0.5;
    c += g * amount * 0.12 * (1.0 - abs(l * 2.0 - 1.0) * 0.7);
    c = mix(c, 0.035 + c * 0.95, amount);
    vec2 d = vUv - 0.5;
    c *= 1.0 - amount * 0.45 * dot(d, d) * 2.5;
    gl_FragColor = vec4(c, 1.0);
  }`, { weave: { value: new THREE.Vector2() } });

// Light leaks: warm light come in round the edges of the gate, three soft
// glows drifting slowly round the frame, flaring as a section begins; added
// as light is (screened, so it never clips).
const leaks = pass(/* glsl */`
  uniform float flare;
  void main() {
    vec3 c = texture2D(tIn, vUv).rgb, leak = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      float fi = float(i), a = time * (0.045 + 0.02 * fi) + fi * 2.1;
      vec2 at = 0.5 + vec2(cos(a), sin(a * 1.3 + fi)) * vec2(0.62, 0.6);
      vec2 d = (vUv - at) * vec2(aspect, 1.0);
      float g = exp(-dot(d, d) / (0.07 + 0.05 * fi));
      leak += (i == 0 ? vec3(1.0, 0.42, 0.12) : i == 1 ? vec3(1.0, 0.18, 0.3) : vec3(1.0, 0.72, 0.32)) * g;
    }
    leak = min(vec3(1.0), leak * amount * (0.45 + 0.6 * flare));
    gl_FragColor = vec4(1.0 - (1.0 - c) * (1.0 - leak), 1.0);
  }`, { flare: { value: 0 } });

// Halftone: the picture as dots of red, green and blue light on black, as a
// screen seen close (each on its own slant, as a print's inks are), each dot
// as large as its colour is bright -- about as much light as there was.
const halftone = pass(/* glsl */`
  uniform float cell; // pixels
  float dots(float a, float ink) {
    vec2 f = fract(rot(a) * gl_FragCoord.xy / cell) - 0.5;
    float r = sqrt(clamp(ink, 0.0, 1.0)) * 0.6;
    return 1.0 - smoothstep(r - 0.07, r + 0.07, length(f));
  }
  void main() {
    vec3 c = texture2D(tIn, vUv).rgb;
    vec3 h = vec3(dots(0.2618, c.r), dots(1.309, c.g), dots(0.7854, c.b)) * 0.9;
    gl_FragColor = vec4(mix(c, h, amount), 1.0);
  }`, { cell: { value: 7 } });

// Grade: a colour treatment. Lift, gamma and gain per channel and saturation,
// then optionally two-tone (duotone, from shadow to highlight colour),
// optionally everything grey but the colours near one hue (the chord root's),
// and optionally PRISM: every colour turned round the wheel by its brightness,
// from the chord's hue, so dim colours are one hue, brighter ones the next and
// the brightest the next again, turning with the chords. A grade changes
// colour but doesn't take light away: where it would leave a pixel darker than
// it was, above the shadows, the pixel is brought back up (the neon grade,
// measured, had taken a third of the light; lifts that add light stay).
export const GRADES = {
  neutral: { lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1, 1, 1], sat: 1.1 },
  cool:    { lift: [0, 0.01, 0.03], gamma: [0.95, 1, 1.08], gain: [0.92, 1, 1.1], sat: 0.85 },
  warm:    { lift: [0.03, 0.015, 0], gamma: [1.08, 1, 0.92], gain: [1.08, 1, 0.88], sat: 1.15 },
  neon:    { lift: [0.02, 0, 0.04], gamma: [1, 0.92, 1.05], gain: [1.1, 0.9, 1.15], sat: 1.35, duo: [[0.05, 0.0, 0.12], [1.0, 0.35, 0.85]], duoMix: 0.35 },
  teal:    { lift: [0, 0.02, 0.03], gamma: [1.05, 1, 0.95], gain: [1.1, 1, 0.9], sat: 1.05, duo: [[0.0, 0.08, 0.1], [1.0, 0.75, 0.5]], duoMix: 0.3 },
  mono:    { lift: [0.01, 0.01, 0.01], gamma: [1, 1, 1], gain: [1.05, 1.05, 1.05], sat: 1, accent: 1 },
  acid:    { lift: [0, 0.015, 0.03], gamma: [1, 1.04, 1], gain: [1.12, 0.95, 1.12], sat: 1.45, duo: [[0.0, 0.04, 0.1], [0.35, 1.0, 0.95]], duoMix: 0.28 },
  prism:   { lift: [0, 0, 0], gamma: [1, 1, 1], gain: [1.05, 1.05, 1.05], sat: 1.3, prism: 0.8 },
  dream:   { lift: [0.022, 0.018, 0.035], gamma: [1.08, 1.04, 1.08], gain: [1, 0.98, 1.02], sat: 0.85 },
};
const grade = pass(/* glsl */`
  uniform vec3 lift, gamma, gain, duoA, duoB;
  uniform float sat, duoMix, accent, accentHue, prism, prismHue;
  vec3 hsv(vec3 c) {
    vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
    vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
    vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
    float d = q.x - min(q.w, q.y);
    return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x);
  }
  void main() {
    vec3 o = texture2D(tIn, vUv).rgb, c = o;
    c = pow(max(vec3(0.0), c * gain + lift * (1.0 - c)), 1.0 / gamma);
    float l = luma(c);
    c = mix(vec3(l), c, sat);
    c = mix(c, mix(duoA, duoB, smoothstep(0.0, 0.9, l)) * (0.4 + 0.8 * l), duoMix);
    if (accent > 0.0) {
      vec3 h = hsv(o);
      float dh = abs(fract(h.x - accentHue + 0.5) - 0.5);
      float keep = exp(-dh * dh / 0.004) * smoothstep(0.15, 0.4, h.y);
      c = mix(c, mix(vec3(l), c, keep), accent);
    }
    if (prism > 0.0) {
      // Each colour turned round the wheel by its brightness, from the chord's
      // turn, and made more vivid; greys have no hue to turn, so black stays
      // black and the white-hot core white.
      vec3 p = hueTurn(c, 6.28318531 * (prismHue + 0.9 * l));
      p = mix(vec3(l), p, 1.0 + 0.8 * prism);
      c = mix(c, clamp(p, 0.0, 1.0), prism);
    }
    // Never darker -- above the shadows: there a grade may deepen, as space
    // should stay black (bringing a dark pixel's brightness back through the
    // channels a grade had left turned it to coloured haze).
    float lo = luma(o), lc = luma(c);
    if (lc < lo) c = min(vec3(1.0), c * mix(1.0, min(2.5, lo / max(lc, 1e-4)), smoothstep(0.06, 0.3, lo)));
    gl_FragColor = vec4(mix(o, c, amount), 1.0);
  }`, {
  lift: { value: new THREE.Vector3() }, gamma: { value: new THREE.Vector3(1, 1, 1) }, gain: { value: new THREE.Vector3(1, 1, 1) },
  sat: { value: 1 }, duoA: { value: new THREE.Vector3() }, duoB: { value: new THREE.Vector3(1, 1, 1) }, duoMix: { value: 0 },
  accent: { value: 0 }, accentHue: { value: 0 }, prism: { value: 0 }, prismHue: { value: 0 },
});

// ─── Finish ───────────────────────────────────────────────────────────────────
// Letterbox bars (to 2.39:1), a flash, a fade to black, the titles over it,
// and a dither of half a level, so dark gradients don't band in the encode.
const finish = pass(/* glsl */`
  uniform float bars, flash, fade, titleAlpha, titleDim;
  uniform vec3 flashColour;
  uniform sampler2D tTitles;
  void main() {
    vec3 c = texture2D(tIn, vUv).rgb;
    c = c + flash * flashColour * (0.35 + 0.65 * c);
    float edge = bars * 0.5;
    c *= step(edge, vUv.y) * step(edge, 1.0 - vUv.y);
    c *= 1.0 - fade;
    vec4 t = texture2D(tTitles, vUv);
    c *= 1.0 - titleDim * titleAlpha; // the picture steps back behind a card in the middle
    c = mix(c, t.rgb, t.a * titleAlpha);
    c += (hash(vUv * res + fract(time) * 61.0) - 0.5) / 255.0;
    gl_FragColor = vec4(c, 1.0);
  }`, {
  bars: { value: 0 }, flash: { value: 0 }, fade: { value: 0 }, titleAlpha: { value: 0 }, titleDim: { value: 0 },
  flashColour: { value: new THREE.Vector3(1, 1, 1) }, tTitles: { value: null },
});

// Motion blur: a frame as the average of several moments across its shutter
// (see video/stage.js), each one finished -- every effect drawn, the folds
// turned to that moment -- and added in at its share; then shown, dithered
// once more, as the 8-bit frame it is.
const accumulate = pass(/* glsl */`
  void main() { gl_FragColor = vec4(texture2D(tIn, vUv).rgb * amount, 1.0); }
`, {}, THREE.AdditiveBlending);
const develop = pass(/* glsl */`
  void main() { gl_FragColor = vec4(texture2D(tIn, vUv).rgb + (hash(vUv * res + fract(time) * 37.0) - 0.5) / 255.0, 1.0); }
`);
const copyOut = pass(/* glsl */`
  void main() { gl_FragColor = vec4(texture2D(tIn, vUv).rgb, 1.0); }
`);

// ─── Targets ──────────────────────────────────────────────────────────────────
const ping = target(), pong = target(), quarter = target(), quarterBlur = target(), half = target(), half2 = target();
const history = [target(), target()];
const exposed = target(), exposures = target(); // motion blur: one moment's finished frame, and the moments summed
const echoes = [target(), target()]; // the frames of a beat ago and two beats ago, half size
// The sky drawn on its own, for the lens: 8-bit display values, as the scene's frame is (post.js).
const skyFrame = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, depthBuffer: false });
const size = new THREE.Vector2();
const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;

function resize() {
  renderer.getDrawingBufferSize(size);
  for (const t of [ping, pong, exposed, exposures, skyFrame]) t.setSize(size.x, size.y);
  // The trails are the picture's past, which a new size mustn't wipe (a still
  // drawn at another size, see stage.js): each carried over, scaled.
  for (let i = 0; i < history.length; i++) {
    const was = history[i];
    if (was.width === size.x && was.height === size.y) continue;
    const next = target();
    next.setSize(size.x, size.y);
    if (trailsOn) run(copyOut, was.texture, next);
    was.dispose();
    history[i] = next;
  }
  renderer.initRenderTarget(skyFrame); // the screen is copied straight into its texture
  for (const t of [quarter, quarterBlur]) t.setSize(Math.max(1, size.x >> 2), Math.max(1, size.y >> 2));
  for (const t of [half, half2]) t.setSize(Math.max(1, size.x >> 1), Math.max(1, size.y >> 1));
  // (The echoes are the picture's past too, but only a beat of it: a new size starts them afresh.)
  for (const t of echoes) {
    if (t.width === Math.max(1, size.x >> 1) && t.height === Math.max(1, size.y >> 1)) continue;
    t.setSize(Math.max(1, size.x >> 1), Math.max(1, size.y >> 1));
    renderer.setRenderTarget(t); renderer.clear();
  }
  renderer.setRenderTarget(null);
}

// ─── Each frame ───────────────────────────────────────────────────────────────
let time = 0, drift = 0, root = 0, angle = 0, phase = 0, depth = 0, spin = 0;
let trailTurn = 0, trailSign = 1, lastChord = '';
let tear = 0, tearSeed = 0, trailsOn = false;
let shockSeen = -1, shockAt = -Infinity, shockIds = []; // the kicks that sent a shockwave
let echoBeat = null, echoesOn = false, ripplePhase = 0;
let wedges = { from: 6, to: 6 }, lastTo = null, tunnelWay = 1;
// Draws of their own (from the stage's seeded Math.random, once): the glitch
// draws on every frame drawn, and motion blur draws several to a frame, so
// sharing one stream, turning blur on changed every look after it.
const lookRandom = seeded(Math.floor(Math.random() * 2 ** 32)), tearRandom = seeded(Math.floor(Math.random() * 2 ** 32));
resizeHandlers.push(resize); // (after the state above: resizing reads trailsOn)
resize();
const turnTo = (from, to) => ((to - from) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
const _v = new THREE.Vector3();

// Where the planet is on the screen (uv), and how big its cages look (screen heights).
function planet() {
  camera.updateMatrixWorld(); // this frame's camera (the render would only update it after)
  _v.set(0, 0, 0).project(camera);
  const dist = camera.position.length();
  const r = 1.55 / (dist * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  return { x: _v.x * 0.5 + 0.5, y: _v.y * 0.5 + 0.5, r, behind: _v.z > 1 };
}

function run(q, input, output, uniforms = {}) {
  const u = q.material.uniforms;
  u.tIn.value = input;
  u.res.value.set(output ? output.width : size.x, output ? output.height : size.y);
  u.aspect.value = size.x / size.y;
  u.time.value = time;
  for (const k in uniforms) {
    if (u[k].value?.set && Array.isArray(uniforms[k])) u[k].value.set(...uniforms[k]);
    else u[k].value = uniforms[k];
  }
  renderer.setRenderTarget(output);
  q.render(renderer);
}

// A flash is the chord root's colour, pale (as the moons draw it, lighter).
const _flash = new THREE.Color();
// The chord's colour, vivid: what the glitch floods a band with.
const _chord = new THREE.Color();
function chordColour() {
  const palette = ((state.rootMidi % 12) * 15 + 180 + state.era * 40) % 360;
  _chord.setHSL((music.chord.length ? pcHue(music.chord[0], palette) : palette) / 360, 0.95, 0.55);
  return [_chord.r, _chord.g, _chord.b];
}

function flashTint() {
  const palette = ((state.rootMidi % 12) * 15 + 180 + state.era * 40) % 360;
  _flash.setHSL((music.chord.length ? pcHue(music.chord[0], palette) : palette) / 360, 0.6, 0.8);
  return [_flash.r, _flash.g, _flash.b];
}

// The scene in two, for the lens: the sky alone into skyFrame, and the rest
// into the scene's frame. Additive light, so the two add up to the whole.
function drawSplit() {
  const was = scene.children.map(o => o.visible);
  scene.children.forEach((o, i) => { o.visible = was[i] && !!o.userData.sky; });
  renderer.setRenderTarget(null);
  renderer.render(scene, camera);
  renderer.copyFramebufferToTexture(skyFrame.texture);
  scene.children.forEach((o, i) => { o.visible = was[i] && !o.userData.sky; });
  drawScene();
  scene.children.forEach((o, i) => { o.visible = was[i]; });
}
const lensing = P => fx.lens > 0 && !P.behind;
const lensUniforms = P => ({ centre: [P.x, P.y], einstein: P.r * (1.15 + 0.5 * music.roleLevel.bass + 0.3 * music.hits.kick), amount: fx.lens });

// Every pass drawn once, into a scrap target, so each shader is compiled
// before it's needed: otherwise the first time a look or an effect appears,
// the preview stalls while the GPU compiles it.
const ALL_PASSES = [trails, lens, shock, down, defocusBlur, defocusMix, points, flare, addFlare, echo, fold,
  ripple, zoomBlur, edges, pixelate, aberration, glitch, crt, vhs, film, leaks, halftone, grade, finish, accumulate, develop, copyOut];
function warmPasses() {
  const scrap = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  for (const q of ALL_PASSES) {
    for (const u of Object.values(q.material.uniforms)) if (u.value === null) u.value = blank;
    run(q, blank, scrap);
  }
  scrap.dispose();
}

// The same for the live view, where the music is being played by this page too and a
// stall of a tenth of a second is a hole in it: compiled by the browser on the side, then
// drawn once each, a pass a frame.
const nextFrame = () => new Promise(requestAnimationFrame);
async function warmGently() {
  const scrap = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  for (const q of ALL_PASSES) {
    for (const u of Object.values(q.material.uniforms)) if (u.value === null) u.value = blank;
    renderer.setRenderTarget(q === finish ? null : scrap); // what it draws to is part of what's compiled
    const compiled = renderer.compileAsync(q._mesh, camera);
    renderer.setRenderTarget(null);
    await compiled;
    await nextFrame();
    run(q, blank, scrap);
    renderer.setRenderTarget(null);
  }
  scrap.dispose();
}

export const chain = {
  warm: warmPasses,
  warmGently,

  // The trails forgotten: the picture jumped (the preview's playhead moved),
  // and what they remember is of somewhere else.
  clearTrails() {
    for (const t of [...history, ...echoes]) { renderer.setRenderTarget(t); renderer.clear(); }
    renderer.setRenderTarget(null);
    trailsOn = echoesOn = false;
    echoBeat = null;
    shockAt = -Infinity; shockIds = [];
  },

  // Motion blur: while set, { i, n }, the frame drawn is moment `i` of `n`
  // across the shutter, added into the sum rather than shown; develop()
  // then shows their average.
  exposure: null,
  develop() { run(develop, exposures.texture, null); },

  // Drawn over the folded frame, into its target: the warp's streaks down the tunnel (warp.js sets it).
  overlay: null,

  render(dt) {
    time += dt;
    // All night in the live view: kept small enough for a shader's precision. (An hour
    // is a whole number of turns of everything that follows it at a steady rate.)
    if (time > 3600) { time -= 3600; shockAt -= 3600; }
    if (Math.abs(depth) > 1000) depth %= 2 * 1.3862944; // the tunnel's two rings (fold, above)
    const P = planet();
    // The scene (lensed, if the lens is on), then its bloom.
    if (lensing(P)) {
      drawSplit();
      run(lens, skyFrame.texture, ping, { tFg: sceneFrame.texture, ...lensUniforms(P) });
      run(copyOut, ping.texture, sceneFrame);
    } else drawScene();
    addBloom(dt);

    const { hits, roleLevel } = music;
    let cur = sceneFrame.texture, flip = false;
    const next = () => (flip = !flip) ? ping : pong;

    // Trails
    const chordKey = music.chord.join();
    if (chordKey !== lastChord) { if (lastChord) trailSign = -trailSign; lastChord = chordKey; }
    const trailing = Math.max(fx.trails, 0.5 * fx.spectrum); // SPECTRUM needs trails to colour
    if (trailing > 0) {
      const tau = 0.1 + 0.7 * trailing; // seconds a trail takes to fade to a third
      trailTurn += (trailSign * (0.05 + 0.1 * trailing) - trailTurn) * (1 - Math.exp(-dt / 1.5));
      const [a, b] = history;
      run(trails, cur, b, {
        tPrev: a.texture, decay: Math.exp(-dt / tau),
        zoom: Math.exp(dt * (0.03 + 0.12 * roleLevel.bass + 0.12 * hits.kick) * trailing), turn: trailTurn * dt,
        hue: fx.spectrum * dt * 2.6, // radians a second: once round the wheel in about 2.4 s at full
      });
      history.reverse();
      cur = b.texture;
      trailsOn = true;
    } else if (trailsOn) {
      for (const t of history) { renderer.setRenderTarget(t); renderer.clear(); }
      trailsOn = false;
    }

    // Which kicks send a wave: one at most every two beats (less a little, for swing).
    const gap = 1.9 * 60 / Math.max(40, state.tempo || 120);
    for (const s of music.strikes) {
      if (s.kind !== 'kick' || s.id <= shockSeen) continue;
      shockSeen = s.id;
      const born = time - s.age;
      if (born - shockAt >= gap) { shockAt = born; shockIds.push(s.id); }
    }
    if (shockIds.length > 8) shockIds = shockIds.slice(-8);
    if (fx.shock > 0 && !P.behind) {
      const waves = shock.material.uniforms.waves.value;
      let n = 0;
      for (let i = music.strikes.length - 1; i >= 0 && n < KICK_WAVES; i--) {
        const s = music.strikes[i];
        if (s.kind !== 'kick' || s.age > 1.2 || !shockIds.includes(s.id)) continue;
        waves[n++].set(P.r * 1.2 + s.age * 1.1, s.vel * fx.shock * Math.exp(-s.age / 0.35), 0.03 + s.age * 0.04, 0);
      }
      while (n < KICK_WAVES) waves[n++].set(0, 0, 0.05, 0);
      const out = next();
      run(shock, cur, out, { centre: [P.x, P.y] });
      cur = out.texture;
    }

    if (fx.defocus > 0.002) {
      run(down, cur, quarter, { texel: [1 / size.x, 1 / size.y] });
      run(defocusBlur, quarter.texture, quarterBlur, { radius: 0.008 + 0.035 * fx.defocus });
      const out = next();
      run(defocusMix, cur, out, { tBlur: quarterBlur.texture, amount: Math.min(0.6, fx.defocus * 0.9) });
      cur = out.texture;
    }

    if (fx.glints > 0 || fx.streaks > 0) {
      spin += dt * 0.15;
      const px = size.y / 1080;
      run(points, cur, half, { texel: [4 * px / size.x, 4 * px / size.y], threshold: 0.12 });
      run(flare, half.texture, half2, {
        texel: [2 / size.x, 2 / size.y], glints: fx.glints * (0.6 + 0.8 * hits.hat), streaks: fx.streaks * (0.7 + 0.6 * roleLevel.lead), spin,
      });
      const out = next();
      run(addFlare, cur, out, { tFlare: half2.texture });
      cur = out.texture;
    }

    // Echo: a beat's frame kept as each beat begins (from before the echoes are
    // drawn into it, or they'd echo themselves); the two drawn in under this one.
    const beatNow = Math.floor(fx.beat);
    if (fx.echo > 0) {
      if (echoBeat !== beatNow && dt > 0) {
        if (echoBeat !== null) {
          echoes.reverse();
          run(copyOut, cur, echoes[0]);
          echoesOn = true;
        }
        echoBeat = beatNow;
      }
      if (echoesOn) {
        const into = Math.min(1, Math.max(0, fx.beat - beatNow));
        const out = next();
        run(echo, cur, out, {
          amount: Math.min(1.5, fx.echo) * (1 - 0.4 * into), tEcho1: echoes[0].texture, tEcho2: echoes[1].texture,
          zoom1: 1 + 0.07 * (1 + into), zoom2: 1 + 0.07 * (2 + into), hue1: 0.6 * fx.echo, hue2: 1.2 * fx.echo,
        });
        cur = out.texture;
      }
    } else if (echoesOn) {
      for (const t of echoes) { renderer.setRenderTarget(t); renderer.clear(); }
      echoesOn = false; echoBeat = null;
    }

    // The look.
    const look = fx.look;
    if (look.to !== lastTo) {
      wedges = { from: wedges.to, to: 3 + (wedges.to - 3 + 1 + Math.floor(lookRandom() * 3)) % 4 };
      lastTo = look.to;
    }
    angle = (angle + (0.05 + 1.2 * hits.snare) * dt) % (Math.PI * 2);
    drift = (drift - 0.12 * dt) % (Math.PI * 2);
    if (music.chord.length) root += turnTo(root, pcAngle(music.chord[0])) * (1 - Math.exp(-dt / 0.5));
    phase = (phase + 8 * dt) % (Math.PI * 2);
    // The tunnel falls inward, or, with the warp's streaks flying out over it,
    // flows outward with them: both the one way, forward.
    tunnelWay += ((fx.warp > 0.01 ? -1 : 1) - tunnelWay) * (1 - Math.exp(-dt / 0.6));
    depth += dt * fx.tunnel * tunnelWay;
    if (look.from !== 'orrery' || look.to !== 'orrery') {
      const out = next();
      run(fold, cur, out, {
        lookA: LOOKS.indexOf(look.from), lookB: LOOKS.indexOf(look.to), mixAB: look.mix,
        wedgesA: wedges.from, wedgesB: wedges.to, angle, sweep: drift + root,
        zoom: 1 - 0.1 * Math.max(hits.kick, 0.6 * hits.crash), ripple: 0.03 * roleLevel.bass, phase,
        tile: 2.5, depth, twist: 0.35, shatter: 1 + 1.2 * hits.kick,
        planetUv: P.behind ? [0.5, 0.5] : [P.x, P.y], planetR: Math.min(0.5, Math.max(0.05, P.r)),
      });
      chain.overlay?.(out); // (the warp's streaks, down the tunnel, see warp.js)
      cur = out.texture;
    }

    // Ripple, zoom blur: centred on the planet in the orrery as it is (or the
    // 3D mirrors), on the pattern's middle in a fold.
    const centre = look.to === 'orrery' && !P.behind ? [P.x, P.y] : [0.5, 0.5];
    ripplePhase = (ripplePhase + dt * (2.5 + 4 * roleLevel.bass)) % (Math.PI * 200);
    if (fx.ripple > 0) {
      const out = next();
      run(ripple, cur, out, { centre, depth: fx.ripple * (0.004 + 0.016 * roleLevel.bass + 0.006 * hits.kick), phase: ripplePhase });
      cur = out.texture;
    }
    const spread = fx.zoom * (0.012 + 0.09 * hits.kick + 0.22 * fx.punch);
    if (spread > 0.002) {
      const out = next();
      run(zoomBlur, cur, out, { centre, spread: Math.min(0.5, spread) });
      cur = out.texture;
    }
    if (fx.edges > 0) {
      const out = next();
      run(edges, cur, out, { amount: Math.min(1, fx.edges), tint: chordColour(), glow: fx.edges * (0.7 + 0.8 * hits.snare) });
      cur = out.texture;
    }

    if (fx.aberration > 0) {
      const out = next();
      run(aberration, cur, out, { spread: fx.aberration * (0.004 + 0.016 * hits.kick + 0.008 * hits.snare) });
      cur = out.texture;
    }

    // Pixelate: a little always, big pixels on the snare, sharpening as it fades.
    const block = Math.floor((size.y / 1080) * (1 + fx.pixel * (2 + 40 * hits.snare * hits.snare)));
    if (fx.pixel > 0 && block >= 2) {
      const out = next();
      run(pixelate, cur, out, { block });
      cur = out.texture;
    }

    // A new tear on each snare (and now and then besides), lasting a moment.
    tear = Math.max(tear * Math.exp(-dt / 0.08), hits.snare > 0.6 ? 1 : 0);
    // (Only as time moves on: a frame drawn again is the same frame.)
    if (dt > 0 && (hits.snare > 0.6 || tearRandom() < dt * 2)) tearSeed = tearRandom() * 100;
    const glitchAmount = fx.glitch * Math.min(1, 0.15 + tear);
    if (glitchAmount > 0.01) {
      const out = next();
      run(glitch, cur, out, { amount: glitchAmount, seed: tearSeed, colour: fx.glitchColour, tint: chordColour() });
      cur = out.texture;
    }

    for (const [q, amt, extra] of [[crt, fx.crt], [vhs, fx.vhs],
      [film, fx.film, { weave: [Math.sin(time * 3.1) * 0.0007 + Math.sin(time * 7.3) * 0.0004, Math.sin(time * 2.3) * 0.0009] }]]) {
      if (amt <= 0) continue;
      const out = next();
      run(q, cur, out, { amount: amt, ...extra });
      cur = out.texture;
    }
    if (fx.leaks > 0) {
      const out = next();
      run(leaks, cur, out, { amount: fx.leaks, flare: Math.exp(-fx.sectionAge / 1.5) + 0.4 * hits.crash });
      cur = out.texture;
    }
    if (fx.halftone > 0) {
      const out = next();
      run(halftone, cur, out, { amount: Math.min(1, fx.halftone), cell: Math.max(4, size.y / 150) });
      cur = out.texture;
    }

    if (fx.grade > 0) {
      const g = GRADES[fx.gradeKind] ?? GRADES.neutral;
      const palette = ((state.rootMidi % 12) * 15 + 180 + state.era * 40) % 360; // as animate.js's
      const hueOf = music.chord.length ? pcHue(music.chord[0], palette) : palette;
      const out = next();
      run(grade, cur, out, {
        amount: fx.grade, lift: g.lift, gamma: g.gamma, gain: g.gain, sat: g.sat,
        duoA: g.duo?.[0] ?? [0, 0, 0], duoB: g.duo?.[1] ?? [1, 1, 1], duoMix: g.duoMix ?? 0,
        accent: g.accent ?? 0, accentHue: hueOf / 360,
        prism: g.prism ?? 0, prismHue: (hueOf / 360 + time * 0.015) % 1,
      });
      cur = out.texture;
    }

    const exposure = chain.exposure;
    run(finish, cur, exposure ? exposed : null, {
      bars: fx.letterbox * (1 - (size.x / size.y) / 2.39) * (size.x / size.y > 1.2 ? 1 : 0),
      flash: Math.min(1, fx.flash), flashColour: flashTint(), fade: Math.min(1, fx.fade),
      tTitles: fx.titles ?? blank, titleAlpha: fx.titles ? fx.titleAlpha : 0, titleDim: fx.titleDim ?? 0,
    });
    if (exposure) {
      if (exposure.i === 0) { renderer.setRenderTarget(exposures); renderer.clear(); }
      const wasAuto = renderer.autoClear;
      renderer.autoClear = false;
      run(accumulate, exposed.texture, exposures, { amount: 1 / exposure.n });
      renderer.autoClear = wasAuto;
    }
  },
};
