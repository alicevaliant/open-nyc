// node scripts/borough-trees.js [forestry-snapshot.json.gz]
// NYC Parks Forestry Tree Points: https://data.cityofnewyork.us/d/hn5i-inap
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { gunzipSync, gzipSync } from 'node:zlib'
import { districtAt } from '../src/district-areas.js'
import { ORIGIN, TILE } from '../src/geo.js'
import { surface } from '../src/greens.js'
import local from '../src/local-tiles.json' with { type: 'json' }
import { manhattan } from '../src/manhattan-region.js'
import neighborhoods from '../src/neighborhoods.json' with { type: 'json' }
import { replanted } from '../src/park-sites.js'
import { uptown } from '../src/uptown.js'
import { fitTrees } from './uptown-trees.js'

const source = 'https://data.cityofnewyork.us/resource/hn5i-inap.json?'
const live = "tpstructure='Full' and tpcondition!='Dead' and location is not null"
const limit = 50000

async function query(params) {
  const url = source + new URLSearchParams(params)
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(45000) })
    if (res.ok) return res.json()
    if (attempt === 2 || (res.status !== 429 && res.status < 500))
      throw Error(`NYC Forestry: ${res.status} ${res.statusText}`)
    await delay(2000 * 2 ** attempt)
  }
}

// One request at a time. Advance by object ID, not offsets into a live table.
// A snapshot lets ground fitting run again without hitting Open Data.
export async function inventory(snapshot) {
  if (snapshot && existsSync(snapshot)) return JSON.parse(gunzipSync(readFileSync(snapshot)))
  const total = await query({ $select: 'count(*)', $where: live })
  const count = Number(total[0]?.count)
  if (!Number.isSafeInteger(count) || count < 1 || count > 1500000)
    throw Error('Unexpected Forestry size')
  const rows = []
  let after = 0
  while (rows.length < count) {
    const batch = await query({
      $select: 'location,dbh,objectid',
      $where: `${live} and objectid > ${after}`,
      $order: 'objectid',
      $limit: limit,
    })
    if (!Array.isArray(batch) || batch.length !== Math.min(limit, count - rows.length))
      throw Error('Invalid Forestry page')
    for (const row of batch) {
      const id = Number(row.objectid)
      if (!Number.isSafeInteger(id) || id <= after) throw Error('Unordered Forestry points')
      after = id
      rows.push(row)
    }
  }
  if (snapshot) writeFileSync(snapshot, gzipSync(JSON.stringify(rows)), { flag: 'wx' })
  return rows
}

const records = new URL('../public/records/', import.meta.url)
const bundled = new Set(local)
const districts = Object.values(neighborhoods)

export function boroughTrees(rows) {
  // Keep the existing inventories and a 2.5 m gap along their boundaries.
  // Neighborhood points use [x,z,y,h]; tile inventories use [x,y,z,h].
  const prior = districts.flatMap(({ plants }) => plants)
  for (const name of ['trees', 'southern-trees', 'district-trees']) {
    const data = JSON.parse(gunzipSync(readFileSync(new URL(`${name}.gz`, records))))
    for (const trees of Object.values(data)) for (const [x, , z] of trees) prior.push([x, z])
  }
  const strips = Map.groupBy(prior, ([, z]) => Math.floor(z / 2.5))
  // A single fit preserves road clearance and minimum spacing across seams.
  // fitTrees also rejects the separate Central Park terrain and canopy.
  const tiles = fitTrees(rows, (x, z) => {
    const key = `${ORIGIN[0] + Math.floor(x / TILE)},${ORIGIN[1] + Math.floor(z / TILE)}`
    if (!bundled.has(key) || uptown(x, z) || manhattan(x, z) || districtAt(x, z) || replanted(x, z))
      return false
    if (districts.some((d) => Math.hypot(x - d.x, z - d.z) <= d.radius)) return false
    const strip = Math.floor(z / 2.5)
    for (let i = strip - 1; i <= strip + 1; i++)
      if (strips.get(i)?.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 6.25)) return false
    return true
  })
  // The base fitter excludes pitches and tracks; leave the mapped playground
  // surface clear too, since playYards adds its equipment after the base map.
  const yard = surface('landuse', { class: 'playground' }).y
  for (const [key, trees] of Object.entries(tiles)) {
    tiles[key] = trees.filter(([, y]) => y !== yard)
    if (!tiles[key].length) delete tiles[key]
  }
  return tiles
}

// The fitter returns points ordered west to east. Sample the middle of each
// equal-count interval so a dense tile doesn't lose its entire eastern side.
export function disperse(trees) {
  const cap = 2600
  if (trees.length <= cap) return trees
  return Array.from({ length: cap }, (_, i) => trees[Math.floor(((i + 0.5) * trees.length) / cap)])
}

if (import.meta.main) {
  const rows = await inventory(process.argv[2])
  const tiles = boroughTrees(rows)
  const keys = Object.keys(tiles).sort()
  if (!keys.length) throw Error('No trees fit the bundled tiles')
  mkdirSync(new URL('canopy/', records), { recursive: true })
  let count = 0
  for (const key of keys) {
    const points = disperse(tiles[key])
    const file = new URL(`canopy/${key.replace(',', '-')}.gz`, records)
    writeFileSync(file, gzipSync(JSON.stringify(points), { level: 9 }))
    count += points.length
  }
  const manifest = new URL('../src/canopy-tiles.json', import.meta.url)
  writeFileSync(manifest, JSON.stringify(keys, null, 2) + '\n')
  console.log(rows.length, 'Forestry points;', count, 'trees in', keys.length, 'tiles')
}
