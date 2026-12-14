-- TEMP — REMOVED IN PALIER 3. Do not keep.
-- Wide-open access so Palier 1/2 can move fast. 03_security.sql drops all of this.
alter table events enable row level security;
alter table photos enable row level security;
create policy temp_events_all on events for all to anon, authenticated using (true) with check (true);
create policy temp_photos_all on photos for all to anon, authenticated using (true) with check (true);
create policy temp_storage_rw on storage.objects for all to anon, authenticated
  using (bucket_id = 'photos') with check (bucket_id = 'photos');
