import { TILE } from './geo.js'

// Eight detail cells along each edge of a z14 tile. Floor, not truncate:
// Greenwich Village is north of the origin and straddles two z14 tiles.
export const side = TILE / 8
export const cellKey = (x, z) => `${Math.floor(x / side)},${Math.floor(z / side)}`

// A hydrant-only sector spans one z14 tile. The prefix keeps its key
// distinct from a shop cell at the same (possibly negative) grid index.
export const sectorKey = (i, j) => `h${Math.floor(i / 8)},${Math.floor(j / 8)}`

export async function fetchCell(file, signal) {
  const res = await fetch(new URL(file, document.baseURI), {
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
  })
  if (!res.ok) throw Error(`Detail ${res.status}`)
  const data = await res.json()
  if (!['signs', 'hydrants', 'curbs'].every((k) => Array.isArray(data?.[k])))
    throw Error('Invalid detail')
  return data
}

// The base city remains independent of these optional overlays. Fetch at
// most three concurrently. Only install one atlas on a retired frame, even
// when a whole window loads at once. Failed cells retry on re-entry.
export function detailWindow(index, install, invalidate, load = fetchCell) {
  const entries = new Map()
  let anchor = null,
    active = 0,
    snapshot,
    dirty = true
  function request(key, entry) {
    const controller = (entry.controller = new AbortController())
    active++
    load(index[key], controller.signal)
      .then((data) => {
        if (entries.get(key) === entry) entry.ready = data
      })
      .catch(() => {})
      .finally(() => {
        active--
        invalidate()
      })
  }
  return function update(p) {
    const next = p.y < 220 ? cellKey(p.x, p.z) : null
    if (next !== anchor) {
      anchor = next
      const wanted = new Set()
      if (next) {
        const [i, j] = next.split(',').map(Number)
        for (const dx of [0, -1, 1])
          for (const dz of [0, -1, 1]) {
            const key = `${i + dx},${j + dz}`
            if (index[key]) wanted.add(key)
            const sector = sectorKey(i + dx, j + dz)
            if (index[sector]) wanted.add(sector)
          }
      }
      for (const [key, entry] of entries)
        if (!wanted.has(key)) {
          entry.controller?.abort()
          entry.release?.()
          entries.delete(key)
          dirty = true
        }
      for (const key of wanted) if (!entries.has(key)) entries.set(key, {})
    }
    let installed = false
    for (const [key, entry] of entries) {
      if (!entry.controller && active < 3) request(key, entry)
      if (!entry.ready) continue
      if (installed) {
        invalidate()
        break
      }
      const data = entry.ready
      entry.ready = null
      try {
        entry.release = install(data.signs)
        entry.data = data
        dirty = installed = true
      } catch (error) {
        console.warn('Skipping detail cell', key, error)
      }
    }
    if (dirty) {
      const loaded = Array.from(entries.values(), (e) => e.data).filter(Boolean)
      snapshot = {
        signs: loaded.flatMap((c) => c.signs),
        hydrants: loaded.flatMap((c) => c.hydrants),
        curbs: loaded.flatMap((c) => c.curbs),
      }
      dirty = false
    }
    return snapshot
  }
}
