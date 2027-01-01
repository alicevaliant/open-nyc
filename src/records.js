import { ORIGIN, TILE as meters, project } from './geo.js'
import { boroughRecords, findBin } from './borough-records.js'
import { validBin } from './roofs.js'
import { classifyRings } from '@mapbox/vector-tile'

// NYC Building Footprints, AddressPoint and PLUTO. See scripts/records.py.
// Each row starts with seven attributes, followed by delta-coded x,y pairs in
// z14 units, 4096 per tile, relative to 4824/6160. Only the exterior is stored.
const FIRST = 7
const TILE = 4096
const CELL = 64
const key = (x, y) => y * 4096 + x
const empty = () => null
let cached

async function index(base) {
  const [rows, extra] = await Promise.all([
    readRows(base, 'nyc'),
    readRows(base, 'districts').catch(() => []),
  ])
  // buildingRecord uses binary search. Sort before in-place expansion.
  return footprintIndex(extra.length ? rows.concat(extra).sort((a, b) => a[0] - b[0]) : rows)
}
async function readRows(base, name) {
  const res = await fetch(new URL(`records/${name}.gz`, base), { signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw Error(`City records: ${res.status}`)
  const bytes = new Uint8Array(await res.arrayBuffer())
  const stream = new Blob([bytes]).stream()
  const rows = await new Response(
    bytes[0] === 31 && bytes[1] === 139 ? stream.pipeThrough(new DecompressionStream('gzip')) : stream,
  ).json()
  return rows
}

// Expand delta-encoded outlines in place, also used by the offline shop fitter.
export function footprintIndex(rows) {
  const cells = new Map()
  for (const row of rows) {
    let x = 0,
      y = 0
    let left = Infinity,
      top = Infinity,
      right = -Infinity,
      bottom = -Infinity
    for (let i = FIRST; i < row.length; i += 2) {
      x += row[i]
      y += row[i + 1]
      row[i] = x
      row[i + 1] = y
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x)
      bottom = Math.max(bottom, y)
    }
    for (let u = Math.floor(left / CELL); u <= Math.floor(right / CELL); u++) {
      for (let v = Math.floor(top / CELL); v <= Math.floor(bottom / CELL); v++) {
        const id = key(u, v)
        if (!cells.has(id)) cells.set(id, [])
        cells.get(id).push(row)
      }
    }
  }
  return { cells, rows }
}

// Offline inverse of the lookup below. Keep original encoded rows while
// indexing copies. The extra cell includes the 64-unit vector tile gutter on
// both sides, even when a sample falls exactly on the far bucket boundary.
export function tileRows(rows) {
  const encoded = new Map(rows.map((row) => [row.slice(), row]))
  const { cells } = footprintIndex([...encoded.keys()])
  return (x, y) => {
    const left = (x - ORIGIN[0]) * (TILE / CELL)
    const top = (y - ORIGIN[1]) * (TILE / CELL)
    const found = new Set()
    for (let j = top - 1; j <= top + TILE / CELL + 1; j++)
      for (let i = left - 1; i <= left + TILE / CELL + 1; i++) {
        const bucket = cells.get(key(i, j))
        if (bucket) for (const row of bucket) found.add(encoded.get(row))
      }
    return [...found].sort((a, b) => a[0] - b[0])
  }
}

function inside(row, x, y) {
  let odd = false
  for (let i = FIRST, j = row.length - 2; i < row.length; j = i, i += 2) {
    const a = row[i + 1],
      b = row[j + 1]
    if (a > y !== b > y && x < row[i] + ((row[j] - row[i]) * (y - a)) / (b - a)) odd = !odd
  }
  return odd
}

// Expand outlines only on explicit inspection, never per feature in a tile.
function footprint(row) {
  const ring = []
  for (let i = FIRST; i < row.length; i += 2)
    ring.push({ x: (row[i] * meters) / TILE, z: (row[i + 1] * meters) / TILE })
  return { ...record(row), ring }
}

function record([bin, bbl, year, dm, floors, address, name]) {
  return {
    bin: validBin(bin) ? bin : undefined,
    bbl: bbl || undefined,
    year: year || undefined,
    height: dm > 0 ? dm / 10 : undefined,
    floors: floors || undefined,
    address: address || undefined,
    name: name || undefined,
  }
}

// Match the occupied part of the OSM feature rather than its bbox center.
// A setback or tower may be much smaller than the city's ground footprint.
function match(layers, rings, scale, x0, y0) {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity
  for (const { x, y } of rings[0]) {
    left = Math.min(left, x)
    top = Math.min(top, y)
    right = Math.max(right, x)
    bottom = Math.max(bottom, y)
  }
  // Sample once, keeping the original extracts ahead of supplemental
  // outlines. Two strong matches in the same layer remain ambiguous.
  const counts = layers.map(() => new Map())
  let samples = 0
  for (let i = 0; i < 7; i++) {
    const y = top + ((i + 0.5) * (bottom - top)) / 7
    const intersections = []
    for (const ring of rings) {
      for (let j = 1; j < ring.length; j++) {
        const a = ring[j - 1],
          b = ring[j]
        if (a.y > y !== b.y > y) intersections.push(a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y))
      }
    }
    if (intersections.length === 0) continue
    intersections.sort((a, b) => a - b)
    let k = 0
    for (let j = 0; j < 7; j++) {
      const x = left + ((j + 0.5) * (right - left)) / 7
      while (k < intersections.length && intersections[k] <= x) k++
      if (k % 2 === 0) continue
      samples++
      const u = x0 + x * scale,
        v = y0 + y * scale
      const id = key(Math.floor(u / CELL), Math.floor(v / CELL))
      for (let n = 0; n < layers.length; n++) {
        const candidates = layers[n].get(id)
        if (!candidates) continue
        const votes = counts[n]
        for (const row of candidates) {
          if (inside(row, u, v)) votes.set(row, (votes.get(row) || 0) + 1)
        }
      }
    }
  }
  if (samples < 4) return null
  for (const votes of counts) {
    let winner
    for (const [row, count] of votes) {
      if (count < samples * 0.6) continue
      if (winner) return null
      winner = row
    }
    if (winner) return record(winner)
  }
  return null
}

