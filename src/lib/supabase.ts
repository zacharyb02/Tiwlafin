import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

if (!url || !anonKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY (.env.local)')
}

// Public (anon) key only. Never put the service_role key in the front end.
export const supabase = createClient(url, anonKey)

export const BUCKET = 'photos'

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
