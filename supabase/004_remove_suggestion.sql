-- Movie Night: removing a suggested film.
-- Run this in the Supabase dashboard (SQL Editor -> New query -> paste -> Run), after 003_movie_nights.sql.
-- Existing data stays as it is, and running it again is safe.

-- Members can remove their own films and the owner can remove any film, until the voting starts
create or replace function public.remove_suggestion(target_suggestion uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  night public.movie_nights;
  suggester uuid;
begin
  -- Locks the night, like suggest_film, so a film can't disappear while the voting is being started
  select n.* into night
  from public.movie_nights n
  where n.id = (select s.night_id from public.movie_suggestions s where s.id = target_suggestion)
  for update;

  if night.id is null then
    raise exception 'This film is no longer in the list.';
  end if;
  perform public.require_group_member(night.group_id);
  if night.phase <> 'SUGGESTING' then
    raise exception 'Films can''t be removed anymore.';
  end if;

  select s.suggested_by into suggester
  from public.movie_suggestions s
  where s.id = target_suggestion;

  -- Someone else removed it while this request waited for the lock
  if not found then
    raise exception 'This film is no longer in the list.';
  end if;
  -- suggester is null when that account was deleted: then only the owner can remove the film
  if suggester is distinct from auth.uid() and not exists (
    select 1 from public.groups g where g.id = night.group_id and g.owner_id = auth.uid()
  ) then
    raise exception 'You can only remove your own films.';
  end if;

  delete from public.movie_suggestions where id = target_suggestion;
end;
$$;

revoke execute on function public.remove_suggestion(uuid) from public, anon;
grant execute on function public.remove_suggestion(uuid) to authenticated;
