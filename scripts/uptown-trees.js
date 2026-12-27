// node scripts/uptown-trees.js
// NYC Parks, Forestry Tree Points: https://data.cityofnewyork.us/d/hn5i-inap
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { clamp, ORIGIN, project, TILE } from '../src/geo.js'
import { parkIndex } from '../src/relief.js'
import { indexSurface } from '../src/surfaces.js'
import { buildLayers, decode } from '../src/tiles.js'
import { surface } from '../src/greens.js'
import { shellFor } from '../src/inventory.js'
import { reserved, uptown } from '../src/uptown.js'

async function inventory() {
  const limit = 90000
  const query = new URLSearchParams({
    $select: 'location,dbh,objectid',
    $where:
      "tpstructure='Full' and within_box(location,40.821,-73.996,40.757,-73.926) and tpcondition!='Dead'",
    $order: 'objectid',
    $limit: limit,
  })
  const response = await fetch('https://data.cityofnewyork.us/resource/hn5i-inap.json?' + query)
  if (!response.ok) throw Error(`NYC Forestry: ${response.status} ${response.statusText}`)
  const rows = await response.json()
  if (rows.length >= limit) throw Error('Forestry query reached its limit; split the bounding box')
  return rows
}

const asset = (name) => new URL(`../public/${name}.gz`, import.meta.url)
const round = (n) => Math.round(n * 100) / 100
function candidates(rows, include) {
  const points = []
  for (const { location, dbh } of rows) {
    if (
      location?.type !== 'Point' ||
      !Array.isArray(location.coordinates) ||
      location.coordinates.length !== 2 ||
      !location.coordinates.every(Number.isFinite)
    )
      throw Error('Expected a Forestry tree point')
    const p = project(...location.coordinates)
    const x = round(p.x),
      z = round(p.z)
    if (!include(x, z) || parkIndex(x, z) >= 0) continue
    const key = `${ORIGIN[0] + Math.floor(x / TILE)},${ORIGIN[1] + Math.floor(z / TILE)}`
    // Same silhouette estimate as scripts/neighborhoods.js, not a surveyed height.
    const height = Math.round(clamp(4 + 2.25 * Math.sqrt(dbh > 0 ? dbh : 5), 6, 21))
    points.push({ x, z, key, height })
  }
  return points
}

function nearCurb(x, z, roads) {
  for (let i = 0; i < roads.length; i += 6) {
    const a = roads[i],
      b = roads[i + 1],
      u = roads[i + 2] - a,
      v = roads[i + 3] - b
    const t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1)
    if ((x - a - t * u) ** 2 + (z - b - t * v) ** 2 < (roads[i + 4] + 0.6) ** 2) return true
  }
  return false
}

const sports = ['pitch', 'track'].map((type) => surface('landuse', { class: type }).y)
function fitTile(key, points, lots) {
  const [tx, ty] = key.split(',').map(Number)
  const x0 = (tx - ORIGIN[0]) * TILE,
    z0 = (ty - ORIGIN[1]) * TILE
  const bytes = gunzipSync(readFileSync(asset(`harbor/14-${tx}-${ty}`)))
  const batches = buildLayers(decode(bytes), tx, ty, () => null, undefined, undefined, {
    lots,
    replacement: shellFor(key),
  })
  const { roads } = batches[0]
  const surfaces = batches.map(({ position, index }) => indexSurface(position, index))
  // Centerlines omit highways, service drives and lots. Check both drivable
  // materials (4, -1), not walking paths at the same elevation on sidewalks.
  const asphalt = batches.map(({ position, index, detail }) =>
    indexSurface(
      position,
      index.filter((i) => detail[i * 3 + 2] === 4 || detail[i * 3 + 2] === -1),
    ),
  )
  const elevation = (x, z) => surfaces.reduce((h, sample) => sample(x, z, h), -2)
  const blocked = (x, z) => elevation(x, z) > -0.6 || asphalt.some((sample) => sample(x, z) > -Infinity)
  for (const p of points) {
    const { x, z } = p
    // Road centerlines are clipped to the owning tile; test both sides of a
    // seam up to the widest half street (8 m) plus the 60 cm curb clearance.
    if (x < x0 - 9 || x > x0 + TILE + 9 || z < z0 - 9 || z > z0 + TILE + 9) continue
    if (nearCurb(x, z, roads)) p.blocked = true
    if (p.key !== key || p.blocked) continue
    // A 21 m tree has a trunk radius of 38 cm. Leave room even on diagonals.
    if (
      blocked(x, z) ||
      blocked(x - 0.55, z) ||
      blocked(x + 0.55, z) ||
      blocked(x, z - 0.55) ||
      blocked(x, z + 0.55)
    )
      continue
    const y = round(elevation(x, z))
    if (!sports.includes(y)) p.y = y
  }
}

export function fitTrees(rows, include = (x, z) => uptown(x, z) && !reserved(x, z)) {
  const points = candidates(rows, include)
  const parking = JSON.parse(gunzipSync(readFileSync(asset('records/parking'))))
  for (const key of new Set(points.map((p) => p.key))) fitTile(key, points, parking[key])
  // Check 2.5 m spacing across tile seams, scanning only the last strip of x.
  const placed = [],
    tiles = {}
  for (const { x, y, z, key, height, blocked } of points.sort((a, b) => a.x - b.x)) {
    if (blocked || y === undefined || blockedNear(x, z)) continue
    const tree = [x, y, z, height]
    placed.push(tree)
    tiles[key] ??= []
    tiles[key].push(tree)
  }
  function blockedNear(x, z) {
    for (let i = placed.length - 1; i >= 0 && x - placed[i][0] < 2.5; i--)
      if ((x - placed[i][0]) ** 2 + (z - placed[i][2]) ** 2 < 6.25) return true
    return false
  }
  return tiles
}

if (import.meta.main) {
  const rows = await inventory()
  const tiles = fitTrees(rows)
  const count = Object.values(tiles).reduce((n, tile) => n + tile.length, 0)
  if (!count) throw Error('No trees fit the area')
  writeFileSync(asset('records/trees'), gzipSync(JSON.stringify(tiles), { level: 9 }))
  console.log(rows.length, 'Forestry points;', count, 'trees in', Object.keys(tiles).length, 'tiles')
}
