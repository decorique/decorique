-- Decorique CRM: setups catalogue (run once in Supabase, SQL Editor, after crm-v3.sql).
-- Stores the team's edits to the setups catalogue. Setups nobody has edited use the starting lists in js/crm/catalogue.js.
create table if not exists public.setup_catalogue (
  id text primary key check (char_length(id) between 1 and 60),
  data jsonb not null,
  updated_by text,
  updated_at timestamptz not null default now()
);
alter table public.setup_catalogue enable row level security;
drop policy if exists "team all catalogue" on public.setup_catalogue;
create policy "team all catalogue" on public.setup_catalogue for all to authenticated
  using (public.is_team()) with check (public.is_team());
create or replace function public.setup_catalogue_stamp()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  new.updated_by := public.actor_name();
  return new;
end $$;
drop trigger if exists setup_catalogue_stamp on public.setup_catalogue;
create trigger setup_catalogue_stamp before insert or update on public.setup_catalogue
  for each row execute function public.setup_catalogue_stamp();
