// node scripts/district-trees.js
// NYC Parks Forestry Tree Points: https://data.cityofnewyork.us/d/hn5i-inap
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { districtAt } from '../src/district-areas.js'
import neighborhoods from '../src/neighborhoods.json' with { type: 'json' }
import { uptown } from '../src/uptown.js'
import { fitTrees } from './uptown-trees.js'

export async function inventory() {
  const limit = 90000
  // Bushwick + Ridgewood, then Harlem. Clip to the NTA edges after projection.
  const query = new URLSearchParams({
    $select: 'location,dbh,objectid',
    $where: `tpstructure='Full' and tpcondition!='Dead' and (
      within_box(location,40.715,-73.943,40.679,-73.885) or
      within_box(location,40.837,-73.972,40.782,-73.926))`,
    $order: 'objectid',
    $limit: limit,
  })
  const res = await fetch('https://data.cityofnewyork.us/resource/hn5i-inap.json?' + query, {
    signal: AbortSignal.timeout(45000),
  })
  if (!res.ok) throw Error(`NYC Forestry: ${res.status} ${res.statusText}`)
  const rows = await res.json()
  if (!Array.isArray(rows) || !rows.length || rows.length >= limit)
    throw Error('Empty or truncated Forestry survey')
  return rows
}

const asset = (name) => new URL(`../public/records/${name}.gz`, import.meta.url)

export function districtTrees(rows) {
  // Keep both surveys intact and leave 2.5 m across their edges. Broadway
  // stores [x,z,y,height], whereas tile inventories store [x,y,z,height].
  const broadway = neighborhoods.broadway
  const trees = JSON.parse(gunzipSync(readFileSync(asset('trees'))))
  const prior = Object.values(trees)
    .flat()
    .map(([x, , z]) => [x, z])
  const strips = Map.groupBy(prior.concat(broadway.plants), ([, z]) => Math.floor(z / 2.5))
  return fitTrees(rows, (x, z) => {
    if (!districtAt(x, z) || uptown(x, z)) return false
    if (Math.hypot(x - broadway.x, z - broadway.z) <= broadway.radius) return false
    const strip = Math.floor(z / 2.5)
    for (let i = strip - 1; i <= strip + 1; i++)
      if (strips.get(i)?.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 6.25)) return false
    return true
  })
}

if (import.meta.main) {
  const rows = await inventory()
  const tiles = districtTrees(rows)
  const trees = Object.values(tiles).flat()
  const areas = Map.groupBy(trees, ([x, , z]) => districtAt(x, z))
  for (const area of ['bushwick', 'ridgewood', 'harlem']) {
    if (!areas.has(area)) throw Error(`No trees fit ${area}`)
    console.log(area, areas.get(area).length)
  }
  writeFileSync(asset('district-trees'), gzipSync(JSON.stringify(tiles), { level: 9 }))
  console.log(
    rows.length,
    'Forestry points;',
    trees.length,
    'trees in',
    Object.keys(tiles).length,
    'tiles',
  )
}
