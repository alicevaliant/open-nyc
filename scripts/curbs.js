// node scripts/curbs.js [longitude latitude radius-metres output.json]
// NYC OTI, NYC Planimetric Database: Curbs https://data.cityofnewyork.us/d/5xvt-8cbk
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { clamp, geographic, project } from '../src/geo.js'

const round = (n) => Math.round(n * 100) / 100

// Remove redundant survey vertices along straights, retaining bends over 3 cm.
function simplify(points, start, end, out) {
  const { x, z } = points[start]
  const dx = points[end].x - x,
    dz = points[end].z - z
  const d2 = dx * dx + dz * dz
  let max = 0.03,
    split = -1
  for (let i = start + 1; i < end; i++) {
    const u = points[i].x - x,
      v = points[i].z - z
    const t = d2 ? clamp((u * dx + v * dz) / d2, 0, 1) : 0
    const d = Math.hypot(u - t * dx, v - t * dz)
    if (d > max) {
      max = d
      split = i
    }
  }
  if (split !== -1) {
    simplify(points, start, split, out)
    simplify(points, split, end, out)
    return
  }
  // Leave room for centimetre rounding at both ends of a 50 m segment.
  const steps = Math.ceil(Math.sqrt(d2) / 49.98)
  for (let i = 1; i <= steps; i++) {
    const a = round(x + (dx * i) / steps),
      b = round(z + (dz * i) / steps)
    const prev = out.at(-1)
    if (a !== prev[0] || b !== prev[1]) out.push([a, b])
  }
}

// Intersect each segment with the cell disk. Never bridge two visits to the cell.
export function curbRuns(line, center, radius) {
  const runs = []
  let points = []
  function finish() {
    if (!points.length) return
    const run = [[round(points[0].x), round(points[0].z)]]
    simplify(points, 0, points.length - 1, run)
    if (run.length > 1) runs.push(run)
    points = []
  }
  for (let i = 1; i < line.length; i++) {
    const { x, z } = line[i - 1]
    const dx = line[i].x - x,
      dz = line[i].z - z
    const d2 = dx * dx + dz * dz
    if (!d2) continue
    const u = center.x - x,
      v = center.z - z
    const mid = (u * dx + v * dz) / d2
    const chord2 = (radius - 0.01) ** 2 - (u * dz - v * dx) ** 2 / d2
    const half = Math.sqrt(Math.max(0, chord2) / d2)
    const from = Math.max(0, mid - half),
      to = Math.min(1, mid + half)
    if (from >= to) {
      finish()
      continue
    }
    if (!points.length) points.push({ x: x + dx * from, z: z + dz * from })
    points.push({ x: x + dx * to, z: z + dz * to })
    if (to < 1) finish()
  }
  finish()
  return runs
}

async function main(args) {
  const [lon, lat, radius] = args.length ? args.slice(0, 3).map(Number) : [-73.9972, 40.73082, 380]
  const output = args.length ? args[3] : 'city/village/curbs.json'
  if ((args.length && args.length !== 4) || ![lon, lat, radius].every(Number.isFinite) || radius <= 0.01)
    throw Error('Usage: node scripts/curbs.js [longitude latitude radius-metres output.json]')

  const center = project(lon, lat)
  const { lon: w, lat: n } = geographic(center.x - radius, center.z - radius)
  const { lon: e, lat: s } = geographic(center.x + radius, center.z + radius)
  const limit = 5000
  const query = new URLSearchParams({
    $select: 'the_geom',
    $where: `intersects(the_geom,'POLYGON((${w} ${s},${e} ${s},${e} ${n},${w} ${n},${w} ${s}))')`,
    $order: ':id',
    $limit: limit,
  })
  const response = await fetch('https://data.cityofnewyork.us/resource/5xvt-8cbk.json?' + query)
  if (!response.ok) throw Error(`NYC OTI: ${response.status} ${response.statusText}`)
  const rows = await response.json()
  if (rows.length >= limit) throw Error('Curb query reached its row limit; reduce the radius')
  const runs = []
  for (const { the_geom } of rows) {
    if (the_geom?.type !== 'MultiLineString') throw Error('Expected OTI curb lines')
    for (const line of the_geom.coordinates) {
      const points = line.map(([lon, lat]) => project(lon, lat))
      if (points.some(({ x, z }) => !Number.isFinite(x + z))) throw Error('Invalid curb point')
      runs.push(...curbRuns(points, center, radius))
    }
  }
  if (!runs.length) throw Error('No curbs found; check the coordinates and radius')
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, '[\n  ' + runs.map((line) => JSON.stringify(line)).join(',\n  ') + '\n]\n')
  console.log(output, runs.length)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main(process.argv.slice(2))
