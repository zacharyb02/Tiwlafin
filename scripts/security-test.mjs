// Palier 3 security checks, run with real anonymous guests via supabase-js.
// Needs two parties with codes sectesta01 / sectestb01; set A and B to their ids. Run: node scripts/security-test.mjs
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { createClient } = require('@supabase/supabase-js')

const URL = 'https://yfjmmzasfziiysvdttej.supabase.co'
const KEY = 'sb_publishable_KHDwlXGZZQ-ktV-ov_MMCA_IOos4Ckj'
const A = 'a3bb1bc4-dd9a-400d-a4a1-452bad1673ad'
const B = '68674bd8-e724-4ebc-8ce2-6ce84856d59d'
const mk = () => createClient(URL, KEY, { auth: { persistSession: false } })
const jpg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], { type: 'image/jpeg' })
let pass = 0, fail = 0
const check = (label, ok, info = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${info ? '  — ' + info : ''}`) }

async function guest(code) {
  const c = mk()
  const { error } = await c.auth.signInAnonymously()
  if (error) throw error
  const { data: eid, error: jErr } = await c.rpc('join_event', { p_code: code })
  if (jErr) throw jErr
  return { c, eid }
}
async function send(c, eid) {
  const path = `${eid}/${crypto.randomUUID()}.jpg`
  const up = await c.storage.from('photos').upload(path, jpg, { contentType: 'image/jpeg' })
  const ins = await c.from('photos').insert({ event_id: eid, path })
  return { path, upErr: up.error, insErr: ins.error }
}

// Setup: one guest per party, each sends a photo
const gA = await guest('sectesta01')
const gB = await guest('sectestb01')
const sA = await send(gA.c, A)
const sB = await send(gB.c, B)
check('guest A can send to A (file + row)', !sA.upErr && !sA.insErr, sA.upErr?.message || sA.insErr?.message)
check('guest B can send to B (file + row)', !sB.upErr && !sB.insErr, sB.upErr?.message || sB.insErr?.message)
const listA = await gA.c.from('photos').select('id').eq('event_id', A)
check('guest A sees photos of A', (listA.data?.length ?? 0) >= 1)

// 1. No code / no session
const nobody = mk()
const n1 = await nobody.from('photos').select('id')
check('no session: cannot list photos', !!n1.error || n1.data.length === 0, n1.error?.message)
const n2 = await nobody.storage.from('photos').createSignedUrl(sA.path, 60)
check('no session: cannot sign a photo URL', !!n2.error, n2.error?.message)
const raw = await fetch(`${URL}/storage/v1/object/public/photos/${sA.path}`)
check('no session: raw public URL refused', raw.status >= 400, `HTTP ${raw.status}`)
const authRaw = await fetch(`${URL}/storage/v1/object/authenticated/photos/${sA.path}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } })
check('no session: direct download refused', authRaw.status >= 400, `HTTP ${authRaw.status}`)
const outsider = mk(); await outsider.auth.signInAnonymously()
const o1 = await outsider.from('photos').select('id').eq('event_id', A)
check('session without code: sees 0 photos of A', !o1.error && o1.data.length === 0)
const o2 = await outsider.storage.from('photos').createSignedUrl(sA.path, 60)
check('session without code: cannot sign A photo', !!o2.error, o2.error?.message)
const o3 = await outsider.rpc('join_event', { p_code: 'wrongcode0' })
check('wrong code: join refused', !!o3.error, o3.error?.message)

// 2. Guest with code cannot delete
const d1 = await gA.c.from('photos').delete().eq('event_id', A).select()
check('guest A: delete rows -> 0 deleted', !d1.error && d1.data.length === 0, d1.error?.message)
const d2 = await gA.c.storage.from('photos').remove([sA.path])
check('guest A: storage remove deletes nothing', !!d2.error || d2.data.length === 0, d2.error?.message || `${d2.data?.length} removed`)
const still = await gA.c.storage.from('photos').createSignedUrl(sA.path, 60)
check('guest A: file still there after attempt', !still.error)
const u1 = await gA.c.from('photos').update({ hidden: true }).eq('event_id', A).select()
check('guest A: cannot hide (update) photos', !!u1.error || u1.data.length === 0)
const e1 = await gA.c.from('events').insert({ name: 'hack' })
check('anonymous guest: cannot create a party', !!e1.error, e1.error?.message)

// 3. Guest of A cannot see B
const x1 = await gA.c.from('photos').select('id').eq('event_id', B)
check('guest A: sees 0 photos of B', !x1.error && x1.data.length === 0)
const x2 = await gA.c.storage.from('photos').createSignedUrl(sB.path, 60)
check('guest A: cannot sign B photo URL', !!x2.error, x2.error?.message)
const x3 = await gA.c.storage.from('photos').upload(`${B}/intrus.jpg`, jpg, { contentType: 'image/jpeg' })
check('guest A: cannot upload into B', !!x3.error, x3.error?.message)
const x4 = await gA.c.from('events').select('id').eq('id', B)
check('guest A: cannot read party B', !x4.error && x4.data.length === 0)

console.log(`\n${pass} passed, ${fail} failed`)
console.log('OWNER_TEST_USER', (await gB.c.auth.getUser()).data.user.id)
console.log('PATHS', sA.path, sB.path)
