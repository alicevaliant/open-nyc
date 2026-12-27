import keys from './bin-tiles.json' with { type: 'json' }
import { ORIGIN, TILE } from './geo.js'

// scripts/borough_records.py writes the manifest alongside the local shards.
const tiles = new Set(keys)
const capacity = 8
const parallelism = 4

// The snapshot and each shard are sorted by BIN. A wall tap needs no second index.
export function findBin(index, bin) {
  const rows = index?.rows
  let lo = 0,
    hi = rows?.length || 0
  while (lo < hi) {
    const i = (lo + hi) >>> 1
    if (rows[i][0] === bin) return rows[i]
    if (rows[i][0] < bin) lo = i + 1
    else hi = i
  }
  return null
}

export function boroughRecords(load) {
  const ready = new Map(),
    pending = new Map(),
    queue = []
  let active = 0

  function touch(key, index) {
    ready.delete(key)
    ready.set(key, index)
    if (ready.size > capacity) ready.delete(ready.keys().next().value)
    return index
  }

  async function read(key) {
    // Rapid atlas pans can outpace the network. Hand the slot directly to
    // the next waiter, keeping requests coalesced even while queued.
    if (active === parallelism) await new Promise((resolve) => queue.push(resolve))
    else active++
    try {
      return touch(key, await load(`bins/${key.replace(',', '-')}`))
    } catch {
      return null // Keep the original records usable; let a later visit retry.
    } finally {
      if (queue.length) queue.shift()()
      else active--
    }
  }

  function tile(x, y) {
    const key = `${x},${y}`
    if (!tiles.has(key)) return null
    if (ready.has(key)) return touch(key, ready.get(key))
    if (!pending.has(key))
      pending.set(
        key,
        read(key).finally(() => pending.delete(key)),
      )
    return pending.get(key)
  }

  // A footprint crossing a seam is stored on both sides. A point requires
  // just one shard, the 256 m atlas window at most four.
  function nearby(x, z, radius = 0) {
    if (![x, z, radius].every(Number.isFinite)) return []
    const found = []
    for (let i = Math.floor((x - radius) / TILE); i <= Math.floor((x + radius) / TILE); i++)
      for (let j = Math.floor((z - radius) / TILE); j <= Math.floor((z + radius) / TILE); j++)
        found.push(tile(i + ORIGIN[0], j + ORIGIN[1]))
    return found
  }

  function cachedBin(bin) {
    for (const [key, index] of ready) {
      const row = findBin(index, bin)
      if (row) {
        touch(key, index)
        return row
      }
    }
    return null
  }

  return { tile, nearby, cachedBin }
}
