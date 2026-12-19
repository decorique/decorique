-- Decorique CRM dashboard. Run once in Supabase > SQL Editor, after setup.sql, team.sql,
-- team-usernames.sql and lockdown.sql. Safe to run again.
--
-- What it adds:
--   1. Team-only order fields: phone, address, crew, lead source, cost (materials, travel), team notes,
--      a link to the customer, and who changed it last. A "Quoted" stage between Lead and Confirmed.
--      The public booking form can never fill in the team fields (the trigger below blanks them).
--   2. customers: one row per person, found or created automatically from the phone number on an order.
--   3. payments: every advance and balance received, per order.
--   4. tasks: follow-ups with a due date and an owner, optionally tied to an order or a customer.
--   5. booking_events: an activity log of every new order, change, payment and delete, with who did it.
--      Written by triggers only; nobody can edit or delete it.
--   6. A hard cap of 5 people on the team list.
-- Everything is readable and writable only by people on the team list (is_team()).
--
-- Still true from lockdown.sql: keep "Allow new users to sign up" OFF in Authentication settings.

-- 0. who is doing this: the username before @decorique.team, or 'website' for the public form
create or replace function public.actor_name()
returns text language sql stable set search_path = public as $$
  select coalesce(nullif(split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), ''), 'website');
$$;

-- last 10 digits of a phone number, so +91 98765 43210 and 9876543210 match
create or replace function public.phone_key(p text)
returns text language sql immutable as $$
  select nullif(right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 10), '');
$$;

-- 1. customers -------------------------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 80),
  phone text check (char_length(phone) <= 20),
  phone_key text unique,
  instagram text check (char_length(instagram) <= 60),
  email text check (char_length(email) <= 120),
  source text check (char_length(source) <= 40),
  tags text check (char_length(tags) <= 200),
  notes text check (char_length(notes) <= 2000)
);
create or replace function public.customers_key()
returns trigger language plpgsql set search_path = public as $$
begin new.phone_key := public.phone_key(new.phone); return new; end $$;
drop trigger if exists customers_key on public.customers;
create trigger customers_key before insert or update on public.customers
  for each row execute function public.customers_key();
alter table public.customers enable row level security;
drop policy if exists "team all customers" on public.customers;
create policy "team all customers" on public.customers for all to authenticated
  using (public.is_team()) with check (public.is_team());

-- 2. order fields ----------------------------------------------------------------------------
alter table public.bookings add column if not exists customer_id uuid references public.customers(id) on delete set null;
alter table public.bookings add column if not exists phone text check (char_length(phone) <= 20);
alter table public.bookings add column if not exists address text check (char_length(address) <= 300);
alter table public.bookings add column if not exists crew text check (char_length(crew) <= 200);
alter table public.bookings add column if not exists source text check (char_length(source) <= 40);
alter table public.bookings add column if not exists cost integer check (cost between 0 and 100000);
alter table public.bookings add column if not exists team_notes text check (char_length(team_notes) <= 2000);
alter table public.bookings add column if not exists updated_at timestamptz;
alter table public.bookings add column if not exists updated_by text;
-- pipeline: Lead -> Quoted -> Confirmed -> Done (or Cancelled)
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('new','quoted','confirmed','done','cancelled'));
create index if not exists bookings_event_date_idx on public.bookings (event_date);
create index if not exists bookings_created_at_idx on public.bookings (created_at);
create index if not exists bookings_customer_idx on public.bookings (customer_id);

create or replace function public.bookings_stamp()
returns trigger language plpgsql security definer set search_path = public as $$
declare k text; cid uuid;
begin
  if not public.is_team() then
    -- the public form may only send the booking itself, never the team's fields
    new.phone := null; new.address := null; new.crew := null; new.cost := null;
    new.team_notes := null; new.customer_id := null; new.source := 'Website';
  elsif new.customer_id is null and new.phone is not null then
    -- link the order to the customer with this phone number, creating them if new
    k := public.phone_key(new.phone);
    if k is not null then
      select id into cid from public.customers where phone_key = k;
      if cid is null then
        insert into public.customers (name, phone, source) values (new.customer_name, new.phone, new.source)
        on conflict (phone_key) do nothing returning id into cid;
        if cid is null then select id into cid from public.customers where phone_key = k; end if;
      end if;
      new.customer_id := cid;
    end if;
  end if;
  new.updated_at := now();
  new.updated_by := public.actor_name();
  return new;
end $$;
drop trigger if exists bookings_stamp on public.bookings;
create trigger bookings_stamp before insert or update on public.bookings
  for each row execute function public.bookings_stamp();

-- 3. payments --------------------------------------------------------------------------------
create table if not exists public.payments (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  amount integer not null check (amount between 1 and 100000),
  method text not null default 'UPI' check (method in ('UPI','Cash','Bank transfer','Card','Other')),
  paid_on date not null default current_date,
  note text check (char_length(note) <= 200),
  created_by text not null default public.actor_name()
);
create index if not exists payments_booking_idx on public.payments (booking_id);
alter table public.payments enable row level security;
drop policy if exists "team all payments" on public.payments;
create policy "team all payments" on public.payments for all to authenticated
  using (public.is_team()) with check (public.is_team());

-- 4. tasks -----------------------------------------------------------------------------------
create table if not exists public.tasks (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  created_by text not null default public.actor_name(),
  title text not null check (char_length(title) between 1 and 200),
  due date,
  assignee text check (char_length(assignee) <= 40),
  booking_id uuid references public.bookings(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete cascade,
  done boolean not null default false,
  done_at timestamptz
);
create index if not exists tasks_open_idx on public.tasks (done, due);
alter table public.tasks enable row level security;
drop policy if exists "team all tasks" on public.tasks;
create policy "team all tasks" on public.tasks for all to authenticated
  using (public.is_team()) with check (public.is_team());

-- 5. activity log ----------------------------------------------------------------------------
create table if not exists public.booking_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  booking_id uuid,            -- no foreign key, so the log keeps deleted orders
  customer_name text,
  actor text not null,
  action text not null,
  detail jsonb
);
alter table public.booking_events drop constraint if exists booking_events_action_check;
alter table public.booking_events add constraint booking_events_action_check
  check (action in ('created','status','edited','deleted','payment','payment removed'));
create index if not exists booking_events_at_idx on public.booking_events (at desc);
alter table public.booking_events enable row level security;
drop policy if exists "team reads events" on public.booking_events;
create policy "team reads events" on public.booking_events for select to authenticated using (public.is_team());
-- no insert/update/delete policies: only the triggers below (security definer) write here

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

create or replace function public.payments_log()
returns trigger language plpgsql security definer set search_path = public as $$
declare r public.payments; n text;
begin
  r := case when tg_op = 'DELETE' then old else new end;
  select customer_name into n from public.bookings where id = r.booking_id;
  insert into public.booking_events (booking_id, customer_name, actor, action, detail)
  values (r.booking_id, n, public.actor_name(),
          case when tg_op = 'DELETE' then 'payment removed' else 'payment' end,
          jsonb_build_object('amount', r.amount, 'method', r.method, 'paid_on', r.paid_on));
  return r;
end $$;
drop trigger if exists payments_log on public.payments;
create trigger payments_log after insert or delete on public.payments
  for each row execute function public.payments_log();

-- 6. at most 5 people on the team --------------------------------------------------------------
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
