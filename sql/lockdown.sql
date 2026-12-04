-- Decorique: lock down the Order Log and limit booking spam. Run once in Supabase > SQL Editor,
-- after setup.sql, team.sql and team-usernames.sql. Safe to run again.
--
-- ALSO DO THIS IN THE DASHBOARD (SQL cannot change it):
--   Authentication > Sign In / Providers > turn OFF "Allow new users to sign up".
--   Team logins are created by hand (Authentication > Users > Add user), so nobody needs to sign up.
--   With sign-up on, a stranger could register an address that is on the team list but has no login yet.

-- 1. Only username logins (<name>@decorique.team) stay on the team list. This removes the old
--    personal-email rows from before the switch to usernames. Check the list first:
--      select email from public.team_members;
--    and skip this line if anyone still signs in with a personal email.
delete from public.team_members where email not like '%@decorique.team';

-- 2. Booking spam limit: the public form may add at most 30 bookings in any 10 minutes, and the
--    same name cannot book the same date twice within 2 minutes. Team inserts from the Order Log are not limited.
create or replace function public.bookings_rate_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_team() then return new; end if;
  if (select count(*) from public.bookings where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Too many bookings right now. Please message us on WhatsApp.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.bookings
             where created_at > now() - interval '2 minutes'
               and lower(customer_name) = lower(new.customer_name)
               and event_date is not distinct from new.event_date) then
    raise exception 'Duplicate booking' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists bookings_rate_limit on public.bookings;
create trigger bookings_rate_limit before insert on public.bookings
  for each row execute function public.bookings_rate_limit();
