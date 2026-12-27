// node scripts/southern-streets.js
// NYC DEP Hydrants: https://data.cityofnewyork.us/d/5bgh-vtsn
// NYC OTI Planimetric Curbs: https://data.cityofnewyork.us/d/5xvt-8cbk
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { project } from '../src/geo.js'
import { curbRuns } from './curbs.js'
import { manhattan, villageCenter, villageDisk } from '../src/manhattan-region.js'

// Fetch complete lines intersecting a coarse envelope. Clip in the model's
// metre grid, not in lon/lat, so the 59th Street and Village seams agree.
const polygon =
  '-74.030 40.696,-73.970 40.696,-73.948 40.755,-74.006 40.781,-74.030 40.745,-74.030 40.696'
async function survey(id, fields, filter = '') {
  const limit = 50000
  const query = new URLSearchParams({
    $select: fields,
    $where: `intersects(the_geom,'POLYGON((${polygon}))')${filter}`,
    $order: ':id',
    $limit: limit,
  })
  const response = await fetch(`https://data.cityofnewyork.us/resource/${id}.json?${query}`)
  if (!response.ok) throw Error(`${id}: ${response.status} ${response.statusText}`)
  const rows = await response.json()
  if (!Array.isArray(rows) || !rows.length || rows.length >= limit)
    throw Error(`${id}: empty or truncated survey`)
  return rows
}

const round = (v) => Math.round(v * 100) / 100
const district = (x, z) => (villageDisk(x, z) ? null : manhattan(x, z))
function point(pair) {
  if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(Number.isFinite))
    throw Error('Invalid survey point')
  const p = project(...pair)
  if (!Number.isFinite(p.x + p.z)) throw Error('Invalid projected coordinates')
  return p
}

export function southernHydrants(rows) {
  const byId = new Map()
  for (const { the_geom, unitid } of rows) {
    if (the_geom?.type !== 'Point' || typeof unitid !== 'string' || !unitid.trim())
      throw Error('Invalid DEP hydrant')
    const { x, z } = point(the_geom.coordinates)
    const p = [round(x), round(z), unitid]
    if (!district(...p)) continue
    const prior = byId.get(unitid)
    if (prior && (p[0] !== prior[0] || p[1] !== prior[1]))
      throw Error(`Conflicting DEP hydrant ${unitid}`)
    byId.set(unitid, p)
  }
  return [...byId.values()].sort(
    ([x, z, id], [a, b, other]) => x - a || z - b || (id < other ? -1 : id > other ? 1 : 0),
  )
}

// Mirror uptown's bisection down to the last centimetre on this side.
function cut(inside, outside) {
  const at = (t) => inside.map((v, k) => round(v + (outside[k] - v) * t))
  let low = 0,
    high = 1
  while (high - low > 0.0001) {
    const mid = (low + high) / 2
    if (district(...at(mid))) low = mid
    else high = mid
  }
  return at(low)
}

// A segment can cross the Village twice even with both ends outside the
// disk. Split at the nearest point first so each half has only one cut.
function crossing([x, z], [u, v]) {
  const dx = u - x,
    dz = v - z
  const t = ((villageCenter.x - x) * dx + (villageCenter.z - z) * dz) / (dx * dx + dz * dz)
  if (t <= 0 || t >= 1) return null
  const p = [x + t * dx, z + t * dz]
  return villageDisk(...p) ? p : null
}

export function southernCurbs(rows) {
  const runs = [],
    seen = new Set()
  function addPath(path) {
    let run
    function add(a, b) {
      const key = [a, b].sort().join(',')
      if (seen.has(key) || (a[0] === b[0] && a[1] === b[1])) return
      seen.add(key)
      // Only adjacent, uncut vertices share the same point object.
      if (run?.at(-1) !== a) {
        run = [a]
        runs.push(run)
      }
      run.push(b)
    }
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      const from = district(...a),
        to = district(...b)
      if (from && to) {
        const gap = crossing(a, b)
        if (!gap) add(a, b)
        else {
          add(a, cut(a, gap))
          add(cut(b, gap), b)
        }
      } else if (from) add(a, cut(a, b))
      else if (to) add(cut(b, a), b)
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
  const hydrants = southernHydrants(await survey('5bgh-vtsn', 'the_geom,unitid', " and boro='1'"))
  const curbs = southernCurbs(await survey('5xvt-8cbk', 'the_geom'))
  // As in uptown, assign a crossing run once; the compiler streams each
  // segment by midpoint, independently of the work queue it came from.
  const points = Map.groupBy(hydrants, (p) => district(...p))
  const lines = Map.groupBy(curbs, (line) => district(...line[0]))
  const areas = ['midtown', 'downtown']
  for (const area of areas)
    if (!points.has(area) || !lines.has(area)) throw Error(`Empty ${area} street survey`)
  for (const area of areas) {
    mkdirSync(`city/${area}`, { recursive: true })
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
