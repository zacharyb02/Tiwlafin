# CLAUDE.md — Pellicule

You are building **Pellicule**: the party's disposable camera, as a web app. Every guest takes photos from their phone. The organizer gets the whole party back in one place. This is a **2-hour timed build** (AI First meetup, 14 Dec 2026), done in **4 tiers plus a bonus**. The app must work at the end of every tier.

Full brief, for reference: https://2026-12-14-pellicule.trybailey.app/2026-12-14-pellicule.md

---

## 0. Ground rules (read first, apply always)

1. **The aunt test.** Every decision is judged by one question: *can a non-technical aunt, with a glass in her hand, on 4G, do it?* A guest gets **3 gestures, no more**: scan → photograph → see.
2. **Work tier by tier.** Finish a tier, verify its "Done when" criterion, then **stop and tell me** before starting the next one. Never leave the app broken between tiers.
3. **Commit before every big change.** At the end of each tier: `git add -A && git commit -m "palier N ok" && git tag palier-N`. A simple app that works at 1:58 beats an ambitious broken one.
4. **Keys.** Only the Supabase **public key** (anon / publishable) goes in the front end. The **service_role / secret key must never appear** in the code, the repo, or `.env` files that get bundled.
5. **Photos never go in the database.** Files → Storage bucket. Database → rows of text (which event, when, who, file path).
6. **Nothing lives only in the browser.** Photos must survive a reload (no localStorage-only state, no blob URLs kept as the source of truth).
7. **I do the dashboard; you write the SQL.** You can't click in the Supabase dashboard. Put every schema/policy change in `supabase/sql/NN_name.sql`, then tell me exactly which file to paste into the SQL editor and which settings to toggle.
8. **UI language: French.** Short, friendly copy (e.g. « Prendre une photo », « Envoyée ! »). Code and comments in English.
9. **Out of scope — don't build:** native/store app, payments, photo editing, video, comments, likes, multiple organizers per event.
10. **Ask me before** adding a dependency that isn't listed below, or changing the stack.

---

## 1. Stack

| Piece | Choice |
|---|---|
| Front | Vite + React + TypeScript, single-page app |
| Routing | **Hash routing** (`#/e/abc123`) so any static host works without rewrite rules |
| Backend | Supabase: Postgres (the list), Storage (the photos), Auth, Realtime |
| Client lib | `@supabase/supabase-js` v2 |
| QR code | `qrcode` (npm) |
| Hosting | Bailey, or Vercel / Netlify / Cloudflare Pages (static build `dist/`) |
| Styling | Plain CSS, mobile-first. No UI framework needed. |

Env vars (in `.env.local`, gitignored, and set on the host):

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<public / publishable key>
```

### Where each thing lives (needed for the demo — keep a README section with this)

- **The app** → the static host (public URL).
- **The photos** → Supabase Storage, private bucket `photos`, path `{event_id}/{uuid}.jpg`.
- **The list** → Supabase Postgres, table `photos` (one row per photo, pointing to its storage path).

---

## 2. Data model

```sql
-- supabase/sql/01_schema.sql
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
```

**The bucket is private from day one.** The front always displays photos through **signed URLs** (`createSignedUrls(paths, 3600)`), so the read code doesn't change when security arrives in tier 3.

---

## 3. Routes

| Route | Who | What |
|---|---|---|
| `#/` | Organizer | Create a party (name + date) → get link + QR code |
| `#/e/:code` | Guest | Big "take a photo" button + gallery of the party |
| `#/e/:code/mur` | Room screen | Full-screen wall, live slideshow |
| `#/admin/:eventId` | Organizer (logged in, tier 3) | Gallery with delete, QR code, link to the wall |

---

## 4. The tiers

### Palier 1 — La galerie (target 0:30)

**Goal:** a photo sent from a computer lands in Supabase and shows in a gallery alongside earlier ones.

Do:
- Scaffold Vite + React + TS, supabase client in `src/lib/supabase.ts`.
- Run `01_schema.sql`. Seed one event by hand (`insert into events (name) values ('Test') returning code;`).
- **Temporary open access** so we can move fast — put it in `supabase/sql/02_TEMP_open.sql`, clearly marked, it gets **dropped in tier 3**:
  ```sql
  -- TEMP — REMOVED IN PALIER 3. Do not keep.
  alter table events enable row level security;
  alter table photos enable row level security;
  create policy temp_events_all on events for all to anon, authenticated using (true) with check (true);
  create policy temp_photos_all on photos for all to anon, authenticated using (true) with check (true);
  create policy temp_storage_rw on storage.objects for all to anon, authenticated
    using (bucket_id = 'photos') with check (bucket_id = 'photos');
  ```
- Page `#/e/:code`: look up the event by code, upload a file to `photos/{event_id}/{uuid}.jpg`, insert the row, list photos newest-first as a grid via signed URLs.

**Done when:** three photos sent from a computer all appear in the gallery **after a reload**.

### Palier 2 — En ligne (target 1:15)

**Goal:** any guest opens the party by scanning a QR code and sends a photo over 4G.

Do:
- **Deploy** to a public URL. Tell me the exact steps for the host (build command `npm run build`, output `dist`, the two env vars).
- `#/` create-party form (name + date) → shows the link `https://<host>/#/e/<code>` and its **QR code** (large, printable, with a "Imprimer" button using `window.print()` and print CSS).
- Guest page, phone-first:
  - One huge button: `<input type="file" accept="image/*">` styled as a button. **No `capture` attribute**, so the phone offers both camera and library.
  - **Upload starts as soon as a file is picked.** No separate "send" button (that would be a 4th gesture).
  - **Compress client-side before upload**: decode in a canvas, resize longest side to ~2000 px, export JPEG quality ~0.85. Phone photos are often over 5 MB, and 4G is slow. (This also handles HEIC on most phones, since the browser decodes it.)
  - Show progress, then the photo appears at the top of the gallery immediately.
  - `<meta name="viewport" content="width=device-width, initial-scale=1">`, tap targets ≥ 48 px, no horizontal scroll, readable without zooming.
