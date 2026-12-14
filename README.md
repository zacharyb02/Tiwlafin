# Pellicule

L'appareil photo jetable de la soirée : chaque invité prend des photos avec son téléphone, l'organisateur récupère toute la soirée au même endroit.

## Lancer en local

```bash
cp .env.example .env.local   # then fill in the Supabase URL + anon key
npm install
npm run dev
```

## Supabase setup

Paste into the SQL editor, in order:

1. `supabase/sql/01_schema.sql`: tables, private `photos` bucket, realtime, and a test event (copy the returned `code`).
2. `supabase/sql/02_TEMP_open.sql`: **temporary** open access, removed in Palier 3.
3. `supabase/sql/03_security.sql`: real rules. Guests join with the code (anonymous session + `join_event`), only the organizer deletes, files and rows both protected.

Dashboard settings for Palier 3:
- Authentication → Sign In / Providers → **Allow anonymous sign-ins: ON**
- Authentication → Email → **Confirm email: OFF**
- Authentication → URL Configuration → Site URL = deployed URL
- Anonymous sign-ins are rate-limited per IP: guests on 4G, or raise it under Authentication → Rate Limits.

Then open `http://localhost:5173/#/e/<code>`.

## Deploy (static host)

Any static host works (hash routing, no rewrite rules needed).

- Build command: `npm run build`
- Output directory: `dist`
- Environment variables:
  - `VITE_SUPABASE_URL` = `https://<project>.supabase.co`
  - `VITE_SUPABASE_ANON_KEY` = the **publishable / anon** key (never the secret / service_role key)

## Where each thing lives

- **The app** → static host (public URL: https://tiwlafin.vercel.app).
- **The photos** → Supabase Storage, private bucket `photos`, path `{event_id}/{uuid}.jpg`, displayed via signed URLs.
- **The list** → Supabase Postgres, table `photos` (one row per photo, pointing to its storage path).

## Demo checklist (3–4 min)

1. The party in one sentence.
2. Live guest flow: a neighbour scans the QR and sends a photo, and it appears on the wall.
3. Where each thing lives (see above).
4. Tier reached, and what blocked us.
5. Method: Claude Code, what we asked the agent, what we'd do differently.
