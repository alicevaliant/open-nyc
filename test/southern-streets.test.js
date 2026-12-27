import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { manhattan, villageCenter, villageDisk, villageRadius } from '../src/manhattan-region.js'
import { southernCurbs, southernHydrants } from '../scripts/southern-streets.js'
import { districtCurbs } from '../scripts/uptown-streets.js'
import { clamp, geographic, project } from '../src/geo.js'
import { uptown } from '../src/uptown.js'

const areas = ['midtown', 'downtown']
const read = (area, layer) =>
  JSON.parse(readFileSync(new URL(`../city/${area}/${layer}.json`, import.meta.url)))
function coords(x, z) {
  const { lon, lat } = geographic(x, z)
  return [lon, lat]
}
function curbs(line) {
  const the_geom = { type: 'MultiLineString', coordinates: [line, line.toReversed()] }
  return southernCurbs([{ the_geom }])
}

test('DEP duplicates collapse, conflicting locations fail, and existing districts stay untouched', () => {
  const row = (x, z) => ({ unitid: 'H1', the_geom: { type: 'Point', coordinates: coords(x, z) } })
  const p = row(3000, -5320)
  assert.deepEqual(southernHydrants([row(3000, -5360), p, row(villageCenter.x, villageCenter.z), p]), [
    [3000, -5320, 'H1'],
  ])
  assert.throws(() => southernHydrants([p, row(3000, -5321)]), /Conflicting/)
  assert.throws(() => southernHydrants([row(NaN, 0)]), /Invalid/)
})

test('a line visiting 59th twice meets the uptown cut within one centimetre on both ends', () => {
  const line = [coords(3000, -5360), coords(3000, -5320), coords(3020, -5320), coords(3020, -5360)]
  const north = districtCurbs([{ the_geom: { type: 'MultiLineString', coordinates: [line] } }])
  const south = curbs(line)
  assert.equal(south.length, 1)
  assert.deepEqual(south[0].slice(1, -1), [
    [3000, -5320],
    [3020, -5320],
  ])
  for (const [[x, z], [a, b]] of [
    [south[0][0], north[0].at(-1)],
    [south[0].at(-1), north[1][0]],
  ]) {
    assert.ok(!uptown(x, z) && uptown(a, b))
    assert.ok(Math.hypot(x - a, z - b) <= 0.010001)
  }
})

test('a shallow chord across the Village disk is split even when both endpoints are outside', () => {
  const { x, z } = villageCenter
  const runs = curbs([coords(x - 22, z + 379.75), coords(x + 22, z + 379.75)])
  assert.equal(runs.length, 2)
  assert.ok(runs[0].at(-1)[0] < x && runs[1][0][0] > x)
  for (const [a, b] of [runs[0].at(-1), runs[1][0]]) {
    assert.ok(!villageDisk(a, b))
    assert.ok(Math.hypot(a - x, b - z) < villageRadius + 0.01)
  }
})

test('hydrants reach both waterfronts and the Battery without repeating a unit or site', () => {
  const ids = new Set(),
    sites = new Set(),
    points = []
  for (const area of [...areas, 'village', 'uws', 'ues', 'harlem']) {
    for (const [x, z, id] of read(area, 'hydrants')) {
      assert.ok(!ids.has(id) && !sites.has(`${x},${z}`))
      ids.add(id)
      sites.add(`${x},${z}`)
      if (!areas.includes(area)) continue
      points.push([x, z])
      assert.match(id, /^H1/)
      assert.equal(manhattan(x, z), area)
      assert.ok(!villageDisk(x, z) && !uptown(x, z))
    }
  }
  assert.ok(points.length > 6200 && points.length < 7000)
  for (const spot of [
    project(-73.9825, 40.766),
    project(-73.977, 40.752),
    project(-74.007, 40.748),
    project(-73.9752, 40.7182),
    project(-74.0109, 40.7069),
    project(-74.0167, 40.704),
    project(-74.013, 40.702),
  ])
    assert.ok(points.some(([x, z]) => Math.hypot(x - spot.x, z - spot.z) < 100))
})

test('single-owner OTI runs respect the streaming apron and never dip into the pilot', () => {
  const edges = new Set()
  let length = 0
  for (const area of areas) {
    for (const run of read(area, 'curbs')) {
      assert.ok(run.length >= 2)
      assert.equal(manhattan(...run[0]), area)
      for (const [i, [x, z]] of run.entries()) {
        assert.ok(manhattan(x, z) && !uptown(x, z))
        if (!i) continue
        const [a, b] = run[i - 1]
        const dx = x - a,
          dz = z - b,
          d = Math.hypot(dx, dz)
        assert.ok(d > 0 && d <= 50)
        assert.ok(manhattan((x + a) / 2, (z + b) / 2))
        const dot = (villageCenter.x - a) * dx + (villageCenter.z - b) * dz
        const t = clamp(dot / (d * d), 0, 1)
        assert.ok(!villageDisk(a + t * dx, b + t * dz))
        const key = [run[i - 1], run[i]].sort().join(',')
        assert.ok(!edges.has(key))
        edges.add(key)
        length += d
      }
    }
  }
  assert.ok(length > 760000 && length < 830000)
})
