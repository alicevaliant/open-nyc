// node scripts/parking.js — NYC OTI, NYC Planimetric Database: Parking Lot
// https://data.cityofnewyork.us/d/7cgt-uhhz (surface outlines, not garage addresses)
import { readdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { clamp, ORIGIN, project, TILE } from '../src/geo.js'

const source = 'https://data.cityofnewyork.us/resource/7cgt-uhhz.json?'
const target = new URL('../public/records/parking.gz', import.meta.url)

async function query(params) {
  const response = await fetch(source + new URLSearchParams(params), {
    signal: AbortSignal.timeout(120_000),
  })
  if (!response.ok) throw Error(`NYC OTI: ${response.status} ${response.statusText}`)
  return response.json()
}

// Douglas–Peucker on a closed ring. Keep the start of each accepted segment,
// leaving the ring open. Allow a centimetre for rounding within the 10 cm budget.
function simplify(points, start, end, out) {
  const [x, z] = points[start]
  const dx = points[end][0] - x,
    dz = points[end][1] - z
  const d2 = dx * dx + dz * dz
  let max = 0.09,
    split = -1
  for (let i = start + 1; i < end; i++) {
    const u = points[i][0] - x,
      v = points[i][1] - z
    const t = d2 ? clamp((u * dx + v * dz) / d2, 0, 1) : 0
    const d = Math.hypot(u - t * dx, v - t * dz)
    if (d > max) {
      max = d
      split = i
    }
  }
  if (split === -1) out.push(points[start])
  else {
    simplify(points, start, split, out)
    simplify(points, split, end, out)
  }
}

function outline(ring) {
  const points = ring.map(([lon, lat]) => {
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) throw Error('Invalid parking point')
    const { x, z } = project(lon, lat)
    return [Math.round(x * 100) / 100, Math.round(z * 100) / 100]
  })
  if (points.length < 4 || points[0][0] !== points.at(-1)[0] || points[0][1] !== points.at(-1)[1])
    throw Error('Expected closed parking ring')
  const out = []
  simplify(points, 0, points.length - 1, out)
  return out
}

function owner(outer) {
  const [x, z] = ORIGIN.map((origin, i) => {
    const axis = outer.map((point) => point[i])
    return origin + Math.floor((Math.min(...axis) + Math.max(...axis)) / (2 * TILE))
  })
  return `${x},${z}`
}

export function parkingTiles(rows, expected, tiles) {
  // OTI source_id can be zero for many lots. Use unique Socrata row IDs instead.
  const ids = new Set(rows.map((row) => row[':id']).filter(Boolean))
  if (!expected || rows.length !== expected || ids.size !== expected)
    throw Error(`Incomplete parking data: expected ${expected} distinct rows, received ${rows.length}`)
  const result = {}
  for (const { the_geom: geometry } of rows) {
    if (geometry?.type !== 'MultiPolygon' || !geometry.coordinates.length)
      throw Error('Expected OTI parking polygons')
    for (const polygon of geometry.coordinates) {
      const outer = outline(polygon[0])
      const key = owner(outer)
      if (!tiles.has(key)) continue
      const rings = [outer, ...polygon.slice(1).map(outline)]
      if (rings.some((r) => r.length < 3)) throw Error(`Collapsed parking ring in ${key}`)
      result[key] ??= []
      result[key].push(rings)
    }
  }
  return result
}

async function main() {
  const harbor = readdirSync(new URL('../public/harbor/', import.meta.url))
  const tiles = new Set(
    harbor.filter((name) => name.startsWith('14-')).map((name) => name.slice(3, -3).replace('-', ',')),
  )
  const [[{ count }], rows] = await Promise.all([
    query({ $select: 'count(*)' }),
    query({ $select: ':id,the_geom', $order: ':id', $limit: 50000 }),
  ])
  const lots = parkingTiles(rows, Number(count), tiles)
  if (!Object.keys(lots).length) throw Error('No parking lots in bundled tiles')
  const bytes = gzipSync(JSON.stringify(lots), { level: 9 })
  writeFileSync(target, bytes)
  console.log(
    `${rows.length} source rows, ${Object.values(lots).flat().length} lots, ${Object.keys(lots).length} tiles, ${bytes.length} bytes`,
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
