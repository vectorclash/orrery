import * as THREE from 'three';
import { scene, camera, renderer } from '../visuals/scene.js';
import { music, pcHue } from '../visuals/music.js';
import { state } from '../state.js';
import { seeded } from '../random.js';
import { fx, chain } from './fx.js';

// ─── Warp ─────────────────────────────────────────────────────────────────────
// Travelling at warp speed: streaks of light flying at the camera out of the
// distance, real geometry in the scene (so the bloom takes them, and every
// look folds them). Not a fold of the frame, as the tunnel is: a flight, as
// Chromaforge's 3D mode is.
//
// Only while the camera flies in (the director sees to it: an arrival, a
// build's push, the WARP look's flight), so the streaks are its own speed.
// Tried on all the time, with the camera circling or still, they read as
// coming out of the planet; sent sideways past it instead, as specks of
// dust drifting by -- neither as warp.
//
// Down the tunnel (a fold of the finished frame, fx.js), the streaks aren't
// in the scene, or they'd be folded into its rings with everything else:
// they're drawn over the folded frame, flying out of the tunnel's middle.
//
// Each streak keeps a lane -- a direction round the line of sight and a
// distance out from it -- and comes on from FAR ahead to just behind the
// camera, and round again in another lane. Where every streak is follows
// from the distance travelled alone (worked out on the GPU), so nothing is
// stepped per streak.
//
// The music drives it (the director sets fx.warp, how much, and
// fx.warpSpeed, how fast, by the section: faster through a build, fastest
// in a drop): a kick surges it, and the streaks are the chord's colour,
// pale. Its clock is the scene's, so slow motion before a drop slows it
// almost to a stop, and the drop throws it forward again.

const COUNT = 1600;
const BACK = 3, FAR = 70;      // world units behind and ahead of the camera
const SPEED = 24;              // world units a second at warpSpeed 1
const STREAK = 0.07;           // a streak's length: how far it goes in this many seconds
const WIDTH = 0.011;           // world units

const corner = new Float32Array([0, -1, 0, 1, 1, -1, 1, 1]); // (0 head / 1 tail, side)
const geo = new THREE.InstancedBufferGeometry();
geo.setAttribute('corner', new THREE.BufferAttribute(corner, 2));
geo.setIndex([0, 1, 2, 2, 1, 3]);
const rnd = seeded(0x77a7);
const seeds = new Float32Array(COUNT * 4);
for (let i = 0; i < COUNT * 4; i++) seeds[i] = rnd();
geo.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));
geo.instanceCount = COUNT;

const uniforms = {
  uTravel: { value: 0 }, uLength: { value: 0.5 }, uAmount: { value: 0 },
  uColour: { value: new THREE.Color(1, 1, 1) }, uPx: { value: 1 },
};
const mat = new THREE.ShaderMaterial({
  uniforms,
  vertexShader: /* glsl */`
    attribute vec2 corner;
    attribute vec4 seed; // lane, turn, where on the way, brightness
    uniform float uTravel, uLength, uPx;
    varying float vFade, vTail, vBright;
    float h(float n) { return fract(sin(n) * 43758.5453); }
    void main() {
      // (In the camera's frame: -z ahead.)
      const float BACK = ${BACK.toFixed(3)}, FAR = ${FAR.toFixed(3)}, SPAN = FAR + BACK;
      float s = seed.z * SPAN + uTravel;
      float lap = floor(s / SPAN);
      float ahead = FAR - (s - lap * SPAN);               // FAR..-BACK, falling
      float turn = 6.28318531 * h(seed.y * 17.0 + lap * 3.17);
      float out_ = mix(0.45, 6.0, pow(h(seed.x * 91.7 + lap * 13.1), 0.8));
      vec3 head = vec3(cos(turn) * out_, sin(turn) * out_, -ahead);
      vec3 p = head - vec3(0.0, 0.0, corner.x * uLength * (0.6 + 0.8 * seed.w));
      // Across the streak, and square to the way to the camera, so it's a line on the screen.
      vec2 across = normalize(vec2(-head.y, head.x));
      float dist = length(head);
      // A pixel wide at the least, so a far streak isn't lost between pixels.
      float w = max(${WIDTH.toFixed(4)} * (0.5 + seed.w), dist * 0.0011 / uPx);
      p.xy += across * corner.y * w;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      // Faint far ahead and far behind, and close by (a streak brushing the lens is a blur, not a line).
      vFade = smoothstep(FAR, FAR * 0.55, ahead) * smoothstep(-BACK, -BACK * 0.5, ahead) * smoothstep(0.6, 2.5, dist);
      vTail = corner.x;
      vBright = 0.35 + 0.9 * seed.w * seed.w;
    }
  `,
  fragmentShader: /* glsl */`
    uniform vec3 uColour;
    uniform float uAmount;
    varying float vFade, vTail, vBright;
    void main() {
      gl_FragColor = vec4(uColour * vFade * vBright * uAmount * (1.0 - 0.92 * vTail), 1.0);
    }
  `,
  transparent: true, depthWrite: false, depthTest: false,
  blending: THREE.AdditiveBlending,
});
const streaks = new THREE.Mesh(geo, mat);
streaks.frustumCulled = false;
streaks.matrixAutoUpdate = false;
streaks.matrixWorldAutoUpdate = false; // set from the camera's (update)
streaks.visible = false;
scene.add(streaks);

// The streaks over the frame: a scene of their own, drawn after the fold.
const over = new THREE.Scene();
let isOver = false;
chain.overlay = target => {
  if (!isOver || !streaks.visible) return;
  const was = renderer.autoClear;
  renderer.autoClear = false;
  renderer.setRenderTarget(target);
  renderer.render(over, camera);
  renderer.autoClear = was;
};

let travel = 0;
const _c = new THREE.Color(), _white = new THREE.Color(1, 1, 1);

// One step of `dt` seconds of the scene's time, after the camera is placed.
export function updateWarp(dt) {
  const tunnel = fx.look.to === 'tunnel' || fx.look.from === 'tunnel';
  if (tunnel !== isOver) { isOver = tunnel; (tunnel ? over : scene).add(streaks); }
  const amount = Math.min(1.6, fx.warp);
  streaks.visible = amount > 0.01;
  if (!streaks.visible) return;
  const speed = SPEED * fx.warpSpeed * (1 + 0.7 * music.hits.kick);
  travel = (travel + dt * speed) % 1e5;
  camera.updateMatrixWorld();
  streaks.matrixWorld.copy(camera.matrixWorld);
  const palette = ((state.rootMidi % 12) * 15 + 180 + state.era * 40) % 360;
  _c.setHSL((music.chord.length ? pcHue(music.chord[0], palette) : palette) / 360, 0.75, 0.7);
  uniforms.uColour.value.copy(_white).lerp(_c, 0.55);
  uniforms.uTravel.value = travel;
  uniforms.uLength.value = Math.max(0.04, speed * STREAK);
  uniforms.uAmount.value = 0.55 * amount;
  uniforms.uPx.value = renderer.domElement.height / 1080;
}
