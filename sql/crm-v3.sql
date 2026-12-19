-- Decorique CRM v3. Run once in Supabase > SQL Editor, AFTER sql/dashboard.sql. Safe to run again.
--
-- What it adds (all team-only through is_team(), like the rest of the CRM):
--   1. settings          one row: business details, UPI ID for pay links and QR codes, monthly goal,
--                        quote/invoice numbering, terms, default setup checklist.
--   2. quote_items       line items per order; the order total follows them. Quote and invoice numbers.
--   3. inventory         stock items and every stock movement (bought, used on an order, adjusted).
--   4. expenses          rent, fuel, ads, tools: anything not tied to one order. Feeds the monthly P&L.
--   5. checklist_items   per-setup checklist the crew ticks on the day ("My day").
--   6. interactions      calls, chats and meetings logged against a customer or an order.
--   7. customer_dates    birthdays and anniversaries of the people a customer celebrates.
--   8. inbox_messages    Instagram DMs arrive here from the webhook (supabase/functions/instagram-webhook)
--                        and become leads automatically.
--   9. ratings, reviews, photo links and a phone number from the public booking form.
--  10. automations       run_automations() creates follow-up tasks (reminders, quote chasers, review
--                        requests, balance due, rebooking) once a day with pg_cron, and on dashboard load.
--  11. setup-photos      a private storage bucket for before/after photos, team-only.
--  12. realtime          the dashboard updates live when a lead or DM arrives.

-- 0. guard: dashboard.sql must have run first ---------------------------------------------------
do $$ begin
  if to_regclass('public.customers') is null then
    raise exception 'Run sql/dashboard.sql first, then this file.';
  end if;
end $$;

-- who is doing this: the team member's username, 'instagram' for the webhook, 'autopilot' for the
-- daily automations and the SQL editor, or 'website' for the public form
create or replace function public.actor_name()
returns text language sql stable set search_path = public as $$
  select coalesce(nullif(split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), ''),
                  case coalesce(auth.role(), '') when 'service_role' then 'instagram'
                       when 'anon' then 'website' when 'authenticated' then 'website' else 'autopilot' end);
$$;

-- 1. settings ---------------------------------------------------------------------------------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  business_name text not null default 'Decorique' check (char_length(business_name) <= 80),
  phone text default '+91 86678 28159' check (char_length(phone) <= 20),
  email text check (char_length(email) <= 120),
  address text default 'Chennai, Tamil Nadu' check (char_length(address) <= 300),
  gstin text check (char_length(gstin) <= 20),
  upi_id text check (upi_id ~ '^[A-Za-z0-9._-]{2,99}@[A-Za-z0-9.-]{2,64}$'),
  upi_name text check (char_length(upi_name) <= 60),
  monthly_goal integer not null default 100000 check (monthly_goal between 0 and 10000000),
  quote_valid_days integer not null default 7 check (quote_valid_days between 1 and 90),
  advance_pct integer not null default 50 check (advance_pct between 0 and 100),
  quote_prefix text not null default 'DQ-Q' check (char_length(quote_prefix) <= 10),
  invoice_prefix text not null default 'DQ' check (char_length(invoice_prefix) <= 10),
  next_quote_no integer not null default 1,
  next_invoice_no integer not null default 1,
  terms text default 'An advance confirms your date. The balance is due on the day of the setup. Dates can be moved once with 48 hours notice; advances are not refundable.' check (char_length(terms) <= 2000),
  checklist text[] not null default array[
    'Confirm address and venue contact the day before',
    'Pack balloons, pump and tape',
    'Pack lights, extension cord and batteries',
    'Pack props, backdrop and stand',
    'Before photo on arrival',
    'Setup finished and checked',
    'After photos and a reel for Instagram',
    'Collect balance',
    'Venue cleaned, nothing left behind'
  ],
  updated_at timestamptz default now(),
  updated_by text
);
insert into public.settings (id) values (1) on conflict (id) do nothing;
alter table public.settings drop constraint if exists settings_upi_id_check;
alter table public.settings add constraint settings_upi_id_check
  check (upi_id ~ '^[A-Za-z0-9._-]{2,99}@[A-Za-z0-9.-]{2,64}$');
