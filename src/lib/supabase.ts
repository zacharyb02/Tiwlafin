import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

if (!url || !anonKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY (.env.local)')
}

// Public (anon) key only. Never put the service_role key in the front end.
export const supabase = createClient(url, anonKey)

export const BUCKET = 'photos'

/** Guests: make sure there is a session (invisible anonymous sign-in if none). */
export async function ensureSession(): Promise<void> {
  const { data } = await supabase.auth.getSession()
  if (data.session) return
  const { error } = await supabase.auth.signInAnonymously()
  if (error) throw error
}

/** Join a party by its code; returns the event id, or null if the code is unknown. */
export async function joinEvent(code: string): Promise<string | null> {
  await ensureSession()
  const { data, error } = await supabase.rpc('join_event', { p_code: code })
  if (error) {
    if (error.message.includes('unknown code')) return null
    throw error
  }
  return data as string
}

export type EventRow = {
  id: string
  name: string
  event_date: string | null
  code: string
}

export type PhotoRow = {
  id: string
  event_id: string
  path: string
  created_at: string
  hidden: boolean
}

export type Photo = PhotoRow & { url: string }

/** Attach signed URLs (bucket is private) to photo rows. */
export async function withSignedUrls(rows: PhotoRow[]): Promise<Photo[]> {
  if (rows.length === 0) return []
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(rows.map((r) => r.path), 3600)
  if (error) throw error
  const byPath = new Map(data.map((d) => [d.path, d.signedUrl]))
  return rows
    .map((r) => ({ ...r, url: byPath.get(r.path) ?? '' }))
    .filter((p) => p.url)
}
