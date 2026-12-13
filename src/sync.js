// ─── The library, online ──────────────────────────────────────────────────────
// Signed in, what you keep is kept on every device you sign in on. Anyone can sign
// in, with a code sent to their email, but nothing of theirs is stored until the
// owner lets them in (see supabase/migrations): until then they're 'waiting', and
// their library stays in their browser as it always has.
//
// The library in this browser stays the one the page plays from; this only keeps it
// in step with the database: on signing in, whenever this tab comes back into view,
// and a moment after anything's kept, renamed or taken out. Each link goes whichever
// way it was changed last (see library.merge).
//
// supabase-js is only fetched for someone signed in, or once they press SIGN IN, so
// it costs nobody else anything.
import { library } from './library.js';
import { CLOUD_URL, CLOUD_KEY } from './cloud-config.js';

const enabled = Boolean(CLOUD_URL && CLOUD_KEY);
// Where supabase-js keeps the session, so a page can tell it's signed in without it.
const SESSION_KEY = enabled ? `sb-${new URL(CLOUD_URL).hostname.split('.')[0]}-auth-token` : '';
const PAGE = 1000; // the most rows the database gives at once

let client = null;
function sb() {
  return client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(CLOUD_URL, CLOUD_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }));
}

const listeners = new Set();

export const cloud = {
  enabled,
  // 'out': not signed in. 'checking': finding out. 'waiting': signed in, not let in
  // yet. 'denied': not let in. 'in': syncing.
  status: enabled && localStorage.getItem(SESSION_KEY) ? 'checking' : 'out',
  email: '',
  name: '',        // what they told the admin they're called
  admin: false,
  people: [],      // for the admin: everyone else who has signed in, the waiting first
  syncing: false,
  synced: 0,       // when it last finished, ms
  offline: false,  // the last try didn't reach it

  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  _show() { for (const fn of listeners) fn(); },

  // Step one: a code to their email. Resolves, or throws with what to say.
  async sendCode(email) {
    const { error } = await (await sb()).auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    if (error) throw new Error(sayError(error));
  },

  // Step two: the code they were sent.
  async signIn(email, code) {
    const { error } = await (await sb()).auth.verifyOtp({ email: email.trim(), token: code.replace(/\s/g, ''), type: 'email' });
    if (error) throw new Error(sayError(error));
    await this.refresh();
  },

  // Out on this device only; the library here stays.
  async signOut() {
    await (await sb()).auth.signOut({ scope: 'local' });
    Object.assign(this, { status: 'out', email: '', name: '', admin: false, people: [], synced: 0 });
    this._show();
  },

  async introduce(name) {
    const { error } = await (await sb()).rpc('introduce', { p_name: name });
    if (error) throw new Error(sayError(error));
    this.name = name.trim();
    this._show();
  },

  // The admin: let someone in ('approved') or not ('denied').
  async decide(id, status) {
    const { error } = await (await sb()).rpc('decide', { p_member: id, p_status: status });
    if (error) throw new Error(sayError(error));
    await this._people();
  },

  // Who's signed in and what they may do, then a sync if they're in.
  async refresh() {
    if (!enabled) return;
    try {
      const client = await sb();
      const { data: { session } } = await client.auth.getSession();
      if (!session) { this.status = 'out'; this._show(); return; }
      const { data: me, error } = await client.from('members').select('email, name, status, is_admin').eq('id', session.user.id).maybeSingle();
      if (error) throw error;
      this.email = session.user.email ?? me?.email ?? '';
      this.name = me?.name ?? '';
      this.admin = Boolean(me?.is_admin);
      this.status = me?.status === 'approved' ? 'in' : me?.status === 'denied' ? 'denied' : 'waiting';
      this.offline = false;
      this._show();
      if (this.admin) await this._people();
      if (this.status === 'in') await this.sync();
    } catch (err) {
      console.error('Orrery: could not reach the library online', err);
      if (this.status === 'checking') this.status = localStorage.getItem(SESSION_KEY) ? 'in' : 'out';
      this.offline = true;
      this._show();
    }
  },

  async _people() {
    const client = await sb();
    const { data: { session } } = await client.auth.getSession();
    const { data, error } = await client.from('members').select('id, email, name, status, asked_at').neq('id', session.user.id);
    if (error) throw error;
    const order = { pending: 0, approved: 1, denied: 2 };
    this.people = data.sort((a, b) => order[a.status] - order[b.status] || Date.parse(b.asked_at) - Date.parse(a.asked_at));
    this._show();
  },

  // Everything there, merged with everything here; then what it lacks, sent. One at a
  // time. Resolves once a sync that began after the call is done, so whatever was
  // changed before it is in: asked during one, it waits for that and then runs one
  // more (however many ask meanwhile, one more).
  sync() {
    if (this.status !== 'in') return Promise.resolve();
    if (!running) return running = this._sync().finally(() => { running = null; });
    return queued ??= running.then(() => { queued = null; return this.sync(); });
  },

  async _sync() {
    this.syncing = true;
    this._show();
    try {
      const client = await sb();
      const rows = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await client.from('kept').select('link, kind, name, info, kept_at, changed, removed')
          .order('link').range(from, from + PAGE - 1);
        if (error) throw error;
        rows.push(...data);
        if (data.length < PAGE) break;
      }
      const send = library.merge(rows);
      for (let i = 0; i < send.length; i += PAGE) {
        const { error } = await client.from('kept').upsert(send.slice(i, i + PAGE), { onConflict: 'user_id,link' });
        if (error) throw error;
      }
      this.synced = Date.now();
      this.offline = false;
    } catch (err) {
      console.error('Orrery: the library could not sync', err);
      this.offline = true;
    } finally {
      this.syncing = false;
      this._show();
    }
  },
};

let running = null, queued = null; // the sync under way, and the one to run after it
let timer = 0;
function soon(ms = 1200) {
  clearTimeout(timer);
  timer = setTimeout(() => cloud.sync(), ms);
}

// What the auth server says, in the page's words.
function sayError(error) {
  const m = String(error?.message ?? error);
  if (/rate limit|too many|security purposes/i.test(m)) return 'TOO MANY TRIES. WAIT A MINUTE';
  if (/expired|invalid|otp/i.test(m)) return 'THAT CODE DIDN\'T WORK. TRY AGAIN OR SEND A NEW ONE';
  if (/email/i.test(m) && /valid|format/i.test(m)) return 'THAT EMAIL DOESN\'T LOOK RIGHT';
  if (/fetch|network|load failed/i.test(m)) return 'COULDN\'T REACH IT. ARE YOU ONLINE?';
  return m.toUpperCase();
}

if (enabled) {
  library.onChange(fromHere => { if (fromHere) soon(); });
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && cloud.status !== 'out') cloud.refresh(); });
  addEventListener('online', () => { if (cloud.status !== 'out') cloud.refresh(); });
  // Signed in before: find out where things stand, once the page has started.
  if (cloud.status === 'checking') setTimeout(() => cloud.refresh(), 0);
}