alter table public.settings enable row level security;
drop policy if exists "team reads settings" on public.settings;
create policy "team reads settings" on public.settings for select to authenticated using (public.is_team());
drop policy if exists "team edits settings" on public.settings;
create policy "team edits settings" on public.settings for update to authenticated using (public.is_team()) with check (public.is_team());
create or replace function public.settings_stamp()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now(); new.updated_by := public.actor_name();
  -- numbering only moves forward, through next_number()
  if tg_op = 'UPDATE' then
    new.next_quote_no := greatest(new.next_quote_no, old.next_quote_no);
    new.next_invoice_no := greatest(new.next_invoice_no, old.next_invoice_no);
  end if;
  return new;
end $$;
drop trigger if exists settings_stamp on public.settings;
create trigger settings_stamp before update on public.settings for each row execute function public.settings_stamp();

-- 2. order extras -------------------------------------------------------------------------------
alter table public.bookings add column if not exists discount integer not null default 0 check (discount between 0 and 100000);
alter table public.bookings add column if not exists quote_no text;
alter table public.bookings add column if not exists invoice_no text;
alter table public.bookings add column if not exists quoted_at timestamptz;
alter table public.bookings add column if not exists confirmed_at timestamptz;
alter table public.bookings add column if not exists done_at timestamptz;
alter table public.bookings add column if not exists rating smallint check (rating between 1 and 5);
alter table public.bookings add column if not exists review text check (char_length(review) <= 1000);
alter table public.bookings add column if not exists photos_url text check (char_length(photos_url) <= 300);
alter table public.bookings add column if not exists instagram text check (char_length(instagram) <= 60);
alter table public.bookings add column if not exists lost_reason text check (char_length(lost_reason) <= 200);
create unique index if not exists bookings_invoice_no_key on public.bookings (invoice_no) where invoice_no is not null;
create unique index if not exists bookings_quote_no_key on public.bookings (quote_no) where quote_no is not null;

-- the public form may now send a phone number, so website leads join their customer straight away;
-- every other team field stays blank for the public. Stage timestamps power the conversion stats.
create or replace function public.bookings_stamp()
returns trigger language plpgsql security definer set search_path = public as $$
declare k text; cid uuid;
  -- restricted: the public form (anon) and signed-in people who are not on the team.
  -- The team, the webhook (service_role) and the SQL editor / cron are trusted.
  restricted boolean := coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_team();
begin
  if restricted then
    if tg_op = 'UPDATE' then raise exception 'not allowed'; end if;
    new.address := null; new.crew := null; new.cost := null; new.team_notes := null;
    new.customer_id := null; new.source := coalesce(nullif(new.source, ''), 'Website');
    if new.source not in ('Website', 'Instagram') then new.source := 'Website'; end if;
    new.discount := 0; new.quote_no := null; new.invoice_no := null; new.rating := null; new.review := null;
    new.photos_url := null; new.lost_reason := null; new.quoted_at := null; new.confirmed_at := null; new.done_at := null;
    if new.phone is not null and public.phone_key(new.phone) is null then new.phone := null; end if;
  end if;
  if new.customer_id is null and new.phone is not null then
    -- link the order to the customer with this phone number, creating them if new
    k := public.phone_key(new.phone);
    if k is not null and length(k) = 10 then
      select id into cid from public.customers where phone_key = k;
      if cid is null then
        insert into public.customers (name, phone, source, instagram)
        values (new.customer_name, new.phone, new.source, new.instagram)
        on conflict (phone_key) do nothing returning id into cid;
        if cid is null then select id into cid from public.customers where phone_key = k; end if;
      end if;
      new.customer_id := cid;
    end if;
  end if;
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    if new.status = 'quoted' and new.quoted_at is null then new.quoted_at := now(); end if;
    if new.status = 'confirmed' and new.confirmed_at is null then new.confirmed_at := now(); end if;
    if new.status = 'done' and new.done_at is null then new.done_at := now(); end if;
  end if;
  new.updated_at := now();
  new.updated_by := public.actor_name();
  return new;
end $$;

