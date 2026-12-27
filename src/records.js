import { TILE as meters, project } from './geo.js'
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
let cachedBase, pending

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

function inside(row, x, y) {
  let odd = false
  for (let i = FIRST, j = row.length - 2; i < row.length; j = i, i += 2) {
    const a = row[i + 1],
      b = row[j + 1]
    if (a > y !== b > y && x < row[i] + ((row[j] - row[i]) * (y - a)) / (b - a)) odd = !odd
  }
  return odd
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
function match(cells, rings, scale, x0, y0) {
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
  const counts = new Map()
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
      const candidates = cells.get(key(Math.floor(u / CELL), Math.floor(v / CELL)))
      if (!candidates) continue
      for (const row of candidates) {
        if (inside(row, u, v)) counts.set(row, (counts.get(row) || 0) + 1)
      }
    }
  }
  if (samples < 4) return null
  let winner
  for (const [row, count] of counts) {
    if (count < samples * 0.6) continue
    if (winner) return null // Ambiguous overlapping city outlines.
    winner = row
  }
  return winner ? record(winner) : null
}

async function getIndex(base) {
  if (!pending || cachedBase !== base) {
    cachedBase = base
    pending = index(base).catch(() => null) // Missing supplements must not break the basemap.
  }
  return pending
}

// The snapshot is sorted by unique BIN. A wall tap needs no second index.
export async function buildingRecord(base, bin) {
  if (!validBin(bin)) return null
  const { rows } = (await getIndex(base)) || {}
  let lo = 0,
    hi = rows?.length || 0
  while (lo < hi) {
    const i = (lo + hi) >>> 1
    if (rows[i][0] === bin) return record(rows[i])
    if (rows[i][0] < bin) lo = i + 1
    else hi = i
  }
  return null
}

export async function localRecord(base, lon, lat) {
  const { cells } = (await getIndex(base)) || {}
  return recordAt(cells, project(lon, lat))
}

export function recordAt(cells, p) {
  const x = (p.x * TILE) / meters,
    y = (p.z * TILE) / meters
  const rows = cells?.get(key(Math.floor(x / CELL), Math.floor(y / CELL))) || []
  const matches = rows.filter((row) => inside(row, x, y))
  return matches.length === 1 ? record(matches[0]) : null
}

export async function loadRecords(base, x, y) {
  if (x < 4811 || x > 4838 || y < 6145 || y > 6176) return empty
  const { cells } = (await getIndex(base)) || {}
  if (!cells) return empty
  return tileMatcher(cells, x, y)
}
export function tileMatcher(cells, x, y) {
  return (feature, rings) => {
    if (!rings) {
      // OpenMapTiles often groups independent buildings of the same height.
      const polygons = classifyRings(feature.loadGeometry())
      if (polygons.length !== 1) return null
      rings = polygons[0]
    }
    return match(cells, rings, TILE / feature.extent, (x - 4824) * TILE, (y - 6160) * TILE)
  }
}

// Read only the index buckets touching the atlas window. A large footprint can
// cross many buckets; emit its exterior once, in the viewer's local metres.
export async function blockRecords(base, x, z, radius = 128) {
  const { cells } = (await getIndex(base)) || {}
  if (!cells) return []
  const bucket = (m) => Math.floor((m * TILE) / meters / CELL)
  const unique = new Set()
  for (let i = bucket(x - radius); i <= bucket(x + radius); i++)
    for (let j = bucket(z - radius); j <= bucket(z + radius); j++) {
      for (const row of cells.get(key(i, j)) || []) unique.add(row)
    }
  const out = []
  for (const row of unique) {
    const ring = []
    for (let i = FIRST; i < row.length; i += 2)
      ring.push({ x: (row[i] * meters) / TILE, z: (row[i + 1] * meters) / TILE })
    out.push({ ...record(row), ring })
  }
  return out
}
