import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { districtCurbs, districtHydrants } from '../scripts/district-streets.js'
import { districtCurbs as uptownCurbs } from '../scripts/uptown-streets.js'
import { districtAt } from '../src/district-areas.js'
import { geographic, project } from '../src/geo.js'
import { uptown } from '../src/uptown.js'

const districts = { bushwick: 'bushwick', ridgewood: 'ridgewood', 'harlem-north': 'harlem' }
const read = (area, layer) =>
  JSON.parse(readFileSync(new URL(`../city/${area}/${layer}.json`, import.meta.url)))
function coords([x, z]) {
  const { lon, lat } = geographic(x, z)
  return [lon, lat]
}
function curbRows(path) {
  const line = path.map(coords)
  return [{ the_geom: { type: 'MultiLineString', coordinates: [line, line.toReversed()] } }]
}

test('DEP excludes uptown, collapses exact duplicates and rejects conflicting sites or IDs', () => {
  const row = (point, unitid = 'H3') => ({
    unitid,
    the_geom: { type: 'Point', coordinates: coords(point) },
  })
  const p = row([6775, 1164])
  assert.deepEqual(districtHydrants([row([4538.69, -10655.93]), p, row([0, 0]), p]), [
    [6775, 1164, 'H3'],
  ])
  assert.throws(() => districtHydrants([p, row([6775, 1165])]), /Conflicting/)
  assert.throws(() => districtHydrants([p, row([6775, 1164], 'H4')]), /Conflicting/)
  assert.throws(() => districtHydrants([row([NaN, 0])]), /Invalid/)
})

test('OTI cuts the outer boundary, not the Bushwick–Ridgewood border, even in reverse', () => {
  const across = [
    [8358.29, 2094.64],
    [8359.61, 2096.27],
  ]
  assert.deepEqual(
    across.map((p) => districtAt(...p)),
    ['bushwick', 'ridgewood'],
  )
  assert.deepEqual(districtCurbs(curbRows(across)), [across])
  const outer = [
    [8292.37, 2997.3],
    [8322.04, 3019.5],
  ]
  assert.deepEqual(districtCurbs(curbRows(outer)), [[outer[0], [8317.43, 3016.05]]])
})

test('a curb visiting uptown and returning is not bridged; both cuts meet within one cm per axis', () => {
  const rows = curbRows([
    [5358, -10280],
    [5340, -10245],
    [5360, -10245],
    [5378, -10280],
  ])
  const runs = districtCurbs(rows)
  assert.equal(runs.length, 2)
  const [old] = uptownCurbs(rows)
  for (const [[x, z], [a, b]] of [
    [runs[0].at(-1), old[0]],
    [runs[1][0], old.at(-1)],
  ]) {
    assert.ok(!uptown(x, z) && uptown(a, b))
    assert.ok(Math.max(Math.abs(x - a), Math.abs(z - b)) <= 0.010001)
  }
})

test('unique hydrants across surveys reach Broadway, both boroughs and the edges of Harlem', () => {
  const ids = new Set(),
    sites = new Set()
  const spots = {
    bushwick: [
      [-73.9274, 40.6925],
      [-73.9236, 40.7035],
      [-73.906, 40.692],
    ],
    ridgewood: [
      [-73.9012, 40.7047],
      [-73.91, 40.71],
    ],
    'harlem-north': [
      [-73.956, 40.815],
      [-73.94, 40.818],
      [-73.9362, 40.8346],
      [-73.9309, 40.7946],
    ],
  }
  for (const area of ['uws', 'ues', 'harlem', ...Object.keys(districts)]) {
    const points = read(area, 'hydrants')
    for (const [x, z, id] of points) {
      assert.ok(!ids.has(id) && !sites.has(`${x},${z}`))
      ids.add(id)
      sites.add(`${x},${z}`)
      if (districts[area]) {
        assert.equal(districtAt(x, z), districts[area])
        assert.ok(!uptown(x, z))
      }
    }
    for (const [lon, lat] of spots[area] ?? []) {
      const p = project(lon, lat)
      assert.ok(points.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 100))
    }
  }
})

test('single-owner OTI runs stay inside the NTA union and within the streaming apron', () => {
  const seen = new Set()
  const km = { bushwick: 153, ridgewood: 117, 'harlem-north': 171 }
  for (const [area, district] of Object.entries(districts)) {
    let length = 0
    for (const run of read(area, 'curbs')) {
      assert.ok(run.length >= 2)
      assert.equal(districtAt(...run[0]), district)
      for (const [i, [x, z]] of run.entries()) {
        assert.ok(districtAt(x, z) && !uptown(x, z))
        if (!i) continue
        const [a, b] = run[i - 1]
        const u = (x + a) / 2,
          v = (z + b) / 2
        assert.ok(districtAt(u, v) && !uptown(u, v))
        const d = Math.hypot(x - a, z - b)
        assert.ok(d > 0 && d <= 50)
        length += d
        const key = [run[i - 1], run[i]].sort().join(',')
        assert.ok(!seen.has(key))
        seen.add(key)
      }
    }
    assert.ok(Math.abs(length / 1000 - km[area]) < 5)
  }
})
