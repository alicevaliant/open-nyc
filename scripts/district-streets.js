// node scripts/district-streets.js
// NYC DEP Hydrants: https://data.cityofnewyork.us/d/5bgh-vtsn
// NYC OTI Planimetric Curbs: https://data.cityofnewyork.us/d/5xvt-8cbk
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { districtAt } from '../src/district-areas.js'
import { project } from '../src/geo.js'
import { uptown } from '../src/uptown.js'
import { curbRuns } from './curbs.js'

// Download full features once per service, using padded envelopes for
// Bushwick + Ridgewood and Harlem. Clip to the NTAs in model coordinates.
const envelopes = [
  '-73.943 40.678,-73.884 40.678,-73.884 40.715,-73.943 40.715,-73.943 40.678',
  '-73.973 40.781,-73.925 40.781,-73.925 40.837,-73.973 40.837,-73.973 40.781',
]
async function survey(id, fields) {
  const limit = 50000
  const query = new URLSearchParams({
    $select: fields,
    $where: envelopes.map((polygon) => `intersects(the_geom,'POLYGON((${polygon}))')`).join(' or '),
    $order: ':id',
    $limit: limit,
  })
  const response = await fetch(`https://data.cityofnewyork.us/resource/${id}.json?${query}`, {
    signal: AbortSignal.timeout(60000),
  })
  if (!response.ok) throw Error(`${id}: ${response.status} ${response.statusText}`)
  const rows = await response.json()
  if (!Array.isArray(rows) || !rows.length || rows.length >= limit)
    throw Error(`${id}: empty or truncated survey`)
  return rows
}

// The older Broadway file only supplies frontages. The older uptown files
// already own all street detail up to and including both sides of 125th.
function owner(x, z) {
  if (uptown(x, z)) return null
  const district = districtAt(x, z)
  return district === 'harlem' ? 'harlem-north' : district
}

const round = (v) => Math.round(v * 100) / 100
function point(pair) {
  if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isFinite))
    throw Error('Invalid survey point')
  const p = project(...pair)
  if (!Number.isFinite(p.x + p.z)) throw Error('Invalid projected coordinates')
  return p
}

export function districtHydrants(rows) {
  const byId = new Map(),
    sites = new Set()
  for (const { the_geom, unitid } of rows) {
    if (the_geom?.type !== 'Point' || typeof unitid !== 'string' || !unitid.trim())
      throw Error('Invalid DEP hydrant')
    const { x, z } = point(the_geom.coordinates)
    const p = [round(x), round(z), unitid]
    if (!owner(...p)) continue
    const key = `${p[0]},${p[1]}`
    const prior = byId.get(unitid)
    if (prior && p[0] === prior[0] && p[1] === prior[1]) continue
    if (prior || sites.has(key)) throw Error(`Conflicting DEP hydrant ${unitid}`)
    byId.set(unitid, p)
    sites.add(key)
  }
  return [...byId.values()].sort(([x, z], [a, b]) => x - a || z - b)
}

// The compacted OTI segments (<=50 m) cross the outer boundary at most
// once in this survey. Mirror uptown's bisection on our side of the seam.
function cut(inside, outside) {
  const at = (t) => inside.map((v, k) => round(v + (outside[k] - v) * t))
  let low = 0,
    high = 1
  while (high - low > 0.0001) {
    const mid = (low + high) / 2
    if (owner(...at(mid))) low = mid
    else high = mid
  }
  return at(low)
}

export function districtCurbs(rows) {
  const runs = [],
    seen = new Set()
  function addPath(path) {
    let run
    for (let i = 1; i < path.length; i++) {
      let a = path[i - 1],
        b = path[i]
      const from = owner(...a),
        to = owner(...b)
      if (!from && !to) continue
      if (!from) a = cut(b, a)
      if (!to) b = cut(a, b)
      const key = [a, b].sort().join(',')
      if (seen.has(key) || (a[0] === b[0] && a[1] === b[1])) continue
      seen.add(key)
      // Only adjacent, uncut vertices share the same point object.
      if (run?.at(-1) !== a) {
        run = [a]
        runs.push(run)
      }
      run.push(b)
    }
  }
  for (const { the_geom } of rows) {
    if (the_geom?.type !== 'MultiLineString') throw Error('Expected OTI curb lines')
    for (const line of the_geom.coordinates)
      for (const path of curbRuns(line.map(point), { x: 0, z: 0 }, Infinity)) addPath(path)
  }
  return runs
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const hydrants = districtHydrants(await survey('5bgh-vtsn', 'the_geom,unitid'))
  const curbs = districtCurbs(await survey('5xvt-8cbk', 'the_geom'))
  // Don't cut a run at the Bushwick/Ridgewood seam: the compiler streams
  // by segment midpoint, independently of which file owns the run.
  const points = Map.groupBy(hydrants, (p) => owner(...p))
  const lines = Map.groupBy(curbs, (line) => owner(...line[0]))
  const areas = ['bushwick', 'ridgewood', 'harlem-north']
  for (const area of areas)
    if (!points.has(area) || !lines.has(area)) throw Error(`Empty ${area} street survey`)
  for (const area of areas) {
    writeFileSync(`city/${area}/hydrants.json`, JSON.stringify(points.get(area)) + '\n')
    writeFileSync(
      `city/${area}/curbs.json`,
      '[\n  ' +
        lines
          .get(area)
          .map((line) => JSON.stringify(line))
          .join(',\n  ') +
        '\n]\n',
    )
    console.log(`${area}: ${points.get(area).length} hydrants, ${lines.get(area).length} curb runs`)
  }
}
