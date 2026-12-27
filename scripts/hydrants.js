// node scripts/hydrants.js [longitude latitude radius-metres output.json]
// NYC DEP, Hydrants: https://data.cityofnewyork.us/Environment/Hydrants/5bgh-vtsn
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { geographic, project } from '../src/geo.js'

const args =
  process.argv.length === 2
    ? [-73.9972, 40.73082, 380, 'city/village/hydrants.json']
    : process.argv.slice(2)
const [lon, lat, radius] = args.slice(0, 3).map(Number)
const output = args[3]
if (args.length !== 4 || ![lon, lat, radius].every(Number.isFinite) || radius <= 0)
  throw Error('Usage: node scripts/hydrants.js [longitude latitude radius-metres output.json]')

const center = project(lon, lat)
const nw = geographic(center.x - radius, center.z - radius)
const se = geographic(center.x + radius, center.z + radius)
const limit = 5000
const query = new URLSearchParams({
  $select: 'the_geom,unitid',
  $where: `within_box(the_geom,${nw.lat},${nw.lon},${se.lat},${se.lon})`,
  $limit: limit,
})
const response = await fetch('https://data.cityofnewyork.us/resource/5bgh-vtsn.json?' + query)
if (!response.ok) throw Error(`NYC DEP: ${response.status} ${response.statusText}`)
const rows = await response.json()
if (rows.length >= limit) throw Error('Hydrant query reached its row limit; reduce the radius')

const round = (n) => Math.round(n * 100) / 100
const hydrants = []
for (const { the_geom, unitid } of rows) {
  const point = the_geom?.coordinates
  if (the_geom?.type !== 'Point' || point?.length !== 2 || !point.every(Number.isFinite))
    throw Error('Expected a DEP hydrant point')
  if (typeof unitid !== 'string' || !unitid) throw Error('Missing DEP hydrant UNITID')
  const { x, z } = project(...point)
  if (Math.hypot(x - center.x, z - center.z) < radius) hydrants.push([round(x), round(z), unitid])
}
if (!hydrants.length) throw Error('No hydrants found; check the coordinates and radius')
hydrants.sort(([x, z, id], [a, b, other]) => x - a || z - b || (id < other ? -1 : id > other ? 1 : 0))
mkdirSync(dirname(output), { recursive: true })
writeFileSync(output, JSON.stringify(hydrants) + '\n')
console.log(output, hydrants.length)
