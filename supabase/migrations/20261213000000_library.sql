-- ─── Orrery's library, kept across devices ───────────────────────────────────
-- Anyone can sign in (an emailed code), but nothing of theirs is stored until the
-- owner lets them in. Signing in makes a `members` row that starts 'pending'; only an
-- admin can change it. The first person ever to sign in is the admin, let in from the
-- start, so the owner's email never has to be written down here (this repo is public).
--
-- The songs and loops kept are one row each in `kept`, keyed by their link (a link
-- plays the same thing note for note, see src/share.js). Taking one out marks the row
-- removed rather than deleting it, so another device that still has it learns it went
-- rather than putting it back. Each row carries `changed`, when the device that made
-- the change made it; an older change never overwrites a newer one.

create schema if not exists private;

-- ─── Members ──────────────────────────────────────────────────────────────────
create table public.members (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  name        text not null default '' check (char_length(name) <= 80),  -- who they say they are
  status      text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  is_admin    boolean not null default false,
  asked_at    timestamptz not null default now(),
  decided_at  timestamptz
);
alter table public.members enable row level security;

-- Security definer, so the policies below can ask without going through members' own
-- policies; in `private`, which the Data API doesn't serve.
create function private.is_approved() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where id = auth.uid() and status = 'approved');
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where id = auth.uid() and is_admin);
$$;

-- A new sign-in asks to join. The very first is the admin. The lock makes two at
-- once wait their turn, so there's never two firsts.
create function private.new_member() returns trigger
language plpgsql security definer set search_path = '' as $$
declare first boolean;
begin
  lock table public.members in share row exclusive mode;
  first := not exists (select 1 from public.members);
  insert into public.members (id, email, status, is_admin, decided_at)
  values (new.id, coalesce(new.email, ''),
          case when first then 'approved' else 'pending' end,
          first,
          case when first then now() end);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.new_member();

-- Your own row; an admin sees everyone's.
create policy "members: own row, or all for an admin" on public.members
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

-- Changes only through the two functions below.
grant select on public.members to authenticated;

-- While waiting: say who you are, so the admin knows who's asking.
create function public.introduce(p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.members
     set name = left(trim(coalesce(p_name, '')), 80)
   where id = auth.uid();
end $$;

-- The admin lets someone in, or doesn't (and can change their mind either way).
-- Never their own row, so the admin can't lock themselves out.
create function public.decide(p_member uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'only the admin can do that' using errcode = '42501';
  end if;
  if p_status not in ('approved', 'denied') then
    raise exception 'status must be approved or denied' using errcode = '22023';
  end if;
  if p_member = auth.uid() then
    raise exception 'not your own row' using errcode = '22023';
  end if;
  update public.members set status = p_status, decided_at = now() where id = p_member;
end $$;

-- Functions can be run by anyone unless told otherwise.
revoke execute on function public.introduce(text), public.decide(uuid, text) from public, anon;
grant execute on function public.introduce(text), public.decide(uuid, text) to authenticated;
grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public, anon;
grant execute on function private.is_approved(), private.is_admin() to authenticated;

-- ─── What's kept ──────────────────────────────────────────────────────────────
create table public.kept (
  user_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  link     text not null check (char_length(link) between 1 and 400),
  kind     text not null default 'song' check (kind in ('song', 'loop')),
  name     text not null default '' check (char_length(name) <= 120),  -- what they called it; '' for none
  info     jsonb not null default '{}'::jsonb check (pg_column_size(info) < 2048),  -- genre, key, tempo, length
  kept_at  timestamptz not null default now(),
  changed  timestamptz not null default now(),
  removed  boolean not null default false,
  primary key (user_id, link)
);
alter table public.kept enable row level security;

create policy "kept: your own, once let in (read)" on public.kept
  for select to authenticated
  using (user_id = (select auth.uid()) and (select private.is_approved()));
create policy "kept: your own, once let in (add)" on public.kept
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_approved()));
create policy "kept: your own, once let in (change)" on public.kept
  for update to authenticated
  using (user_id = (select auth.uid()) and (select private.is_approved()))
  with check (user_id = (select auth.uid()) and (select private.is_approved()));

-- No delete: taking a song out is an update (removed), see above.
grant select, insert, update on public.kept to authenticated;

-- A device's clock running fast can't put a change in the future, where nothing could
-- ever overwrite it; and a change older than the row's is no change at all.
create function private.keep_newest() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.changed := least(new.changed, now());
  if tg_op = 'UPDATE' and new.changed < old.changed then
    return old;
  end if;
  return new;
end $$;

create trigger keep_newest
  before insert or update on public.kept
  for each row execute function private.keep_newest();
