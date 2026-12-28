-- Movie Night: starting a new night after the result.
-- Run this in the Supabase dashboard (SQL Editor -> New query -> paste -> Run), after 008_end_voting.sql.
-- Existing data stays as it is, and running it again is safe.

-- Replaces a finished night by an empty one. Its films and votes are deleted with it: there is no
-- history. Only the owner, and only once per night
create or replace function public.start_new_night(target_night uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  night public.movie_nights;
begin
  -- Locks the group before the night, in the same order as deleting a group. The other way around,
  -- the two could wait for each other
  perform 1
  from public.groups
  where id = (select n.group_id from public.movie_nights n where n.id = target_night)
  for key share;

  -- Locks the night, like the other functions, so a second tap finds that it is already gone
  select * into night
  from public.movie_nights
  where id = target_night
  for update;

  if night.id is null then
    raise exception 'A new night has already started.';
  end if;
  perform public.require_group_owner(night.group_id);
  if night.phase <> 'FINISHED' then
    raise exception 'The voting hasn''t ended yet.';
  end if;

  delete from public.movie_nights where id = night.id;
  insert into public.movie_nights (group_id) values (night.group_id);
end;
$$;

revoke execute on function public.start_new_night(uuid) from public, anon;
grant execute on function public.start_new_night(uuid) to authenticated;
