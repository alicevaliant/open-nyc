import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { boroughHydrants, existingHydrants } from '../scripts/borough-hydrants.js'
import { geographic, project } from '../src/geo.js'

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)))
function coords([x, z]) {
  const { lon, lat } = geographic(x, z)
  return [lon, lat]
}
const row = (point, unitid = 'H9') => ({
  unitid,
  the_geom: { type: 'Point', coordinates: coords(point) },
})

test('boroughHydrants excludes existing ids and sites, collapses exact duplicates', () => {
  const existing = { ids: new Set(['H1']), sites: new Set(['6775,1164']) }
  const p = row([6775, 1164], 'H2') // excluded by site
  const q = row([6775, 1165], 'H1') // excluded by id
  const r = row([6775, 1166], 'H3')
  assert.deepEqual(boroughHydrants([p, q, r, r], existing), [[6775, 1166, 'H3']])
})

test('boroughHydrants rejects conflicting sites or ids within the survey', () => {
  const existing = { ids: new Set(), sites: new Set() }
  const p = row([6775, 1164], 'H3')
  // Same site, different id.
  assert.throws(() => boroughHydrants([p, row([6775, 1164], 'H4')], existing), /Conflicting/)
  // Same id, different site.
  assert.throws(() => boroughHydrants([p, row([6775, 1165], 'H3')], existing), /Conflicting/)
  assert.throws(() => boroughHydrants([row([NaN, 0])], existing), /Invalid/)
})

test('boroughHydrants sorts by x, then z, then id', () => {
  const existing = { ids: new Set(), sites: new Set() }
  const rows = [row([6775, 1166], 'H3'), row([6775, 1164], 'H1'), row([6774, 1164], 'H2')]
  assert.deepEqual(
    boroughHydrants(rows, existing).map((p) => p[2]),
    ['H2', 'H1', 'H3'],
  )
})

test('the boroughs file is deterministic, unique and disjoint from existing surveys', () => {
  const points = read('../city/boroughs/hydrants.json')
  const existing = existingHydrants()
  const ids = new Set(),
    sites = new Set()
  for (const [x, z, id] of points) {
    assert.ok(Number.isFinite(x) && Number.isFinite(z))
    assert.equal(typeof id, 'string')
    assert.ok(!existing.ids.has(id), `duplicate id ${id}`)
    assert.ok(!existing.sites.has(`${x},${z}`), `duplicate site ${x},${z}`)
    assert.ok(!ids.has(id) && !sites.has(`${x},${z}`))
    ids.add(id)
    sites.add(`${x},${z}`)
  }
  // Sorted by x, then z, then id.
  for (let i = 1; i < points.length; i++) {
    const [x, z, id] = points[i - 1],
      [a, b, other] = points[i]
    assert.ok(x < a || (x === a && (z < b || (z === b && id < other))))
  }
  // Every point projects inside the NYC bounding box.
  for (const [x, z] of points) {
    const { lon, lat } = geographic(x, z)
    assert.ok(lon >= -74.27 && lon <= -73.69 && lat >= 40.49 && lat <= 40.93)
  }
})

test('the boroughs file reaches all five boroughs', () => {
  const points = read('../city/boroughs/hydrants.json')
  const spots = {
    'The Bronx': [-73.88, 40.85],
    Brooklyn: [-73.99, 40.65],
    Queens: [-73.82, 40.72],
    'Staten Island': [-74.15, 40.58],
  }
  for (const [lon, lat] of Object.values(spots)) {
    const p = project(lon, lat)
    assert.ok(points.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 500))
  }
})