-- quote and invoice numbers: DQ-Q0001, DQ-0001. Assigned once per order, never reused.
create or replace function public.assign_number(b uuid, kind text)
returns text language plpgsql security definer set search_path = public as $$
declare s public.settings; cur text; n int;
begin
  if not public.is_team() then raise exception 'not allowed'; end if;
  if kind not in ('quote', 'invoice') then raise exception 'kind must be quote or invoice'; end if;
  select case when kind = 'quote' then quote_no else invoice_no end into cur from public.bookings where id = b for update;
  if not found then raise exception 'order not found'; end if;
  if cur is not null then return cur; end if;
  select * into s from public.settings where id = 1 for update;
  if kind = 'quote' then
    n := s.next_quote_no; update public.settings set next_quote_no = n + 1 where id = 1;
    cur := s.quote_prefix || lpad(n::text, 4, '0');
    update public.bookings set quote_no = cur where id = b;
  else
    n := s.next_invoice_no; update public.settings set next_invoice_no = n + 1 where id = 1;
    cur := s.invoice_prefix || '-' || lpad(n::text, 4, '0');
    update public.bookings set invoice_no = cur where id = b;
  end if;
  return cur;
end $$;
revoke all on function public.assign_number(uuid, text) from public, anon;
grant execute on function public.assign_number(uuid, text) to authenticated;

create table if not exists public.quote_items (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  sort smallint not null default 0,
  item text not null check (char_length(item) between 1 and 120),
  qty numeric(8,2) not null default 1 check (qty > 0 and qty <= 10000),
  rate integer not null default 0 check (rate between 0 and 100000)
);
create index if not exists quote_items_booking_idx on public.quote_items (booking_id, sort);
alter table public.quote_items enable row level security;
drop policy if exists "team all quote_items" on public.quote_items;
create policy "team all quote_items" on public.quote_items for all to authenticated
  using (public.is_team()) with check (public.is_team());
-- the order's amount follows its line items minus the discount
create or replace function public.quote_total(b uuid)
returns void language plpgsql security definer set search_path = public as $$
declare sub numeric;
begin
  select sum(qty * rate) into sub from public.quote_items where booking_id = b;
  if sub is null then return; end if;
  update public.bookings set est_total = least(100000, greatest(0, round(sub)::int - discount)) where id = b;
end $$;
revoke all on function public.quote_total(uuid) from public, anon, authenticated;
create or replace function public.quote_items_sync()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.quote_total(coalesce(new.booking_id, old.booking_id));
  return null;
end $$;
drop trigger if exists quote_items_sync on public.quote_items;
create trigger quote_items_sync after insert or update or delete on public.quote_items
  for each row execute function public.quote_items_sync();
create or replace function public.bookings_discount_sync()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.discount is distinct from old.discount then perform public.quote_total(new.id); end if;
  return null;
end $$;
drop trigger if exists bookings_discount_sync on public.bookings;
create trigger bookings_discount_sync after update of discount on public.bookings
  for each row execute function public.bookings_discount_sync();

-- 3. inventory ---------------------------------------------------------------------------------
create table if not exists public.inventory_items (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null unique check (char_length(name) between 1 and 80),
  category text check (char_length(category) <= 40),
  unit text not null default 'pcs' check (char_length(unit) <= 12),
  stock numeric(10,2) not null default 0,
  min_stock numeric(10,2) not null default 0 check (min_stock >= 0),
  unit_cost integer not null default 0 check (unit_cost between 0 and 100000),
  supplier text check (char_length(supplier) <= 120),
  reusable boolean not null default false
);
alter table public.inventory_items enable row level security;
drop policy if exists "team all inventory" on public.inventory_items;
create policy "team all inventory" on public.inventory_items for all to authenticated
  using (public.is_team()) with check (public.is_team());

create table if not exists public.stock_moves (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  item_id bigint not null references public.inventory_items(id) on delete cascade,
  qty numeric(10,2) not null check (qty <> 0 and abs(qty) <= 100000),   -- + bought or returned, - used
  kind text not null default 'used' check (kind in ('bought','used','returned','adjusted','lost')),
  booking_id uuid references public.bookings(id) on delete set null,
  unit_cost integer check (unit_cost between 0 and 100000),
  note text check (char_length(note) <= 200),
  created_by text not null default public.actor_name()
);
create index if not exists stock_moves_item_idx on public.stock_moves (item_id, at desc);
create index if not exists stock_moves_booking_idx on public.stock_moves (booking_id);
alter table public.stock_moves enable row level security;
drop policy if exists "team all stock_moves" on public.stock_moves;
create policy "team all stock_moves" on public.stock_moves for all to authenticated
  using (public.is_team()) with check (public.is_team());
