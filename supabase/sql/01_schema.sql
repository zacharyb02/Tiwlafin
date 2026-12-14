-- 01_schema.sql — tables, storage bucket, realtime
create table public.events (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  event_date  date,
  code        text not null unique
              default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  owner_id    uuid references auth.users(id) default auth.uid(),
  created_at  timestamptz not null default now()
);

create table public.photos (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events(id) on delete cascade,
  path        text not null unique,          -- storage path: {event_id}/{uuid}.jpg
  uploader_id uuid default auth.uid(),
  guest_name  text,                          -- optional, never required
  hidden      boolean not null default false,-- bonus: moderation
  created_at  timestamptz not null default now()
);
create index on public.photos (event_id, created_at desc);

-- Bucket: private, images only, 5 MB cap
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880,
        array['image/jpeg','image/png','image/webp','image/heic','image/heif']);

-- Realtime for the wall
alter publication supabase_realtime add table public.photos;

-- Seed a test event (Palier 1) and print its code
insert into public.events (name) values ('Test') returning code;

-- API access: newer projects don't auto-grant new tables to the API roles.
-- RLS policies (02 temp, then 03) still decide which rows each role sees.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.events, public.photos to anon, authenticated;
