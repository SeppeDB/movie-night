-- Movie Night: ending the voting after the last vote, and the winner.
-- Run this in the Supabase dashboard (SQL Editor -> New query -> paste -> Run), after 006_votes.sql.
-- Existing data stays as it is, and running it again is safe. If you run an older script again,
-- run this one again after it, because it replaces two of its functions.

-- ─── Columns ───────────────────────────────────────────────────────────────
-- The result is stored, so it stays the same for everyone, also after a tie
alter table public.movie_nights
  add column if not exists finished_at timestamptz,
  add column if not exists winner_id uuid references public.movie_suggestions (id) on delete set null;
-- Empty until the voting has ended
alter table public.movie_suggestions add column if not exists yes_votes integer;

-- ─── Helpers ───────────────────────────────────────────────────────────────
-- Ends the voting: counts the yes votes of the current members and picks the winner. The function
-- that calls this has locked the night and checked that it may end
create or replace function public.finish_night(target_night uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.movie_suggestions s
  set yes_votes = (
    select count(*)
    from public.movie_votes v
    join public.movie_nights n on n.id = s.night_id
    join public.group_members m on m.group_id = n.group_id and m.user_id = v.user_id
    where v.suggestion_id = s.id and v.wants_to_watch
  )
  where s.night_id = target_night;

  update public.movie_nights
  set phase = 'FINISHED',
      finished_at = now(),
      -- Random between films with equally many; no winner when nobody said yes to anything
      winner_id = (
        select s.id
        from public.movie_suggestions s
        where s.night_id = target_night and s.yes_votes > 0
        order by s.yes_votes desc, random()
        limit 1
      )
  where id = target_night;
end;
$$;

-- Ends the voting when every current member has voted on every film
create or replace function public.finish_when_everyone_voted(target_night uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  night public.movie_nights;
begin
  select * into night
  from public.movie_nights
  where id = target_night
  for update;

  if night.phase = 'VOTING' and not exists (
    select 1
    from public.group_members m
    cross join public.movie_suggestions s
    where m.group_id = night.group_id
      and s.night_id = night.id
      and not exists (
        select 1 from public.movie_votes v where v.suggestion_id = s.id and v.user_id = m.user_id
      )
  ) then
    perform public.finish_night(night.id);
  end if;
end;
$$;

-- ─── Functions the app calls ───────────────────────────────────────────────
-- Now also returns the winner and the yes votes per film, both only after the voting. The films are
-- in the order they were suggested, and after the voting ranked by yes votes with the winner on top
create or replace function public.get_movie_night(target_group uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.require_group_member(target_group);

  return (
    select jsonb_build_object(
      'id', n.id,
      'phase', n.phase,
      'winnerId', n.winner_id,
      'memberCount', (select count(*) from public.group_members m where m.group_id = n.group_id),
      -- Done means: there is no film left without a vote. Before the voting nobody is done
      'membersDone', (
        select count(*)
        from public.group_members m
        where m.group_id = n.group_id
          and n.phase <> 'SUGGESTING'
          and not exists (
            select 1
            from public.movie_suggestions s
            where s.night_id = n.id
              and not exists (
                select 1 from public.movie_votes v where v.suggestion_id = s.id and v.user_id = m.user_id
              )
          )
      ),
      'films', coalesce(
        (
          select jsonb_agg(
            jsonb_build_object(
              'id', s.id,
              'tmdbId', s.tmdb_id,
              'title', s.title,
              'year', s.year,
              'posterPath', s.poster_path,
              'synopsis', s.synopsis,
              'suggestedBy', case when p.id is null then null else jsonb_build_object('id', p.id, 'name', p.name) end,
              'myVote', mine.wants_to_watch,
              'yesVotes', s.yes_votes
            )
            order by (s.id is not distinct from n.winner_id) desc, s.yes_votes desc nulls last, s.suggested_at, s.id
          )
          from public.movie_suggestions s
          left join public.profiles p on p.id = s.suggested_by
          left join public.movie_votes mine on mine.suggestion_id = s.id and mine.user_id = auth.uid()
          where s.night_id = n.id
        ),
        '[]'::jsonb
      )
    )
    from public.movie_nights n
    where n.group_id = target_group
  );
end;
$$;

-- Saves yes (true) or no (false) of a member, once per film. The last missing vote ends the voting
create or replace function public.cast_vote(target_suggestion uuid, wants_to_watch boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  night public.movie_nights;
begin
  -- Locks the night, like the other functions. Two last votes at the same moment are handled one
  -- after the other, so the voting ends exactly once
  select n.* into night
  from public.movie_nights n
  where n.id = (select s.night_id from public.movie_suggestions s where s.id = target_suggestion)
  for update;

  if night.id is null then
    raise exception 'This film is no longer in the list.';
  end if;
  perform public.require_group_member(night.group_id);
  if night.phase = 'SUGGESTING' then
    raise exception 'The voting hasn''t started yet.';
  end if;
  if night.phase <> 'VOTING' then
    raise exception 'The voting has ended.';
  end if;
  if cast_vote.wants_to_watch is null then
    raise exception 'Choose yes or no.';
  end if;
  if exists (
    select 1 from public.movie_votes v where v.suggestion_id = target_suggestion and v.user_id = auth.uid()
  ) then
    raise exception 'You already voted on this film.';
  end if;

  insert into public.movie_votes (suggestion_id, user_id, wants_to_watch)
  values (target_suggestion, auth.uid(), cast_vote.wants_to_watch);

  perform public.finish_when_everyone_voted(night.id);
end;
$$;

-- ─── Permissions ───────────────────────────────────────────────────────────
revoke execute on function public.finish_night(uuid) from public, anon, authenticated;
revoke execute on function public.finish_when_everyone_voted(uuid) from public, anon, authenticated;

-- ─── Votings that were already complete ────────────────────────────────────
select public.finish_when_everyone_voted(id) from public.movie_nights where phase = 'VOTING';
