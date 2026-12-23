-- Movie Night: a movie night for every group, and suggesting films for it.
-- Run this once in the Supabase dashboard (SQL Editor -> New query -> paste -> Run), after 002_group_management.sql.
-- Existing groups and members stay as they are.

-- ─── Tables ────────────────────────────────────────────────────────────────
-- One current night per group: group_id is unique
create table public.movie_nights (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null unique references public.groups (id) on delete cascade,
  phase text not null default 'SUGGESTING' check (phase in ('SUGGESTING', 'VOTING', 'FINISHED')),
  created_at timestamptz not null default now()
);

create table public.movie_suggestions (
  id uuid primary key default gen_random_uuid(),
  night_id uuid not null references public.movie_nights (id) on delete cascade,
  tmdb_id integer not null,
  title text not null,
  year integer,
  poster_path text,
  synopsis text,
  -- The film stays in the list when the account of the suggester is deleted
  suggested_by uuid references public.profiles (id) on delete set null,
  suggested_at timestamptz not null default now(),
  unique (night_id, tmdb_id)
);

create index movie_suggestions_suggested_by_idx on public.movie_suggestions (suggested_by);

-- No policies and no rights: the app only reaches these tables through the functions below
alter table public.movie_nights enable row level security;
alter table public.movie_suggestions enable row level security;
revoke all on public.movie_nights, public.movie_suggestions from public, anon, authenticated;

-- ─── A night for every group ───────────────────────────────────────────────
create or replace function public.handle_new_group()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.movie_nights (group_id) values (new.id);
  return new;
end;
$$;

create trigger on_group_created
  after insert on public.groups
  for each row execute function public.handle_new_group();

-- Nights for groups that already exist
insert into public.movie_nights (group_id)
select id from public.groups
on conflict (group_id) do nothing;

-- ─── Helper ────────────────────────────────────────────────────────────────
create or replace function public.require_group_member(target_group uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'You need to be logged in.';
  end if;
  if not public.is_group_member(target_group) then
    raise exception 'You are not a member of this group.';
  end if;
end;
$$;

-- ─── Functions the app calls ───────────────────────────────────────────────
-- The whole night in one answer; the names match the app's MovieNight type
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
              'suggestedBy', case when p.id is null then null else jsonb_build_object('id', p.id, 'name', p.name) end
            )
            order by s.suggested_at, s.id
          )
          from public.movie_suggestions s
          left join public.profiles p on p.id = s.suggested_by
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

-- The film's details come from the app, so they are checked and shortened here
create or replace function public.suggest_film(
  target_group uuid,
  film_id integer,
  film_title text,
  film_year integer default null,
  film_poster_path text default null,
  film_synopsis text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_suggestions constant integer := 3;
  night public.movie_nights;
begin
  perform public.require_group_member(target_group);

  -- Locks the night, so two members (or two taps) at the same moment are handled one after the other
  select * into night
  from public.movie_nights
  where group_id = target_group
  for update;

  if night.phase is distinct from 'SUGGESTING' then
    raise exception 'This night is no longer open for new films.';
  end if;
  if film_id is null or coalesce(trim(film_title), '') = '' then
    raise exception 'This film can''t be added.';
  end if;
  if exists (select 1 from public.movie_suggestions where night_id = night.id and tmdb_id = film_id) then
    raise exception 'This film is already in the list.';
  end if;
  if (
    select count(*)
    from public.movie_suggestions
    where night_id = night.id and suggested_by = auth.uid()
  ) >= max_suggestions then
    raise exception 'You already suggested % films. That''s the maximum.', max_suggestions;
  end if;

  insert into public.movie_suggestions (night_id, tmdb_id, title, year, poster_path, synopsis, suggested_by, suggested_at)
  values (
    night.id,
    film_id,
    left(trim(film_title), 300),
    film_year,
    -- Only a file name at TMDB, so the app never loads a picture from somewhere else
    case when film_poster_path ~ '^/[A-Za-z0-9_-]{1,100}\.[a-z]{3,4}$' then film_poster_path end,
    left(nullif(trim(film_synopsis), ''), 2000),
    auth.uid(),
    clock_timestamp()
  );
end;
$$;

-- ─── Permissions ───────────────────────────────────────────────────────────
revoke execute on function public.handle_new_group() from public, anon, authenticated;
revoke execute on function public.require_group_member(uuid) from public, anon, authenticated;

revoke execute on function public.get_movie_night(uuid) from public, anon;
revoke execute on function public.suggest_film(uuid, integer, text, integer, text, text) from public, anon;

grant execute on function public.get_movie_night(uuid) to authenticated;
grant execute on function public.suggest_film(uuid, integer, text, integer, text, text) to authenticated;