- Handle errors in plain French (« Pas de réseau, réessayez »), never a stack trace.

**Done when:** a neighbour scans the QR code **on 4G (not the venue wifi)**, sends a photo, and it appears in my gallery.

### Palier 3 — La soirée protégée (target 1:35)

**Goal:** the organizer controls the party. View, send, and delete each have their own rule, and only the right person gets through.

Requirements from the brief:
- The gallery is visible **only with the party's code/link**.
- Guests view and send **without an account**.
- **Only the organizer can delete**, after logging in.
- Photos of one party are invisible from another.
- Protection covers **files as well as rows**: knowing a photo's URL is not enough.
- A rule that "lets everything through to make it work" **fails this tier**.

**Access model (decision: link with embedded code).** The QR code opens `#/e/<code>` directly: one scan, no typing. Trade-off to state in the demo: a link can be forwarded. The code is also shown in text under the QR so someone can type it.

**How guests stay account-free but still pass RLS:** Supabase **anonymous sign-in**. It's invisible to the guest (no form, no email). On opening `#/e/:code`, the app calls `signInAnonymously()` if there's no session, then `rpc('join_event', { p_code })`, which records membership. All policies then check membership.

The organizer signs up / logs in with **email + password** (not anonymous) on `#/` before creating a party.

Write `supabase/sql/03_security.sql`:

```sql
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
grant  execute on function public.join_event(text) to authenticated;

-- 3. events
create policy events_select on events for select to authenticated
  using (public.is_member(id));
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
```

Front-end changes:
- Guest flow: ensure anonymous session → `join_event(code)` → load gallery. Wrong code → friendly « Soirée introuvable ».
- Event lookup now goes through `join_event` (returns the id), not a public select by code.
- `#/` requires organizer login to create a party. `#/admin/:eventId` lists the organizer's parties' photos with a delete button that removes **both** the storage object and the row.
- No delete button anywhere in the guest UI (and the policy blocks it anyway).

**Settings I must toggle in the dashboard (remind me):**
- Authentication → Sign In / Providers → **Allow anonymous sign-ins: ON**.
- Authentication → Email → **Confirm email: OFF** (free tier sends ~2 emails/hour for the whole project).
- Authentication → URL Configuration → Site URL = the deployed URL.
- Anonymous sign-ins are rate-limited per IP. If the demo room shares one wifi IP, guests should be on 4G, or raise the limit under Authentication → Rate Limits.

**Verify, and show me the test:**
1. Private window, no code → open a photo's signed/raw URL from another event → denied.
2. Guest with code → `supabase.from('photos').delete()...` from the console → 0 rows deleted, and storage `remove()` fails.
3. Guest of event A cannot list photos of event B.

**Done when:** a neighbour without the code sees no photos, and a guest with the code cannot delete any.

### Palier 4 — Le mur (target 2:00)

**Goal:** a full-screen, live-updating slideshow of the party's photos for the room's screen.

Do:
- `#/e/:code/mur`: dark background, one photo at a time, `object-fit: contain`, crossfade every ~5 s. Party name + QR code small in a corner (so the room can join from the wall).
- **Live:** subscribe to Realtime `postgres_changes` (INSERT on `photos`, filter `event_id=eq.<id>`). A new photo jumps to the front of the queue and shows next. **Fallback polling every 10 s** in case Realtime drops, since this must not fail on stage.
- Button « Plein écran » → `document.documentElement.requestFullscreen()`. Hide the cursor after a few seconds idle. Use the Screen Wake Lock API if available.
- Show only this party's photos (RLS already guarantees it) and skip `hidden = true`.
- Readable from across the room: big images, no small text needed.
- Refresh signed URLs before they expire (the wall runs for hours).

**Done when:** the wall runs on the room screen during the demo, and a guest's upload appears with nobody touching the screen.

### Bonus (only once tier 4 is committed and tagged)

Pick in this order unless I say otherwise:
1. **Mode cave (offline):** store pending photos in IndexedDB with status `en attente`, show the count, auto-upload on `online` event / app reopen. Service worker caching the app shell so it opens offline after one online visit. Web app manifest so it can be added to the home screen. Done when a photo taken in airplane mode reaches the gallery after reconnecting.
2. **Moderation:** organizer toggles `hidden` to remove a photo from the wall without deleting it.
3. **Bulk download** for the organizer (zip in the browser, e.g. `jszip`, ask me first).
4. **Auto purge 30 days after the event** (photos of people are personal data): `pg_cron` job, or document it as a manual step.

---

## 5. Demo checklist (3–4 min, in this order)

Keep this ready in `README.md`:
1. The party in one sentence.
2. Live guest flow: a neighbour scans the QR and sends a photo, and it appears on the wall.
3. Where each thing lives: app (host URL), photos (Storage bucket `photos`, private), list (table `photos`).
4. Tier reached, and what blocked us.
5. Method: tool used (Claude Code), what we asked the agent, what we'd do differently.

Post the slide + app URL on the AI First Discord at the end.

---

## 6. Working style for this session

- Before each tier: give me a 3–5 line plan, then build.
- After each tier: tell me exactly what to test (on a phone when relevant), and which SQL file / dashboard setting I need to apply.
- If something blocks for more than ~10 minutes, propose the simpler version that still meets the "Done when" criterion.
- Keep the code small and readable. No premature abstractions, no test suites, no state library. This is a 2-hour build.
