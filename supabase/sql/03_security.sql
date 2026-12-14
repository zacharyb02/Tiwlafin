-- 03_security.sql — Palier 3: real access rules.
-- View / send: members of the party (anonymous guests who opened the link).
-- Delete: only the organizer (owner, email login). Files AND rows are covered.

-- 1. Remove the temporary open policies
drop policy if exists temp_events_all on events;
drop policy if exists temp_photos_all on photos;
drop policy if exists temp_storage_rw on storage.objects;

-- 2. Membership
create table public.event_members (
  event_id uuid references public.events(id) on delete cascade,
  user_id  uuid references auth.users(id) on delete cascade,
  primary key (event_id, user_id)
);
alter table public.event_members enable row level security;
-- no policies: only reachable through the functions below

create or replace function public.is_owner(eid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from events where id = eid and owner_id = auth.uid());
$$;

create or replace function public.is_member(eid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_owner(eid)
      or exists (select 1 from event_members where event_id = eid and user_id = auth.uid());
$$;

create or replace function public.join_event(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare eid uuid;
begin
  select id into eid from events where code = p_code;
  if eid is null then raise exception 'unknown code'; end if;
  insert into event_members (event_id, user_id) values (eid, auth.uid())
  on conflict do nothing;
  return eid;
end $$;

revoke execute on function public.join_event(text) from anon, public;
revoke execute on function public.is_owner(uuid)   from anon, public;
revoke execute on function public.is_member(uuid)  from anon, public;
grant  execute on function public.join_event(text) to authenticated;
grant  execute on function public.is_owner(uuid)   to authenticated;
grant  execute on function public.is_member(uuid)  to authenticated;

-- anon (no session at all) gets nothing; every visitor has at least an anonymous session
revoke all on public.events, public.photos from anon;

-- 3. events
-- owner_id check is inline so INSERT ... RETURNING sees the new row
create policy events_select on events for select to authenticated
  using (owner_id = auth.uid() or public.is_member(id));
create policy events_insert on events for insert to authenticated
  with check (owner_id = auth.uid()
              and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false);
create policy events_update on events for update to authenticated
  using (owner_id = auth.uid());

-- 4. photos (the list)
create policy photos_select on photos for select to authenticated
  using (public.is_member(event_id));
create policy photos_insert on photos for insert to authenticated
  with check (public.is_member(event_id) and uploader_id = auth.uid());
create policy photos_delete on photos for delete to authenticated
  using (public.is_owner(event_id));
create policy photos_update on photos for update to authenticated   -- moderation bonus
  using (public.is_owner(event_id));

-- 5. storage (the files) — path is {event_id}/{file}
create policy storage_select on storage.objects for select to authenticated
  using (bucket_id = 'photos'
         and public.is_member(((storage.foldername(name))[1])::uuid));
create policy storage_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'photos'
              and public.is_member(((storage.foldername(name))[1])::uuid));
create policy storage_delete on storage.objects for delete to authenticated
  using (bucket_id = 'photos'
         and public.is_owner(((storage.foldername(name))[1])::uuid));
