import type { Photo } from './supabase'

/** Safe file name base from the party name, e.g. "les-30-ans-de-lea". */
export function slug(s: string): string {
  return (
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'soiree'
  )
}

function fileName(party: string, p: Photo, index?: number): string {
  const d = new Date(p.created_at)
  const pad = (n: number) => String(n).padStart(2, '0')
  const when = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  const ext = p.path.split('.').pop() || 'jpg'
  const n = index === undefined ? '' : `-${String(index + 1).padStart(3, '0')}`
  return `${slug(party)}${n}-${when}.${ext}`
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

async function fetchBlob(url: string): Promise<Blob> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.blob()
}

/** Download one photo (fetched as a blob: the signed URL is cross-origin, so <a download> alone won't name it). */
export async function downloadPhoto(party: string, p: Photo) {
  save(await fetchBlob(p.url), fileName(party, p))
}

/** Download every photo as one .zip, built in the browser. */
export async function downloadAll(party: string, photos: Photo[], onProgress: (done: number) => void) {
  const files: { name: string; data: Uint8Array<ArrayBuffer> }[] = []
  // Oldest first, numbered, so the zip reads like the evening
  const ordered = [...photos].sort((a, b) => a.created_at.localeCompare(b.created_at))
  for (let i = 0; i < ordered.length; i++) {
    const blob = await fetchBlob(ordered[i].url)
    files.push({ name: fileName(party, ordered[i], i), data: new Uint8Array(await blob.arrayBuffer()) })
    onProgress(i + 1)
  }
  save(zipStore(files), `${slug(party)}.zip`)
}

// ---- Minimal ZIP writer (STORE, no compression: photos are already JPEG-compressed) ----

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(data: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function dosDateTime(d = new Date()) {
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
  return { time, date }
}

export function zipStore(files: { name: string; data: Uint8Array<ArrayBuffer> }[]): Blob {
  const enc = new TextEncoder()
  const { time, date } = dosDateTime()
  const parts: BlobPart[] = []
  const central: Uint8Array<ArrayBuffer>[] = []
  let offset = 0

  for (const f of files) {
    const name = enc.encode(f.name)
    const crc = crc32(f.data)
    const size = f.data.length

    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true) // local file header
    local.setUint16(4, 20, true) // version needed
    local.setUint16(6, 0x0800, true) // UTF-8 names
    local.setUint16(8, 0, true) // STORE
    local.setUint16(10, time, true)
    local.setUint16(12, date, true)
    local.setUint32(14, crc, true)
    local.setUint32(18, size, true)
    local.setUint32(22, size, true)
    local.setUint16(26, name.length, true)
    local.setUint16(28, 0, true)
    parts.push(local.buffer, name, f.data)

    const cen = new DataView(new ArrayBuffer(46))
    cen.setUint32(0, 0x02014b50, true) // central directory header
    cen.setUint16(4, 20, true)
    cen.setUint16(6, 20, true)
    cen.setUint16(8, 0x0800, true)
    cen.setUint16(10, 0, true)
    cen.setUint16(12, time, true)
    cen.setUint16(14, date, true)
    cen.setUint32(16, crc, true)
    cen.setUint32(20, size, true)
    cen.setUint32(24, size, true)
    cen.setUint16(28, name.length, true)
    cen.setUint32(42, offset, true)
    const entry = new Uint8Array(46 + name.length)
    entry.set(new Uint8Array(cen.buffer), 0)
    entry.set(name, 46)
    central.push(entry)

    offset += 30 + name.length + size
  }

  const cdSize = central.reduce((s, e) => s + e.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true) // end of central directory
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, cdSize, true)
  end.setUint32(16, offset, true)

  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' })
}