create or replace function public.stock_moves_apply()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op in ('UPDATE','DELETE') then
    update public.inventory_items set stock = stock - old.qty where id = old.item_id;
  end if;
  if tg_op in ('INSERT','UPDATE') then
    if new.unit_cost is null then select unit_cost into new.unit_cost from public.inventory_items where id = new.item_id; end if;
    update public.inventory_items set stock = stock + new.qty,
      unit_cost = case when new.kind = 'bought' and new.unit_cost > 0 then new.unit_cost else unit_cost end
      where id = new.item_id;
    return new;
  end if;
  return old;
end $$;
drop trigger if exists stock_moves_apply on public.stock_moves;
create trigger stock_moves_apply before insert or update or delete on public.stock_moves
  for each row execute function public.stock_moves_apply();

-- 4. expenses ----------------------------------------------------------------------------------
create table if not exists public.expenses (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  spent_on date not null default current_date,
  amount integer not null check (amount between 1 and 1000000),
  category text not null default 'Materials' check (category in ('Materials','Travel','Ads','Rent','Salaries','Tools','Food','Fees','Other')),
  note text check (char_length(note) <= 200),
  method text not null default 'UPI' check (method in ('UPI','Cash','Bank transfer','Card','Other')),
  booking_id uuid references public.bookings(id) on delete set null,
  paid_by text check (char_length(paid_by) <= 40),
  created_by text not null default public.actor_name()
);
create index if not exists expenses_spent_idx on public.expenses (spent_on desc);
alter table public.expenses enable row level security;
drop policy if exists "team all expenses" on public.expenses;
create policy "team all expenses" on public.expenses for all to authenticated
  using (public.is_team()) with check (public.is_team());

-- 5. setup checklists --------------------------------------------------------------------------
create table if not exists public.checklist_items (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  sort smallint not null default 0,
  label text not null check (char_length(label) between 1 and 120),
  done boolean not null default false,
  done_by text,
  done_at timestamptz
);
create index if not exists checklist_booking_idx on public.checklist_items (booking_id, sort);
alter table public.checklist_items enable row level security;
drop policy if exists "team all checklist" on public.checklist_items;
create policy "team all checklist" on public.checklist_items for all to authenticated
  using (public.is_team()) with check (public.is_team());
create or replace function public.checklist_stamp()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.done and (tg_op = 'INSERT' or not old.done) then new.done_by := public.actor_name(); new.done_at := now(); end if;
  if not new.done then new.done_by := null; new.done_at := null; end if;
  return new;
end $$;
drop trigger if exists checklist_stamp on public.checklist_items;
create trigger checklist_stamp before insert or update on public.checklist_items
  for each row execute function public.checklist_stamp();
