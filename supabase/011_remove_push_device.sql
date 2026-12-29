-- Movie Night: no more notifications on a phone, after logging out or turning them off.
-- Run this in the Supabase dashboard (SQL Editor -> New query -> paste -> Run), after 010_notifications.sql.
-- Existing data stays as it is, and running it again is safe.

-- Takes a phone off the list. Also works without a login, because the app may only get a connection
-- after logging out. Only the phone itself knows its address, so that is proof enough (ADR011)
create or replace function public.remove_push_device(device_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_devices where token = device_token;
$$;

revoke execute on function public.remove_push_device(text) from public;
grant execute on function public.remove_push_device(text) to anon, authenticated;
