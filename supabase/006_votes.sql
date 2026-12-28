-- Movie Night: voting yes or no on the films.
-- Run this in the Supabase dashboard (SQL Editor -> New query -> paste -> Run), after 005_start_voting.sql.
-- Existing data stays as it is. After running this again, also run 007_winner.sql again: without it,
-- the voting doesn't end by itself and finished nights show no winner.

-- ─── Table ─────────────────────────────────────────────────────────────────
-- The primary key allows one vote per member per film
create table if not exists public.movie_votes (
  suggestion_id uuid not null references public.movie_suggestions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  wants_to_watch boolean not null,
  voted_at timestamptz not null default clock_timestamp(),
  primary key (suggestion_id, user_id)
);

create index if not exists movie_votes_user_id_idx on public.movie_votes (user_id);

-- No policies and no rights, so nobody can read the votes of others
alter table public.movie_votes enable row level security;
revoke all on public.movie_votes from public, anon, authenticated;

-- ─── Functions the app calls ───────────────────────────────────────────────
-- Now also returns the caller's own votes and how many members are done, never how others voted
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
              'myVote', mine.wants_to_watch
            )
            order by s.suggested_at, s.id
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

-- Saves yes (true) or no (false) of a member, once per film
create or replace function public.cast_vote(target_suggestion uuid, wants_to_watch boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  night public.movie_nights;
begin
  -- Locks the night, like the other functions, so a vote can't arrive while the night changes phase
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
end;
$$;

revoke execute on function public.cast_vote(uuid, boolean) from public, anon;
grant execute on function public.cast_vote(uuid, boolean) to authenticated;