-- copy the default checklist from settings onto an order (once)
create or replace function public.start_checklist(b uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_team() then raise exception 'not allowed'; end if;
  if exists (select 1 from public.checklist_items where booking_id = b) then return; end if;
  insert into public.checklist_items (booking_id, sort, label)
  select b, ord::smallint, lbl from public.settings s, unnest(s.checklist) with ordinality as t(lbl, ord) where s.id = 1;
end $$;
revoke all on function public.start_checklist(uuid) from public, anon;
grant execute on function public.start_checklist(uuid) to authenticated;

-- 6. interactions ------------------------------------------------------------------------------
create table if not exists public.interactions (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  customer_id uuid references public.customers(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete cascade,
  kind text not null default 'Note' check (kind in ('Call','WhatsApp','Instagram','Meeting','Site visit','Note')),
  note text not null check (char_length(note) between 1 and 1000),
  created_by text not null default public.actor_name(),
  check (customer_id is not null or booking_id is not null)
);
create index if not exists interactions_customer_idx on public.interactions (customer_id, at desc);
create index if not exists interactions_booking_idx on public.interactions (booking_id, at desc);
alter table public.interactions enable row level security;
drop policy if exists "team all interactions" on public.interactions;
create policy "team all interactions" on public.interactions for all to authenticated
  using (public.is_team()) with check (public.is_team());

-- 7. important dates ---------------------------------------------------------------------------
create table if not exists public.customer_dates (
  id bigint generated always as identity primary key,
  customer_id uuid not null references public.customers(id) on delete cascade,
  person text not null check (char_length(person) between 1 and 80),
  occasion text not null default 'Birthday' check (occasion in ('Birthday','Anniversary','Other')),
  month smallint not null check (month between 1 and 12),
  day smallint not null check (day between 1 and 31),
  note text check (char_length(note) <= 200)
);
create index if not exists customer_dates_md_idx on public.customer_dates (month, day);
alter table public.customer_dates enable row level security;
drop policy if exists "team all customer_dates" on public.customer_dates;
create policy "team all customer_dates" on public.customer_dates for all to authenticated
  using (public.is_team()) with check (public.is_team());

-- 8. Instagram inbox ---------------------------------------------------------------------------
create table if not exists public.inbox_messages (
  id bigint generated always as identity primary key,
  received_at timestamptz not null default now(),
  channel text not null default 'instagram' check (channel in ('instagram','website','other')),
  external_id text unique,                 -- Instagram message id, so a retried webhook is stored once
  sender_id text not null check (char_length(sender_id) <= 64),
  sender_name text check (char_length(sender_name) <= 80),
  sender_handle text check (char_length(sender_handle) <= 60),
  direction text not null default 'in' check (direction in ('in','out')),
  body text check (char_length(body) <= 4000),
  attachment_url text check (char_length(attachment_url) <= 1000),
  booking_id uuid references public.bookings(id) on delete set null,
  handled boolean not null default false,
  handled_by text,
  handled_at timestamptz
);
create index if not exists inbox_sender_idx on public.inbox_messages (sender_id, received_at desc);
create index if not exists inbox_open_idx on public.inbox_messages (handled, received_at desc);
alter table public.inbox_messages enable row level security;
drop policy if exists "team reads inbox" on public.inbox_messages;
create policy "team reads inbox" on public.inbox_messages for select to authenticated using (public.is_team());
drop policy if exists "team updates inbox" on public.inbox_messages;
create policy "team updates inbox" on public.inbox_messages for update to authenticated using (public.is_team()) with check (public.is_team());
drop policy if exists "team deletes inbox" on public.inbox_messages;
create policy "team deletes inbox" on public.inbox_messages for delete to authenticated using (public.is_team());
-- no insert policy: only ingest_instagram() below (called by the webhook with the service key) writes

-- Called by the webhook for every DM. Stores it, and turns the first message from a person with no
-- open order into a new Lead (source Instagram) so it shows up in the pipeline straight away.
create or replace function public.ingest_instagram(
  p_external_id text, p_sender_id text, p_sender_name text, p_sender_handle text,
  p_body text, p_attachment text, p_direction text default 'in', p_at timestamptz default now())
returns bigint language plpgsql security definer set search_path = public as $$
declare mid bigint; bid uuid; cid uuid; nm text;
begin
  if p_external_id is not null and exists (select 1 from public.inbox_messages where external_id = p_external_id) then
    return null;
  end if;
  nm := coalesce(nullif(p_sender_name, ''), nullif(p_sender_handle, ''), 'Instagram ' || right(p_sender_id, 4));
  -- an open order that came from this sender before?
  select booking_id into bid from public.inbox_messages m
    join public.bookings b on b.id = m.booking_id
    where m.sender_id = p_sender_id and b.status in ('new','quoted','confirmed')
    order by m.received_at desc limit 1;
  if bid is null and p_direction = 'in' then
    select id into cid from public.customers where instagram is not null
      and lower(ltrim(instagram, '@')) = lower(ltrim(coalesce(p_sender_handle, '#'), '@')) limit 1;
    insert into public.bookings (customer_name, status, source, is_decor, notes, instagram, customer_id)
    values (left(nm, 80), 'new', 'Instagram', true, left(coalesce(p_body, '(sent an attachment)'), 1000),
            case when p_sender_handle is not null then '@' || ltrim(p_sender_handle, '@') end, cid)
    returning id into bid;
  end if;
  insert into public.inbox_messages (external_id, sender_id, sender_name, sender_handle, direction, body, attachment_url, booking_id, received_at)
  values (p_external_id, p_sender_id, left(p_sender_name, 80), left(ltrim(p_sender_handle, '@'), 60), p_direction,
          left(p_body, 4000), left(p_attachment, 1000), bid, coalesce(p_at, now()))
  returning id into mid;
  return mid;
end $$;
revoke all on function public.ingest_instagram(text, text, text, text, text, text, text, timestamptz) from public, anon, authenticated;
-- service_role (used only by the Edge Function) bypasses this and may call it

-- the activity log knows a few more actions now
alter table public.booking_events drop constraint if exists booking_events_action_check;
alter table public.booking_events add constraint booking_events_action_check
  check (action in ('created','status','edited','deleted','payment','payment removed','expense','stock','checklist','note','automation'));

-- 9. automations -------------------------------------------------------------------------------
alter table public.tasks add column if not exists auto_key text;
create unique index if not exists tasks_auto_key on public.tasks (auto_key) where auto_key is not null;
alter table public.tasks add column if not exists kind text check (kind in ('reminder','followup','review','payment','rebook','stock','birthday','other'));

-- Creates follow-up tasks once per order and reason. Safe to call often: auto_key stops duplicates.
create or replace function public.run_automations()
returns integer language plpgsql security definer set search_path = public as $$
declare n int := 0; c int; d date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_team() then raise exception 'not allowed'; end if;
  -- day-before reminder for confirmed setups
  insert into public.tasks (title, due, assignee, booking_id, customer_id, auto_key, kind, created_by)
  select 'Send the day-before reminder to ' || b.customer_name, b.event_date - 1,
         nullif(split_part(coalesce(b.crew, ''), ',', 1), ''), b.id, b.customer_id,
         'remind:' || b.id || ':' || b.event_date, 'reminder', 'autopilot'
  from public.bookings b
  where b.status = 'confirmed' and b.is_decor and b.event_date between d and d + 2
  on conflict (auto_key) where auto_key is not null do nothing;
  get diagnostics c = row_count; n := n + c;
  -- quotes with no answer after 3 days
  insert into public.tasks (title, due, booking_id, customer_id, auto_key, kind, created_by)
  select 'Follow up on the quote for ' || b.customer_name, d, b.id, b.customer_id,
         'quote:' || b.id || ':' || coalesce(b.quote_no, ''), 'followup', 'autopilot'
  from public.bookings b
  where b.status = 'quoted' and coalesce(b.quoted_at, b.updated_at) < now() - interval '3 days'
    and (b.event_date is null or b.event_date >= d)
  on conflict (auto_key) where auto_key is not null do nothing;
  get diagnostics c = row_count; n := n + c;
  -- leads nobody answered in a day
  insert into public.tasks (title, due, booking_id, customer_id, auto_key, kind, created_by)
  select 'Reply to the new lead from ' || b.customer_name || ' (' || coalesce(b.source, 'Website') || ')', d, b.id, b.customer_id,
         'lead:' || b.id, 'followup', 'autopilot'
  from public.bookings b
  where b.status = 'new' and b.created_at < now() - interval '1 day' and (b.event_date is null or b.event_date >= d)
  on conflict (auto_key) where auto_key is not null do nothing;
  get diagnostics c = row_count; n := n + c;
  -- review request the day after a finished setup
  insert into public.tasks (title, due, booking_id, customer_id, auto_key, kind, created_by)
  select 'Ask ' || b.customer_name || ' for a review and photos to post', coalesce(b.event_date, d) + 1, b.id, b.customer_id,
         'review:' || b.id, 'review', 'autopilot'
  from public.bookings b
  where b.status = 'done' and b.rating is null and coalesce(b.event_date, d) >= d - 14
  on conflict (auto_key) where auto_key is not null do nothing;
  get diagnostics c = row_count; n := n + c;
  -- balance still due once the date has come
  insert into public.tasks (title, due, booking_id, customer_id, auto_key, kind, created_by)
  select 'Collect the balance from ' || b.customer_name, greatest(b.event_date, d), b.id, b.customer_id,
         'balance:' || b.id, 'payment', 'autopilot'
  from public.bookings b
  where b.status in ('confirmed','done') and b.est_total > 0 and b.event_date <= d
    and b.est_total > coalesce((select sum(amount) from public.payments p where p.booking_id = b.id), 0)
  on conflict (auto_key) where auto_key is not null do nothing;
  get diagnostics c = row_count; n := n + c;
  -- rebooking: last year's celebration is 30 days away
  insert into public.tasks (title, due, booking_id, customer_id, auto_key, kind, created_by)
  select 'Offer ' || b.customer_name || ' a setup for ' || coalesce(b.birthday_person, 'their celebration') || ' again (' || to_char(b.event_date, 'DD Mon') || ')',
         d, b.id, b.customer_id, 'rebook:' || b.id || ':' || extract(year from d), 'rebook', 'autopilot'
  from public.bookings b
  where b.status = 'done' and b.event_date < d - 300
    and make_date(extract(year from d)::int, extract(month from b.event_date)::int, least(extract(day from b.event_date)::int, 28)) between d + 25 and d + 35
  on conflict (auto_key) where auto_key is not null do nothing;
  get diagnostics c = row_count; n := n + c;
  -- important dates of people customers celebrate, 21 days ahead
  insert into public.tasks (title, due, customer_id, auto_key, kind, created_by)
  select 'Message ' || cu.name || ': ' || cd.person || '''s ' || lower(cd.occasion) || ' is on ' || cd.day || ' ' || to_char(make_date(2000, cd.month, 1), 'Mon'),
         d, cu.id, 'date:' || cd.id || ':' || extract(year from d), 'birthday', 'autopilot'
  from public.customer_dates cd join public.customers cu on cu.id = cd.customer_id
  where make_date(extract(year from d)::int, cd.month, least(cd.day, 28)) between d + 18 and d + 24
  on conflict (auto_key) where auto_key is not null do nothing;
  get diagnostics c = row_count; n := n + c;
  -- stock running low
  insert into public.tasks (title, due, auto_key, kind, created_by)
  select 'Restock ' || i.name || ' (' || trim(to_char(i.stock, 'FM999990.##')) || ' ' || i.unit || ' left)', d,
         'stock:' || i.id || ':' || to_char(d, 'IYYY-IW'), 'stock', 'autopilot'
  from public.inventory_items i where i.min_stock > 0 and i.stock <= i.min_stock
  on conflict (auto_key) where auto_key is not null do nothing;
  get diagnostics c = row_count; n := n + c;
  return n;
end $$;
revoke all on function public.run_automations() from public, anon;
grant execute on function public.run_automations() to authenticated;

-- run it every morning at 7:00 IST (01:30 UTC) when pg_cron is available
do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule(jobid) from cron.job where jobname = 'decorique-automations';
  perform cron.schedule('decorique-automations', '30 1 * * *', 'select public.run_automations()');
exception when others then
  raise notice 'pg_cron is not available (%). Enable it in Database > Extensions and run this file again, or rely on the dashboard running automations when it opens.', sqlerrm;
end $$;

-- 10. photos bucket ----------------------------------------------------------------------------
do $$ begin
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('setup-photos', 'setup-photos', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic'])
  on conflict (id) do nothing;
  execute 'drop policy if exists "team reads setup photos" on storage.objects';
  execute 'create policy "team reads setup photos" on storage.objects for select to authenticated using (bucket_id = ''setup-photos'' and public.is_team())';
  execute 'drop policy if exists "team uploads setup photos" on storage.objects';
  execute 'create policy "team uploads setup photos" on storage.objects for insert to authenticated with check (bucket_id = ''setup-photos'' and public.is_team())';
  execute 'drop policy if exists "team deletes setup photos" on storage.objects';
  execute 'create policy "team deletes setup photos" on storage.objects for delete to authenticated using (bucket_id = ''setup-photos'' and public.is_team())';
exception when others then
  raise notice 'Storage bucket not set up (%). Photos stay off until this part runs.', sqlerrm;
end $$;

-- 11. live updates -----------------------------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['bookings','inbox_messages','tasks','payments'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null; when others then raise notice 'realtime for %: %', t, sqlerrm;
    end;
  end loop;
end $$;

-- check
select (select count(*) from public.settings) as settings_rows, public.run_automations() as tasks_created_now;
