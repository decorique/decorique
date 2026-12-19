-- Decorique admin dashboard. Run once in Supabase > SQL Editor, after setup.sql, team.sql,
-- team-usernames.sql and lockdown.sql. Safe to run again.
--
-- What it adds:
--   1. Team-only fields on each order: phone, address, crew, advance paid, team notes, last edited by.
--      The public booking form can never fill these in (the trigger below blanks them).
--   2. An activity log (booking_events): every new order, status change, edit and delete, with who did it.
--      Written by triggers only; nobody can edit or delete it from the dashboard.
--   3. A hard cap of 5 people on the team list. A sixth cannot be added, from the dashboard or the API.
--
-- Still true from lockdown.sql: keep "Allow new users to sign up" OFF in Authentication settings.

-- 1. Team-only order fields -------------------------------------------------------------------
alter table public.bookings add column if not exists phone text check (char_length(phone) <= 20);
alter table public.bookings add column if not exists address text check (char_length(address) <= 300);
alter table public.bookings add column if not exists crew text check (char_length(crew) <= 200);
alter table public.bookings add column if not exists advance_paid integer check (advance_paid between 0 and 100000);
alter table public.bookings add column if not exists team_notes text check (char_length(team_notes) <= 2000);
alter table public.bookings add column if not exists updated_at timestamptz;
alter table public.bookings add column if not exists updated_by text;

create index if not exists bookings_event_date_idx on public.bookings (event_date);
create index if not exists bookings_created_at_idx on public.bookings (created_at);

-- the signed-in person's username (the part before @decorique.team), or 'website' for the public form
create or replace function public.actor_name()
returns text language sql stable set search_path = public as $$
  select coalesce(nullif(split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), ''), 'website');
$$;

create or replace function public.bookings_stamp()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_team() then
    -- the public form may only send the booking itself, never the team's fields
    new.phone := null; new.address := null; new.crew := null;
    new.advance_paid := null; new.team_notes := null;
  end if;
  new.updated_at := now();
  new.updated_by := public.actor_name();
  return new;
end $$;
drop trigger if exists bookings_stamp on public.bookings;
create trigger bookings_stamp before insert or update on public.bookings
  for each row execute function public.bookings_stamp();

-- 2. Activity log ------------------------------------------------------------------------------
create table if not exists public.booking_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  booking_id uuid,            -- no foreign key, so the log keeps deleted orders
  customer_name text,
  actor text not null,
  action text not null check (action in ('created','status','edited','deleted')),
  detail jsonb
);
create index if not exists booking_events_at_idx on public.booking_events (at desc);
alter table public.booking_events enable row level security;
drop policy if exists "team reads events" on public.booking_events;
create policy "team reads events" on public.booking_events for select to authenticated using (public.is_team());
-- no insert/update/delete policies: only the trigger below (security definer) writes here

create or replace function public.bookings_log()
returns trigger language plpgsql security definer set search_path = public as $$
declare changed jsonb := '{}'::jsonb; k text;
begin
  if tg_op = 'INSERT' then
    insert into public.booking_events (booking_id, customer_name, actor, action, detail)
    values (new.id, new.customer_name, public.actor_name(), 'created',
            jsonb_build_object('status', new.status, 'package', new.package, 'event_date', new.event_date));
    return new;
  elsif tg_op = 'DELETE' then
    insert into public.booking_events (booking_id, customer_name, actor, action, detail)
    values (old.id, old.customer_name, public.actor_name(), 'deleted',
            jsonb_build_object('status', old.status, 'event_date', old.event_date));
    return old;
  end if;
  -- UPDATE: record which fields changed (old -> new), ignoring the stamp columns
  for k in select key from jsonb_each(to_jsonb(new)) loop
    if k not in ('updated_at','updated_by') and (to_jsonb(old) -> k) is distinct from (to_jsonb(new) -> k) then
      changed := changed || jsonb_build_object(k, jsonb_build_array(to_jsonb(old) -> k, to_jsonb(new) -> k));
    end if;
  end loop;
  if changed = '{}'::jsonb then return new; end if;
  insert into public.booking_events (booking_id, customer_name, actor, action, detail)
  values (new.id, new.customer_name, public.actor_name(),
          case when changed ? 'status' then 'status' else 'edited' end, changed);
  return new;
end $$;
drop trigger if exists bookings_log on public.bookings;
create trigger bookings_log after insert or update or delete on public.bookings
  for each row execute function public.bookings_log();

-- 3. At most 5 people on the team --------------------------------------------------------------
create or replace function public.team_cap()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtext('decorique_team_cap'));
  if (select count(*) from public.team_members) >= 5 then
    raise exception 'The team is full (5 people). Remove someone first.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists team_cap on public.team_members;
create trigger team_cap before insert on public.team_members
  for each row execute function public.team_cap();

-- check: should list at most 5 usernames
select email from public.team_members order by added_at;
