// ─── The library ──────────────────────────────────────────────────────────────
// What LOOPS and SONGS have played, and what you've kept. A song or loop is a share
// link (see share.js), which plays it note for note whatever gets written later, so
// these lists keep working as the composer changes. An entry is a link and what to
// call it: { link, kind, name, genre, root, scale, tempo, seconds, at, changed }.
// `kind` is 'song' or 'loop' (an entry from before loops could be kept has none: a
// song); `name` is what you called it, '' for nothing yet; `at` is when it was kept or
// played; `changed`, on a kept one, when it was last kept or renamed here or wherever
// it was synced from (see sync.js).
//
// Kept in this browser's storage, so they outlast a reload; where there is no storage
// (a private window, or it's full) they last as long as the page does. A kept one
// taken out is remembered as taken out, and when, so a sync can tell another device
// it went rather than having that device put it back.
// After move.js, which may first merge in a library a link brought (it waits
// to decompress it, and a module that didn't import it wouldn't wait).
import './move.js';

const KEPT_KEY    = 'orrery.kept';
const REMOVED_KEY = 'orrery.removed';
const RECENT_KEY  = 'orrery.recent';       // SONGS' history
const RECENT_LOOPS_KEY = 'orrery.recentLoops'; // LOOPS'
const MADE_KEY    = 'orrery.made';         // what you played of your own in EDIT
const RECENT_MOST = 60;
export const NAME_MOST = 120;

function load(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key));
    return Array.isArray(list) ? list.filter(e => typeof e?.link === 'string') : [];
  } catch { return []; }
}

function save(key, list) {
  try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* see above */ }
}

const kindOf  = e => e.kind === 'loop' ? 'loop' : 'song';
const changed = e => e.changed ?? e.at ?? 0;
const byNewest = (a, b) => (b.at ?? 0) - (a.at ?? 0);

// What a kept entry is besides its link, name and times: as the database holds it.
const INFO = ['genre', 'root', 'scale', 'tempo', 'seconds', 'variation', 'tone'];
const infoOf = e => Object.fromEntries(INFO.filter(k => e[k] !== undefined).map(k => [k, e[k]]));

const listeners = new Set();

export const library = {
  kept:    load(KEPT_KEY),    // newest first
  removed: load(REMOVED_KEY), // { link, changed }: kept ones taken out
  recent:  load(RECENT_KEY),  // SONGS' history, in the order PREV and NEXT walk it
  recentLoops: load(RECENT_LOOPS_KEY), // and LOOPS'
  made:    load(MADE_KEY),    // your own from EDIT, newest first: in HEARD, not in PREV and NEXT

  // The history a kind ('song' or 'loop') of entry goes in.
  history(kind) { return kind === 'loop' ? this.recentLoops : this.recent; },

  // `fn(fromHere)` after any change to what's kept: true when it was made on this
  // device (sync.js sends it on), false when it came from elsewhere (the UI redraws).
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  _changed(fromHere) {
    save(KEPT_KEY, this.kept);
    save(REMOVED_KEY, this.removed);
    for (const fn of listeners) fn(fromHere);
  },

  // A song or loop starts that isn't from its history: it goes in at `place`. Returns
  // where it ended up, once the oldest has gone if the list was full.
  played(entry, place) {
    const list = this.history(kindOf(entry));
    list.splice(place, 0, entry);
    if (list.length > RECENT_MOST) { list.shift(); place--; }
    save(list === this.recent ? RECENT_KEY : RECENT_LOOPS_KEY, list);
    return place;
  },

  // One of your own was played in EDIT, or left behind for another: newest first, once.
  madeOne(entry) {
    this.made = [{ ...entry, own: true, at: Date.now() }, ...this.made.filter(e => e.link !== entry.link)].slice(0, RECENT_MOST);
    save(MADE_KEY, this.made);
  },

  find(link) { return this.kept.find(e => e.link === link) ?? null; },
  isKept(link) { return this.kept.some(e => e.link === link); },

  keep(entry) {
    if (this.isKept(entry.link)) return;
    const now = Date.now();
    this.removed = this.removed.filter(e => e.link !== entry.link);
    this.kept.unshift({ ...entry, kind: kindOf(entry), name: entry.name ?? '', at: now, changed: now });
    this._changed(true);
  },

  unkeep(link) {
    if (!this.isKept(link)) return;
    this.kept = this.kept.filter(e => e.link !== link);
    this.removed = [...this.removed.filter(e => e.link !== link), { link, changed: Date.now() }];
    this._changed(true);
  },

  rename(link, name) {
    const entry = this.find(link);
    name = String(name ?? '').trim().slice(0, NAME_MOST);
    if (!entry || (entry.name ?? '') === name) return;
    entry.name = name;
    entry.changed = Date.now();
    this._changed(true);
  },

  // ── Sync (see sync.js) ──
  // Everything kept or taken out here, as rows for the database.
  rows() {
    return [
      ...this.kept.map(e => ({
        link: e.link, kind: kindOf(e), name: e.name ?? '', info: infoOf(e),
        kept_at: new Date(e.at ?? changed(e)).toISOString(), changed: new Date(changed(e)).toISOString(), removed: false,
      })),
      ...this.removed.map(e => ({
        link: e.link, kind: 'song', name: '', info: {},
        kept_at: new Date(e.changed).toISOString(), changed: new Date(e.changed).toISOString(), removed: true,
      })),
    ];
  },

  // The database's rows into what's here, each link going whichever way changed it
  // last. Returns the rows the database should have from here: the ones it lacks, and
  // the ones changed here since. A row that says what's here already is the same
  // change, whatever its time says (the database brings a time from a fast clock back
  // to its own), so it's taken as the database has it rather than sent again.
  merge(remote) {
    const send = [];
    const here = new Map(this.rows().map(r => [r.link, r]));
    let moved = false;
    for (const r of remote) {
      const mine = here.get(r.link);
      here.delete(r.link);
      const theirs = Date.parse(r.changed);
      const same = mine && mine.removed === r.removed && (r.removed || (mine.name === r.name && mine.kind === r.kind));
      if (mine && !same && Date.parse(mine.changed) > theirs) { send.push(mine); continue; }
      // Theirs: newer, or the same change.
      this.kept = this.kept.filter(e => e.link !== r.link);
      this.removed = this.removed.filter(e => e.link !== r.link);
      if (r.removed) this.removed.push({ link: r.link, changed: theirs });
      else this.kept.push({ ...(r.info ?? {}), link: r.link, kind: r.kind, name: r.name, at: Date.parse(r.kept_at), changed: theirs });
      if (!same) moved = true;
    }
    send.push(...here.values()); // the ones it hasn't heard of
    this.kept.sort(byNewest);
    if (moved) this._changed(false);
    else { save(KEPT_KEY, this.kept); save(REMOVED_KEY, this.removed); }
    return send;
  },
};
