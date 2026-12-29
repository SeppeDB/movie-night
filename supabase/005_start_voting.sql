-- Movie Night: starting the voting.
-- Run this in the Supabase dashboard (SQL Editor -> New query -> paste -> Run), after 004_remove_suggestion.sql.
-- Existing data stays as it is. After running this again, also run 010_notifications.sql again: without
-- it, nobody gets a notification when the voting starts.

alter table public.movie_nights add column if not exists voting_started_at timestamptz;

-- Closes the list of films, so the group can vote. Only the owner, and only once per night
create or replace function public.start_voting(target_night uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  min_films constant integer := 2;
  night public.movie_nights;
begin
  -- Locks the night, like suggest_film and remove_suggestion, so the films can't change while they are counted
  select * into night
  from public.movie_nights
  where id = target_night
  for update;

  if night.id is null then
    raise exception 'This movie night no longer exists.';
  end if;
  perform public.require_group_owner(night.group_id);
  if night.phase <> 'SUGGESTING' then
    raise exception 'The voting has already started.';
  end if;
  if (select count(*) from public.movie_suggestions where night_id = night.id) < min_films then
    raise exception 'You need at least % films to start voting.', min_films;
  end if;

  update public.movie_nights
  set phase = 'VOTING', voting_started_at = now()
  where id = night.id;
end;
$$;

revoke execute on function public.start_voting(uuid) from public, anon;
grant execute on function public.start_voting(uuid) to authenticated;
