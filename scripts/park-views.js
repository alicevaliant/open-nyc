// Run node scripts/park-views.js after scripts/parks-index.py. Camera targets
// for NYC Parks Properties (https://data.cityofnewyork.us/d/enfh-gkve), not
// entrances: an interior point can still be on water or inaccessible land.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { clamp } from '../src/geo.js'

// Opposite winding subtracts holes. Keep the first component on a tie.
function area(polygon) {
  let sum = 0
  for (const r of polygon)
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      sum += (r[j] - r[i]) * (r[j + 1] + r[i + 1])
  return Math.abs(sum) / 2
}

function clearance(polygon, x, z) {
  let nearest = Infinity,
    inside = false
  for (const r of polygon) {
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const dx = r[i] - r[j],
        dz = r[i + 1] - r[j + 1]
      const u = x - r[j],
        v = z - r[j + 1]
      if (r[i + 1] > z !== r[j + 1] > z && u < (dx * v) / dz) inside = !inside
      const t = clamp((dx * u + dz * v) / (dx * dx + dz * dz), 0, 1)
      nearest = Math.min(nearest, (u - t * dx) ** 2 + (v - t * dz) ** 2)
    }
  }
  return (inside ? 1 : -1) * Math.sqrt(nearest)
}

function target(id, polygon) {
  const ring = polygon[0]
  const xs = ring.filter((_, i) => !(i % 2)),
    zs = ring.filter((_, i) => i % 2)
  const west = Math.min(...xs),
    east = Math.max(...xs),
    north = Math.min(...zs),
    south = Math.max(...zs)
  let half = Math.max(east - west, south - north) / 2
  let level = [[(west + east) / 2, (north + south) / 2]]
  let best = 0,
    point
  // Clearance can increase by at most the distance to a corner. Only
  // subdivide where a gain over max(2%, 1 mm) is still possible. Favor
  // earlier (more central) samples over <1% improvements on long strips.
  while (level.length) {
    const next = []
    for (const [x, z] of level) {
      const d = clearance(polygon, x, z)
      if (!Number.isFinite(d)) throw Error(`Invalid boundary in ${id}`)
      if (d > best * 1.01) {
        best = d
        point = [x, z]
      }
      if (d + half * Math.SQRT2 <= best + Math.max(0.001, best * 0.02)) continue
      const h = half / 2
      next.push([x - h, z - h], [x + h, z - h], [x - h, z + h], [x + h, z + h])
    }
    level = next
    half /= 2
  }
  if (!point) throw Error(`No interior target for ${id}`)
  // Retain more digits on narrow strips; check the actual serialized point.
  const [x, z] = point.map((v) => +v.toFixed(best < 0.5 ? 3 : 2))
  if (!(clearance(polygon, x, z) > 0)) throw Error(`Rounded target outside ${id}`)
  const radius = Math.max(...xs.map((u, i) => Math.hypot(u - x, zs[i] - z)))
  return [x, z, Math.ceil(radius * 100) / 100]
}

// parks-index.py emits rows in GIS property ID order. Acres describe the
// whole property; the enclosing radius (meters) covers just the chosen part.
export function parkViews(records) {
  return records.map(([id, name, type, polygons, acres]) => {
    let largest,
      maxArea = 0
    for (const polygon of polygons) {
      const size = area(polygon)
      if (size > maxArea) {
        maxArea = size
        largest = polygon
      }
    }
    if (!largest) throw Error(`Missing park area for ${id}`)
    return [id, name, type, ...target(id, largest), acres]
  })
}

if (import.meta.main) {
  const records = JSON.parse(gunzipSync(readFileSync('public/records/parks.gz')))
  const data = JSON.stringify(parkViews(records)) + '\n'
  writeFileSync('src/park-views.json', data)
  console.log(`${records.length} park targets, ${Buffer.byteLength(data)} bytes`)
}
