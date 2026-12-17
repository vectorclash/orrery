// ─── The show ─────────────────────────────────────────────────────────────────
// The scene alone, for a projector or a television: every control fades away, the
// pointer too, the screen stays awake, and it goes full screen where the browser lets a
// page (an iPhone's doesn't). F starts it, or holding the kaleidoscope's button down.
//
// A click, a tap, Esc or F brings the controls back, and that's all that press does: it
// lands on a sheet over everything, so nothing under it is pressed by accident. Moving
// the mouse isn't enough, or a knocked table would. Space and K work as ever.

const ui = document.getElementById('ui');
const cover = document.getElementById('show-cover');

export const show = { on: false, start, stop };

function start() {
  if (show.on) return;
  show.on = true;
  pressed = false;
  document.activeElement?.blur?.();
  document.body.classList.add('showing');
  ui.inert = true;
  cover.hidden = false;
  fill();
  stayAwake();
}

function stop() {
  if (!show.on) return;
  show.on = false;
  document.body.classList.remove('showing');
  ui.inert = false;
  cover.hidden = true;
  if (document.fullscreenElement && filled) document.exitFullscreen().catch(() => {});
  filled = false;
  lock?.release().catch(() => {});
  lock = null;
}

// The press that brings the controls back begins on the sheet: the one that held the
// button down ends there too, and doesn't count.
let pressed = false;
cover.addEventListener('pointerdown', () => { pressed = true; });
cover.addEventListener('click', e => { e.stopPropagation(); if (pressed) stop(); });
cover.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (!show.on || e.key !== 'Escape') return;
  e.stopImmediatePropagation(); // not the open sheet's too
  stop();
}, true);

// ── Full screen ──
// Esc in full screen is the browser's: it leaves full screen, and the page only hears that.
let filled = false; // full screen, and by us
function fill() {
  if (document.fullscreenElement || !document.documentElement.requestFullscreen) return;
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => {
    filled = true;
    if (!show.on) stopFilling();
  }).catch(() => {});
}
const stopFilling = () => { filled = false; document.exitFullscreen().catch(() => {}); };
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && filled) { filled = false; stop(); }
});

// ── Awake ──
// The lock goes whenever the page is hidden: taken again when it's back.
let lock = null;
async function stayAwake() {
  try {
    const got = await navigator.wakeLock?.request('screen');
    if (show.on && !lock) lock = got ?? null; else got?.release();
    lock?.addEventListener('release', () => { lock = null; }, { once: true });
  } catch { /* not allowed (a battery low): the screen's own timer stands */ }
}
document.addEventListener('visibilitychange', () => { if (show.on && !lock && document.visibilityState === 'visible') stayAwake(); });

// ─── Holding a button down ────────────────────────────────────────────────────
// `press` as any click, from a keyboard too; `hold` instead once it has been held HOLD
// milliseconds, at which the click that ends it does nothing.
const HOLD = 600; // as the button's fill takes (#kaleido-btn.holding)
export function onHold(btn, hold, press) {
  let timer = null, held = false;
  const end = () => { clearTimeout(timer); timer = null; btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', e => {
    if (e.button) return;
    held = false;
    btn.classList.add('holding');
    clearTimeout(timer);
    timer = setTimeout(() => {
      held = true;
      end();
      hold();
      // A finger's press only lets a page go full screen once it lifts.
      addEventListener('pointerup', () => { if (show.on) fill(); }, { once: true });
    }, HOLD);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(type, end);
  btn.addEventListener('contextmenu', e => { if (e.pointerType !== 'mouse') e.preventDefault(); });
  btn.addEventListener('click', e => { if (held && e.detail) { held = false; return; } held = false; press(); });
}
