// node scripts/borough-hydrants.js
// NYC DEP Hydrants: https://data.cityofnewyork.us/d/5bgh-vtsn
// Extend street hydrants across all five boroughs, excluding every hydrant
// already present in city/*/hydrants.json (by unitid or by site). The city compiler
// partitions city/boroughs/hydrants.json into local cells and sectors.
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { project } from '../src/geo.js'

// The DEP dataset holds ~110k points, above the 50k SODA row cap, so fetch
// one borough at a time. boro 6 is the JFK airport campus in Queens.
const BOROS = ['1', '2', '3', '4', '5', '6']
const LIMIT = 50000

async function survey(boro) {
  const query = new URLSearchParams({
    $select: 'the_geom,unitid',
    $where: `boro='${boro}'`,
    $order: ':id',
    $limit: LIMIT,
  })
  const response = await fetch(`https://data.cityofnewyork.us/resource/5bgh-vtsn.json?${query}`, {
    signal: AbortSignal.timeout(60000),
  })
  if (!response.ok) throw Error(`boro ${boro}: ${response.status} ${response.statusText}`)
  const rows = await response.json()
  if (!Array.isArray(rows) || !rows.length || rows.length >= LIMIT)
    throw Error(`boro ${boro}: empty or truncated survey`)
  return rows
}

const round = (v) => Math.round(v * 100) / 100
function point(pair) {
  if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isFinite))
    throw Error('Invalid survey point')
  const p = project(...pair)
  if (!Number.isFinite(p.x + p.z)) throw Error('Invalid projected coordinates')
  return p
}

// Existing city/*/hydrants.json files own Manhattan, Bushwick, Ridgewood and
// Harlem-north. Exclude by unitid and by rounded site so the compiler's
// duplicate-id and duplicate-site checks both stay clean.
export function existingHydrants(root = '.') {
  const ids = new Set(),
    sites = new Set()
  const dir = join(root, 'city')
  for (const area of readdirSync(dir).sort()) {
    if (area === 'boroughs') continue
    const path = join(dir, area, 'hydrants.json')
    if (!existsSync(path)) continue
    for (const [x, z, id] of JSON.parse(readFileSync(path, 'utf8'))) {
      ids.add(id)
      sites.add(`${x},${z}`)
    }
  }
  return { ids, sites }
}

export function boroughHydrants(rows, existing) {
  const byId = new Map(),
    sites = new Set()
  for (const { the_geom, unitid } of rows) {
    if (the_geom?.type !== 'Point' || typeof unitid !== 'string' || !unitid.trim())
      throw Error('Invalid DEP hydrant')
    const { x, z } = point(the_geom.coordinates)
    const p = [round(x), round(z), unitid]
    if (existing.ids.has(unitid) || existing.sites.has(`${p[0]},${p[1]}`)) continue
    const key = `${p[0]},${p[1]}`
    const prior = byId.get(unitid)
    if (prior && p[0] === prior[0] && p[1] === prior[1]) continue
    if (prior || sites.has(key)) throw Error(`Conflicting DEP hydrant ${unitid}`)
    byId.set(unitid, p)
    sites.add(key)
  }
  return [...byId.values()].sort(
    ([x, z, id], [a, b, other]) => x - a || z - b || (id < other ? -1 : id > other ? 1 : 0),
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const existing = existingHydrants()
  // Sequential requests: one borough at a time.
  const rows = []
  for (const boro of BOROS) rows.push(...(await survey(boro)))
  const hydrants = boroughHydrants(rows, existing)
  if (!hydrants.length) throw Error('No new hydrants; check the survey')
  mkdirSync('city/boroughs', { recursive: true })
  writeFileSync('city/boroughs/hydrants.json', JSON.stringify(hydrants) + '\n')
  console.log(
    `boroughs: ${hydrants.length} hydrants (${rows.length} surveyed, ${existing.ids.size} existing)`,
  )
}
