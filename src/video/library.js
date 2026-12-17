// ─── Your library, in the studio ──────────────────────────────────────────────
// The songs and loops you've kept (the site's LIBRARY), to pick one from instead
// of pasting its link. Read-only: it signs in, reads what's kept and shows it,
// and nothing here writes to the database. Keeping, naming and removing are the
// site's.
//
// So it doesn't use the site's sync.js, which sends what this browser has kept as
// well as fetching: here that's whatever was kept while testing on localhost, and
// it would all go in the real library. For the same reason the sign-in is kept
// under a name of its own: under the site's, the local copy of the site (the same
// address, `npm run dev`) would find itself signed in, and sync. One already
// signed in there is used as it is, though, until you sign in here.
//
// The last list fetched is kept in this browser, so it's there at once, and
// offline; it's fetched again as the list is opened, and when the tab comes back.
// supabase-js is only loaded for someone signed in, or signing in.
import { CLOUD_URL, CLOUD_KEY } from '../cloud-config.js';
import { ROOT_BASE_MIDI } from '../state.js';

const OWN_SESSION  = 'orrery.video.session';
const SITE_SESSION = `sb-${new URL(CLOUD_URL).hostname.split('.')[0]}-auth-token`; // as sync.js has it
const CACHE = 'orrery.video.library';
const PAGE = 1000; // the most rows the database gives at once

// As the site's library words them (main.js), so a row reads the same in both.
const ROOT_NAMES   = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SCALE_LABELS = ['AEOLIAN', 'DORIAN', 'PHRYGIAN', 'PENT MINOR', 'PENT MAJOR', 'LYDIAN', 'MIXOLYDIAN', 'MAJOR'];
const isLoop   = e => e.kind === 'loop';
const keyLabel = e => `${ROOT_NAMES[e.root - ROOT_BASE_MIDI] ?? ''} ${SCALE_LABELS[e.scale] ?? ''}`.trim();
const genreText = e => (e.tone ? `${e.genre} · ${e.tone}` : e.genre);
const titleOf  = e => e.name || (e.variation ? `${genreText(e)} · VARIATION` : genreText(e)) || (isLoop(e) ? 'LOOP' : 'SONG');
const metaOf   = e => [e.name ? genreText(e) : null, keyLabel(e), e.tempo ? `${e.tempo} BPM` : null].filter(Boolean).join(' · ');
const lengthOf = e => (!e.seconds ? '' : isLoop(e) ? `${e.seconds}s` : `${Math.floor(e.seconds / 60)}:${String(Math.floor(e.seconds % 60)).padStart(2, '0')}`);
const wordsOf  = e => [titleOf(e), metaOf(e), e.tempo ? `${Math.round(e.tempo)}BPM` : ''].join(' ').toUpperCase();

function sayError(error) {
  const m = String(error?.message ?? error);
  if (/signups? not allowed|user not found/i.test(m)) return 'NOBODY HAS SIGNED IN TO ORRERY WITH THAT EMAIL. DO IT ON THE SITE FIRST';
  if (/rate limit|too many|security purposes/i.test(m)) return 'TOO MANY TRIES. WAIT A MINUTE';
  if (/expired|invalid|otp/i.test(m)) return 'THAT CODE DIDN\'T WORK. TRY AGAIN OR SEND A NEW ONE';
  if (/fetch|network|load failed/i.test(m)) return 'COULDN\'T REACH IT. ARE YOU ONLINE?';
  return m.toUpperCase();
}

