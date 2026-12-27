// node scripts/southern-trees.js
// NYC Parks Forestry Tree Points: https://data.cityofnewyork.us/d/hn5i-inap
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import districts from '../src/neighborhoods.json' with { type: 'json' }
import { manhattan, villageDisk } from '../src/manhattan-region.js'
import { fitTrees } from './uptown-trees.js'

async function inventory() {
  const limit = 90000
  // Step the query east with the island; clip in projected metres after rounding.
  const query = new URLSearchParams({
    $select: 'location,dbh,objectid',
    $where: `tpstructure='Full' and tpcondition!='Dead' and (
      within_box(location,40.736,-74.026,40.698,-73.965) or
      within_box(location,40.759,-74.019,40.735,-73.954) or
      within_box(location,40.777,-74.012,40.758,-73.943))`,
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

export function southernTrees(rows) {
  // Preserve 2.5 m trunk spacing across the Village disk and 59th Street
  // boundaries. Village points store z second, tile inventories store it third.
  const uptown = JSON.parse(gunzipSync(readFileSync(asset('trees'))))
  const prior = Object.values(uptown)
    .flat()
    .map(([x, , z]) => [x, z])
  const strips = Map.groupBy(prior.concat(districts.village.plants), ([, z]) => Math.floor(z / 2.5))
  return fitTrees(rows, (x, z) => {
    if (!manhattan(x, z) || villageDisk(x, z)) return false
    const strip = Math.floor(z / 2.5)
    for (let i = strip - 1; i <= strip + 1; i++)
      if (strips.get(i)?.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 6.25)) return false
    return true
  })
}

if (import.meta.main) {
  const rows = await inventory()
  const tiles = southernTrees(rows)
  const trees = Object.values(tiles).flat()
  const areas = Map.groupBy(trees, ([x, , z]) => manhattan(x, z))
  for (const area of ['midtown', 'downtown']) {
    if (!areas.has(area)) throw Error(`No trees fit ${area}`)
    console.log(area, areas.get(area).length)
  }
  writeFileSync(asset('southern-trees'), gzipSync(JSON.stringify(tiles), { level: 9 }))
  console.log(
    rows.length,
    'Forestry points;',
    trees.length,
    'trees in',
    Object.keys(tiles).length,
    'tiles',
  )
}
