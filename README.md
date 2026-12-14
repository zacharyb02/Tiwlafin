<p align="center">
  <img src="public/logo.png" alt="tiwlafin" height="60">
</p>

<p align="center"><strong>The party's disposable camera, as a web app.</strong><br>
<em>L'appareil photo jetable de votre soirée.</em></p>

<p align="center"><a href="https://tiwlafin.vercel.app">tiwlafin.vercel.app</a></p>

---

Every guest takes photos with their own phone. The organizer gets the whole party back in one place. No app to install and no account for guests: **scan → photograph → see**.

Built in a 2-hour timed session at the AI First meetup (14 Dec 2026), with Claude Code.

## Screenshots

| Home (FR) | Home (EN) | Guest page |
|---|---|---|
| <img src="docs/screenshots/home.png" width="260" alt="Home page in French"> | <img src="docs/screenshots/home-en.png" width="260" alt="Home page in English"> | <img src="docs/screenshots/guest.png" width="260" alt="Guest page with the take-a-photo button"> |

**The wall** (room screen, before the first photo):

<img src="docs/screenshots/wall.png" width="800" alt="The wall waiting for the first photo, with a large QR code">

## Features

**Guests**
- Scan the QR code (or type the party code) and land straight on the party.
- One big button to take or pick a photo. The upload starts as soon as the photo is chosen.
- Photos are resized in the browser before upload (longest side 2000 px, JPEG 0.85), so they go fast over 4G. HEIC photos are converted too.
- A gallery of the party, newest first, updated after each upload.
- Tap a photo to view it full screen and **download** it, or **download all** as a `.zip`.

**Organizer**
- Email + password account, then create a party (name + date).
- A printable QR code card, the party code in text, and a link to copy.
- Delete any photo, or the whole party (with a warning; files and rows are both removed).
- **The wall**: a full-screen live slideshow for the room's screen. New photos jump to the front, a crossfade every 5 s, a QR code in the corner so the room can join.

**Everywhere**
- French / English switch (remembered on the device; defaults to the phone's language).
- Mobile-first, keyboard accessible, respects reduced motion.

## Where each thing lives

| What | Where |
|---|---|
| **The app** | Static build on Vercel: https://tiwlafin.vercel.app |
| **The photos** | Supabase Storage, **private** bucket `photos`, path `{event_id}/{uuid}.jpg`, shown through signed URLs that expire after 1 h |
| **The list** | Supabase Postgres, table `photos`: one row per photo, pointing to its storage path |

Photos never go in the database, and nothing lives only in the browser: a reload shows the same gallery.

## Stack

- Vite + React + TypeScript, plain CSS, hash routing (`#/e/<code>`), so any static host works without rewrite rules
- Supabase: Postgres, Storage, Auth (anonymous guests + email organizers), Realtime
- `@supabase/supabase-js` v2, `qrcode`. The zip writer is ~80 lines in [`src/lib/download.ts`](src/lib/download.ts), no extra dependency.

| Route | Who | What |
|---|---|---|
| `#/` | Everyone | Home: join with a code, organizer login, create a party, FAQ |
| `#/e/:code` | Guests | Take a photo + the party's gallery |
| `#/e/:code/mur` | Room screen | The live wall |
| `#/admin/:eventId` | Organizer | QR code, gallery with delete, delete party |

## Security model

Each action has its own rule, enforced by Postgres row-level security on **both** the rows and the files:

| | Who |
|---|---|
| **View** a party's photos | Its members: guests who opened its link or typed its code, and its organizer |
| **Send** a photo | Members, into that party only |
| **Delete** a photo or the party | The organizer (the email account that created it) only |

- Guests stay account-free through **Supabase anonymous sign-in**: invisible, no form. Opening `#/e/<code>` calls `join_event(code)`, which records membership; every policy then checks it.
- A photo's URL alone is not enough: the bucket is private and signed URLs are only issued to members.
- One party's photos are invisible from another.
- Only the public (publishable / anon) key is in the front end. The service-role key is never used.

Trade-off: access is "anyone with the link". A link can be forwarded, which is what makes a one-scan QR code possible.

[`scripts/security-test.mjs`](scripts/security-test.mjs) checks it with real anonymous sessions (no session, wrong code, guest trying to delete, guest of party A reading party B…). See the header of the file to run it.

## Run it yourself

### 1. Supabase

Create a project, then paste these into the SQL editor, in order:

1. [`01_schema.sql`](supabase/sql/01_schema.sql): tables, private `photos` bucket (images only, 5 MB), Realtime, API grants. It also seeds a `Test` party.
2. [`02_TEMP_open.sql`](supabase/sql/02_TEMP_open.sql): temporary open access used during the first tiers. **Optional on a fresh setup**: step 3 removes it.
3. [`03_security.sql`](supabase/sql/03_security.sql): the real rules (membership, `join_event`, owner-only delete, storage policies).
4. [`04_event_delete.sql`](supabase/sql/04_event_delete.sql): lets the organizer delete their own party.

Then in the dashboard:
- Authentication → Sign In / Providers → **Allow anonymous sign-ins: ON**
- Authentication → Sign In / Providers → Email → **Confirm email: OFF** (the free tier only sends a few emails per hour)
- Authentication → URL Configuration → **Site URL** = your deployed URL
- Anonymous sign-ins are rate-limited per IP. If a whole room shares one wifi, guests should use 4G, or raise the limit under Authentication → Rate Limits.

### 2. Local

```bash
cp .env.example .env.local   # fill in the two values below
npm install
npm run dev
```

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable / anon key>
```

On a phone on the same network, use a deployed HTTPS URL: some browser features the app relies on need HTTPS.

### 3. Deploy

Any static host:
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: the same two as above (**never** the secret / service-role key)

With the Vercel CLI: `vercel deploy --prod`.

## Project layout

```
src/
  pages/        HomePage, GuestPage, AdminPage, WallPage
  components/   Print (photo card), Lightbox, DownloadAll, QrCard, Nav, LangSwitch, Faq, ConfirmDialog, …
  lib/          supabase client + session helpers, image compression, zip/download, i18n, hash router
supabase/sql/   every schema and policy change, numbered
scripts/        security test
public/         logo, icon, favicon
```

## Build tiers

| Tier | Goal | Status |
|---|---|---|
| 1. La galerie | A photo sent from a computer lands in Supabase and survives a reload | Done (`palier-1`) |
| 2. En ligne | A guest scans the QR code on 4G and sends a photo | Deployed; to confirm on 4G |
| 3. La soirée protégée | View / send / delete each have their own rule | Done (`palier-3`), 23/23 checks |
| 4. Le mur | Live full-screen wall on the room's screen | Built; to confirm on the room screen |

Extras added after the tiers: redesign ("Softly" style + logo), photo viewer, download / download all, delete a party, back buttons, FR/EN.

Not built yet (bonus ideas): offline mode with a pending queue, hiding a photo from the wall without deleting it, automatic purge 30 days after the party.

## Demo checklist (3–4 min)

1. The party in one sentence.
2. Live guest flow: a neighbour scans the QR code and sends a photo, and it appears on the wall.
3. Where each thing lives (table above).
4. Tier reached, and what blocked us.
5. Method: Claude Code, what we asked the agent, what we'd do differently.
