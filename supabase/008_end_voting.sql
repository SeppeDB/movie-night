-- Movie Night: ending the voting early.
-- Run this in the Supabase dashboard (SQL Editor -> New query -> paste -> Run), after 007_winner.sql.
-- Existing data stays as it is, and running it again is safe.

-- Ends the voting before everyone is done; only the votes given so far count. Only the owner, once per night
create or replace function public.end_voting(target_night uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  night public.movie_nights;
begin
  -- Locks the night, like cast_vote, so a vote at the same moment comes either before or after the end
  select * into night
  from public.movie_nights
  where id = target_night
  for update;

  if night.id is null then
    raise exception 'This movie night no longer exists.';
  end if;
  perform public.require_group_owner(night.group_id);
  if night.phase = 'SUGGESTING' then
    raise exception 'The voting hasn''t started yet.';
  end if;
  if night.phase <> 'VOTING' then
    raise exception 'The voting has already ended.';
  end if;

  perform public.finish_night(night.id);
end;
$$;

revoke execute on function public.end_voting(uuid) from public, anon;
grant execute on function public.end_voting(uuid) to authenticated;
