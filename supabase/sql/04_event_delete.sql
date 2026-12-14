-- 04_event_delete.sql — the organizer can delete their own party.
-- Rows in photos / event_members go with it (on delete cascade).
-- Files in Storage are removed by the app first (owner-only storage_delete policy).
create policy events_delete on public.events for delete to authenticated
  using (owner_id = auth.uid());