function records(base) {
  if (!cached || cached.base !== base) {
    let primary
    cached = {
      base,
      get primary() {
        return (primary ??= index(base).catch(() => null))
      },
      shards: boroughRecords(async (name) => footprintIndex(await readRows(base, name))),
    }
  }
  return cached
}

// The main thread doesn't share the tile worker's cache. Pass the wall hit
// in local metres to find a cold shard without scanning the whole city.
export async function buildingRecord(base, bin, hit) {
  if (!validBin(bin)) return null
  const { primary, shards } = records(base)
  const known = findBin(await primary, bin) || shards.cachedBin(bin)
  if (known) return footprint(known)
  if (hit) {
    for (const shard of await Promise.all(shards.nearby(hit.x, hit.z, 15))) {
      const row = findBin(shard, bin)
      if (row) return footprint(row)
    }
  }
  return null
}

export async function localRecord(base, lon, lat) {
  const p = project(lon, lat)
  const { primary, shards } = records(base)
  const [main, extra] = await Promise.all([primary, ...shards.nearby(p.x, p.z)])
  return recordAt(main?.cells, p, extra?.cells, footprint)
}

export function recordAt(cells, p, extra, describe = record) {
  const x = (p.x * TILE) / meters,
    y = (p.z * TILE) / meters
  const id = key(Math.floor(x / CELL), Math.floor(y / CELL))
  for (const layer of [cells, extra]) {
    const rows = layer?.get(id)
    if (!rows) continue
    const matches = rows.filter((row) => inside(row, x, y))
    if (matches.length) return matches.length === 1 ? describe(matches[0]) : null
  }
  return null
}

export const recordBounds = { west: 4811, east: 4838, north: 6145, south: 6176 }

export async function loadRecords(base, x, y, directory) {
  const { west, east, north, south } = recordBounds
  if (x < west || x > east || y < north || y > south) return empty
  const source = records(base)
  // Only production workers have local slices. Fall back to the full snapshot
  // on a missing asset; lookups by address, BIN and atlas always use it.
  let primary
  if (!directory) primary = source.primary
  else if (directory.has(`${x},${y}`)) {
    primary = readRows(base, `blocks/${x}-${y}`)
      .then(footprintIndex)
      .catch(() => source.primary)
  }
  const [main, extra] = await Promise.all([primary, source.shards.tile(x, y)])
  if (!main && !extra) return empty
  return tileMatcher(main?.cells, x, y, extra?.cells)
}
export function tileMatcher(cells, x, y, extra) {
  const layers = [cells, extra].filter(Boolean)
  const x0 = (x - ORIGIN[0]) * TILE,
    y0 = (y - ORIGIN[1]) * TILE
  return (feature, rings) => {
    if (!rings) {
      // OpenMapTiles often groups independent buildings of the same height.
      const polygons = classifyRings(feature.loadGeometry())
      if (polygons.length !== 1) return null
      rings = polygons[0]
    }
    return match(layers, rings, TILE / feature.extent, x0, y0)
  }
}

// Read only the index buckets touching the atlas window. A large footprint can
// cross many buckets; emit its exterior once, in the viewer's local metres.
export async function blockRecords(base, x, z, radius = 128) {
  if (![x, z, radius].every(Number.isFinite)) return []
  const { primary, shards } = records(base)
  const indexes = await Promise.all([primary, ...shards.nearby(x, z, radius)])
  const bucket = (m) => Math.floor((m * TILE) / meters / CELL)
  const unique = new Map()
  for (const index of indexes) {
    if (!index) continue
    for (let i = bucket(x - radius); i <= bucket(x + radius); i++)
      for (let j = bucket(z - radius); j <= bucket(z + radius); j++) {
        for (const row of index.cells.get(key(i, j)) || []) {
          const id = validBin(row[0]) ? row[0] : row
          if (!unique.has(id)) unique.set(id, row)
        }
      }
  }
  return Array.from(unique.values(), footprint)
}
