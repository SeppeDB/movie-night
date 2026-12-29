-- Movie Night: a notification on the members' phones when the voting starts.
-- Run this in the Supabase dashboard (SQL Editor -> New query -> paste -> Run), after 009_new_night.sql.
-- Existing data stays as it is, and running it again is safe.

-- Lets the database send requests to the internet
create extension if not exists pg_net with schema extensions;

-- ─── Phones ────────────────────────────────────────────────────────────────
-- The address (push token) of a phone, and who is logged in there. One user per phone: token is the key
create table if not exists public.push_devices (
  token text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now()
);

create index if not exists push_devices_user_id_idx on public.push_devices (user_id);

-- No policies and no rights: the app only reaches this table through the function below
alter table public.push_devices enable row level security;
revoke all on public.push_devices from public, anon, authenticated;

-- Links a phone to the logged-in user, instead of who used it before
create or replace function public.register_push_device(device_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'You need to be logged in.';
  end if;
  -- One wrong address makes Expo refuse the messages to the whole group
  if device_token is null or device_token !~ '^Expo(nent)?PushToken\[[^][[:space:]]{1,100}\]$' then
    raise exception 'This is not a valid phone address.';
  end if;

  insert into public.push_devices (token, user_id)
  values (device_token, auth.uid())
  on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
end;
$$;

revoke execute on function public.register_push_device(text) from public, anon;
grant execute on function public.register_push_device(text) to authenticated;

-- ─── Sending ───────────────────────────────────────────────────────────────
-- Asks Expo to notify the phones of everyone in the group except the user who starts the voting.
-- Only for start_voting: the app can't call this itself
create or replace function public.notify_voting_started(target_group uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_messages constant integer := 100; -- Expo's limit for one request
  messages jsonb;
begin
  -- A phone that hasn't opened the app for this long has probably removed it
  delete from public.push_devices where updated_at < now() - interval '60 days';

  for messages in
    select jsonb_agg(numbered.message)
    from (
      select
        jsonb_build_object(
          'to', d.token,
          'title', g.name,
          'body', 'Voting has started.',
          'channelId', 'voting',
          'priority', 'high',
          'data', jsonb_build_object('groupId', g.id)
        ) as message,
        (row_number() over (order by d.token) - 1) / max_messages as batch
      from public.groups g
      join public.group_members m on m.group_id = g.id
      join public.push_devices d on d.user_id = m.user_id
      where g.id = target_group and m.user_id <> auth.uid()
    ) numbered
    group by numbered.batch
  loop
    -- Sent after this transaction is saved, so never about a voting that didn't start
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := messages,
      timeout_milliseconds := 10000
    );
  end loop;
end;
$$;

revoke execute on function public.notify_voting_started(uuid) from public, anon, authenticated;

-- ─── Starting the voting ───────────────────────────────────────────────────
-- Closes the list of films, so the group can vote, and notifies the other members. Only the owner,
-- and only once per night. The same as in 005_start_voting.sql, with the notification added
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

  -- The voting starts, even when the notifications can't be sent
  begin
    perform public.notify_voting_started(night.group_id);
  exception when others then
    raise warning 'Notifications about night % were not sent: %', night.id, sqlerrm;
  end;
end;
$$;

revoke execute on function public.start_voting(uuid) from public, anon;
grant execute on function public.start_voting(uuid) to authenticated;