// `onPick(entry)`: a row was pressed. `onNames()`: the list, and so perhaps a
// song's name, changed. `open`: whether it starts open; `onOpen(open)`: it was
// opened or closed.
export function songLibrary({ onPick, onNames, open = false, onOpen }) {
  const $ = id => document.getElementById(id);
  const box = $('lib'), rows = $('lib-rows'), list = $('lib-list'), search = $('lib-search');

  // ── What's kept ──
  const sessionKey = () => (!localStorage.getItem(OWN_SESSION) && localStorage.getItem(SITE_SESSION) ? SITE_SESSION : OWN_SESSION);
  const signedIn = () => !!localStorage.getItem(sessionKey());
  let clients = {};
  const connect = (key = sessionKey()) => clients[key] ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(CLOUD_URL, CLOUD_KEY, { auth: { storageKey: key, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }))
    .catch(err => { delete clients[key]; throw err; }); // offline: the next try loads it again

  let entries = [], fetched = 0;
  let status = signedIn() ? 'in' : 'out'; // 'out', 'code' (sent one), 'in', 'waiting' (not let in yet)
  let fetching = null, offline = false;
  if (status === 'in') {
    try { ({ entries, fetched } = { entries, fetched, ...JSON.parse(localStorage.getItem(CACHE)) }); } catch { /* fetched again below */ }
  }

  function hold(next, at) {
    entries = next; fetched = at;
    try {
      if (at) localStorage.setItem(CACHE, JSON.stringify({ entries, fetched }));
      else localStorage.removeItem(CACHE);
    } catch { /* full: fetched again next time */ }
    onNames();
  }

  // One at a time; asked during one, it's that one.
  function refresh() {
    if (!signedIn()) { if (status !== 'code') status = 'out'; draw(); return Promise.resolve(); }
    fetching ??= fetchKept().finally(() => { fetching = null; draw(); });
    draw();
    return fetching;
  }
  async function fetchKept() {
    try {
      const client = await connect();
      const { data: { session }, error: lost } = await client.auth.getSession();
      if (lost) throw lost;
      if (!session) { status = 'out'; hold([], 0); return; }
      const { data: me, error } = await client.from('members').select('status').eq('id', session.user.id).maybeSingle();
      if (error) throw error;
      if (me?.status !== 'approved') { status = 'waiting'; hold([], 0); return; }
      const got = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await client.from('kept').select('link, kind, name, info, kept_at')
          .eq('removed', false).order('link').range(from, from + PAGE - 1);
        if (error) throw error;
        got.push(...data);
        if (data.length < PAGE) break;
      }
      status = 'in';
      offline = false;
      hold(got.map(r => ({ ...r.info, link: r.link, kind: r.kind, name: r.name, at: Date.parse(r.kept_at) })).sort((a, b) => b.at - a.at), Date.now());
    } catch (err) {
      console.error('Orrery: could not read the library', err);
      offline = true;
    }
  }

  // ── Motion ── as the site's sheets: 0.3 s, eased; none with reduced motion.
  const moving = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = { duration: 300, easing: 'ease' };
  const fadeIn = el => { if (moving()) el.animate([{ opacity: 0 }, { opacity: 1 }], EASE); };
  // `change`, the panel growing or shrinking to its new height rather than jumping.
  let gliding = null;
  function glide(change) {
    const from = box.hidden ? 0 : box.getBoundingClientRect().height;
    gliding?.cancel(); gliding = null;
    change();
    const to = box.hidden ? 0 : box.getBoundingClientRect().height;
    if (!moving() || box.hidden || Math.abs(to - from) < 1) return;
    gliding = box.animate([{ height: `${from}px` }, { height: `${to}px` }], EASE);
  }

  function setOpen(on) {
    open = on;
    $('lib-open').classList.toggle('on', on);
    $('lib-open').setAttribute('aria-expanded', on);
    onOpen(on);
    if (on) {
      glide(() => { box.hidden = false; box.inert = false; });
      fadeIn(box);
      refresh();
    } else if (!moving()) box.hidden = true;
    else {
      const from = box.getBoundingClientRect().height;
      gliding?.cancel();
      box.inert = true;
      const a = gliding = box.animate([{ height: `${from}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { ...EASE, fill: 'forwards' });
      a.onfinish = () => { box.hidden = true; a.cancel(); };
    }
  }

  // ── The list ──
  let tab = 'song', current = null, locked = false;
  const inTab = () => entries.filter(e => (isLoop(e) ? 'loop' : 'song') === tab);

  function row(e) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lib-row';
    b.dataset.link = e.link;
    for (const [cls, text] of [['lib-name', titleOf(e)], ['lib-len', lengthOf(e)], ['lib-meta', metaOf(e)]]) {
      b.append(Object.assign(document.createElement('span'), { className: cls, textContent: text }));
    }
    b.title = titleOf(e);
    b.addEventListener('click', () => onPick(e));
    return b;
  }
  function markRows() {
    for (const b of rows.querySelectorAll('.lib-row')) {
      const on = b.dataset.link === current;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    }
    rows.disabled = locked;
  }
  function drawRows() {
    const words = search.value.toUpperCase().replace(/♯/g, '#').split(/\s+/).filter(Boolean);
    const all = inTab(), shown = all.filter(e => words.every(w => wordsOf(e).includes(w)));
    // Searching, the list stays as tall as it was, so what's under it doesn't jump about.
    list.style.minHeight = words.length && list.offsetHeight ? `${list.offsetHeight}px` : '';
    const top = list.scrollTop;
    rows.replaceChildren(...shown.map(row));
    list.scrollTop = top;
    const what = tab === 'loop' ? 'LOOPS' : 'SONGS';
    $('lib-none').hidden = shown.length > 0;
    $('lib-none').textContent = all.length ? 'NOTHING MATCHES' : fetched ? `NO ${what} KEPT YET` : fetching ? 'GETTING YOUR LIBRARY…' : '';
    markRows();
  }

  // ── The panel: signing in, waiting, or the list ──
  let drawn = '';
  function draw() {
    const screen = status;
    const change = () => {
      $('lib-email-form').hidden = screen !== 'out';
      $('lib-code-form').hidden = screen !== 'code';
      $('lib-waiting').hidden = screen !== 'waiting';
      $('lib-in').hidden = screen !== 'in';
      $('lib-foot').hidden = screen !== 'in' && screen !== 'waiting';
      for (const b of $('lib-tabs').children) {
        const n = entries.filter(e => (isLoop(e) ? 'loop' : 'song') === b.dataset.v).length;
        b.textContent = `${b.dataset.v === 'loop' ? 'LOOPS' : 'SONGS'}${n ? ` ${n}` : ''}`;
        b.classList.toggle('on', b.dataset.v === tab);
        b.setAttribute('aria-pressed', b.dataset.v === tab);
      }
      const at = fetched ? new Date(fetched).toLocaleString([], Date.now() - fetched < 432e5 ? { timeStyle: 'short' } : { dateStyle: 'medium' }) : '';
      $('lib-state').textContent = fetching ? 'CHECKING…' : offline ? `COULDN'T REACH IT${at ? ` · AS OF ${at}` : ''}` : at ? `UPDATED ${at}` : '';
      // The local site's sign-in is the local site's to end.
      $('lib-signout').hidden = sessionKey() === SITE_SESSION;
      drawRows();
    };
    if (open) glide(change); else change();
    if (drawn !== screen && open && drawn) fadeIn(box);
    drawn = screen;
  }

  let email = '', busy = false;
  // Runs `job` with the form held, and says what went wrong if it did.
  async function signing(form, job) {
    if (busy) return;
    busy = true;
    for (const b of form.querySelectorAll('button')) b.disabled = true;
    let said = '';
    try { await job(); } catch (err) { said = sayError(err); }
    for (const b of form.querySelectorAll('button')) b.disabled = false;
    busy = false;
    $('lib-error').textContent = said;
    $('lib-error').hidden = !said;
    draw();
  }
  async function sendCode() {
    // shouldCreateUser: an account is made on the site, not here.
    const { error } = await (await connect(OWN_SESSION)).auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (error) throw error;
    status = 'code';
  }
  $('lib-email-form').addEventListener('submit', async e => {
    e.preventDefault();
    email = $('lib-email').value.trim();
    await signing(e.target, sendCode);
    if (status === 'code') { $('lib-code-about').textContent = `A code is on its way to ${email}.`; $('lib-code').value = ''; $('lib-code').focus(); }
  });
  $('lib-code-form').addEventListener('submit', async e => {
    e.preventDefault();
    await signing(e.target, async () => {
      const { error } = await (await connect(OWN_SESSION)).auth.verifyOtp({ email, token: $('lib-code').value.replace(/\s/g, ''), type: 'email' });
      if (error) throw error;
      status = 'in';
      refresh();
    });
  });
  $('lib-again').addEventListener('click', () => signing($('lib-code-form'), sendCode));
  $('lib-other').addEventListener('click', () => { status = 'out'; $('lib-error').hidden = true; draw(); $('lib-email').focus(); });
  $('lib-signout').addEventListener('click', async () => {
    await fetching; // or it would put back what this clears
    await (await connect(OWN_SESSION)).auth.signOut({ scope: 'local' }).catch(() => {});
    localStorage.removeItem(OWN_SESSION);
    status = 'out'; offline = false;
    hold([], 0);
    refresh();
  });

  $('lib-open').addEventListener('click', () => setOpen(!open));
  $('lib-refresh').addEventListener('click', refresh);
  search.addEventListener('input', drawRows);
  $('lib-tabs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.dataset.v === tab) return;
    tab = b.dataset.v;
    list.scrollTop = 0;
    draw();
    fadeIn(rows);
  });
  // Something kept on the site a moment ago is here on coming back.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && signedIn()) refresh(); });

  box.hidden = !open;
  $('lib-open').classList.toggle('on', open);
  $('lib-open').setAttribute('aria-expanded', open);
  if (signedIn()) refresh(); else draw();

  return {
    // What it's called in the library, by a link's code; '' for nothing, or not there.
    nameOf: code => entries.find(e => e.link === code)?.name ?? '',
    // The song in the studio, marked in the list.
    show(code) { current = code; markRows(); },
    // While a song loads or a video is made, there's no picking another.
    lock(on) { locked = on; markRows(); },
  };
}
