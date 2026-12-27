import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { districtCurbs, districtHydrants } from '../scripts/uptown-streets.js'
import { geographic, project } from '../src/geo.js'
import { neighborhood, uptown } from '../src/uptown.js'

const areas = ['uws', 'ues', 'harlem']
const survey = (name) =>
  areas.flatMap((area) => {
    const rows = JSON.parse(readFileSync(new URL(`../city/${area}/${name}.json`, import.meta.url)))
    assert.ok(rows.length)
    for (const row of rows) {
      const point = name === 'curbs' ? row[0] : (row.sign ?? row)
      assert.equal(neighborhood(...point), area)
    }
    return rows
  })

test('both sides reach 59th and no block face belongs to two queues', () => {
  const faces = new Map()
  for (const { block, street, sign } of survey('frontages')) {
    const area = neighborhood(...sign),
      key = `${block}-${street}`
    if (faces.has(key)) assert.equal(faces.get(key), area)
    faces.set(key, area)
  }
  assert.equal(faces.get('101049-Columbus Circle'), 'uws')
  assert.equal(faces.get('101351-East 59th Street'), 'ues')
  assert.ok([...faces].some(([key, area]) => area === 'harlem' && key.endsWith('West 125th Street')))
})
function coords(x, z) {
  const { lon, lat } = geographic(x, z)
  return [lon, lat]
}

test('remove duplicate DEP records, but do not silently move a hydrant', () => {
  const point = (z) => ({ unitid: 'H1', the_geom: { type: 'Point', coordinates: coords(3000, z) } })
  const p = point(-5360)
  assert.deepEqual(districtHydrants([p, point(-5320), p]), [[3000, -5360, 'H1']])
  assert.throws(() => districtHydrants([p, point(-5380)]), /Conflicting/)
  assert.throws(() => districtHydrants([point(NaN)]), /Invalid/)
})

test('curbs crossing 59th twice are split, not bridged or duplicated in reverse', () => {
  const line = [coords(3000, -5360), coords(3000, -5320), coords(3020, -5320), coords(3020, -5360)]
  const the_geom = { type: 'MultiLineString', coordinates: [line, line.toReversed()] }
  assert.deepEqual(districtCurbs([{ the_geom }]), [
    [
      [3000, -5360],
      [3000, -5340.58],
    ],
    [
      [3020, -5329.51],
      [3020, -5360],
    ],
  ])
})

test('unique Manhattan hydrants reach both sides of the park and the diagonal west end of 125th', () => {
  const hydrants = survey('hydrants')
  assert.ok(hydrants.length > 3900 && hydrants.length < 4300)
  const ids = new Set(),
    sites = new Set()
  for (const [x, z, id] of hydrants) {
    assert.ok(uptown(x, z))
    assert.match(id, /^H1/)
    ids.add(id)
    sites.add(`${x},${z}`)
  }
  assert.equal(ids.size, hydrants.length)
  assert.equal(sites.size, hydrants.length)
  for (const spot of [
    project(-73.9819, 40.7681),
    project(-73.9675, 40.762),
    project(-73.953, 40.768),
    project(-73.972, 40.794),
    project(-73.948, 40.783),
    project(-73.957, 40.815),
    project(-73.932, 40.801),
  ])
    assert.ok(hydrants.some(([x, z]) => Math.hypot(x - spot.x, z - spot.z) < 100))
})

test('uptown curb runs stay within the district and the detail cell apron', () => {
  const edges = new Set()
  let length = 0
  for (const run of survey('curbs')) {
    assert.ok(run.length >= 2)
    for (const [i, [x, z]] of run.entries()) {
      assert.ok(uptown(x, z))
      if (!i) continue
      const [a, b] = run[i - 1]
      const d = Math.hypot(x - a, z - b)
      assert.ok(d > 0 && d <= 50)
      assert.ok(uptown((x + a) / 2, (z + b) / 2))
      const key = [run[i - 1], run[i]].sort().join(',')
      assert.ok(!edges.has(key))
      edges.add(key)
      length += d
    }
  }
  assert.ok(length > 520000 && length < 570000)
})
