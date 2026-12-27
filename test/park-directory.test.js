import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { properties, property } from '../src/park-directory.js'
import { parkDetail } from '../src/park-detail.js'
import { Batch, buildLayers, decode } from '../src/tiles.js'
import { partition } from '../src/districts.js'
import { TILE, places } from '../src/geo.js'
const bytes = (name) => gunzipSync(readFileSync(new URL('../public/' + name + '.gz', import.meta.url)))
test('park walk shortcuts lead to a single authored stop in the same borough', () => {
  assert.equal(property('Q099').entranceWalk, 'unisphere')
  assert.equal(property('B001').entranceWalk, undefined)
  for (const p of properties)
    if (p.entranceWalk) {
      const matches = places.filter((q) => q.walk === p.entranceWalk)
      assert.equal(matches.length, 1, p.id)
      assert.equal(matches[0].borough, p.borough, p.id)
    }
})
test('all five boroughs have unique, aimed, finite aerial targets even at the city boundary', () => {
  const ids = new Set(properties.map((p) => p.id))
  assert.equal(ids.size, 2061)
  assert.equal(properties.length, ids.size)
  assert.equal(new Set(properties.map((p) => p.borough)).size, 5)
  assert.equal(property('b032').name, 'Fort Greene Park')
  for (const { x, z, view: v } of properties) {
    const d = (v.y - 3) / Math.tan(v.pitch)
    assert.ok(Math.abs(v.x + Math.sin(v.yaw) * d - x) < 1e-5)
    assert.ok(Math.abs(v.z - Math.cos(v.yaw) * d - z) < 1e-5)
  }
})
test('furniture on real park ground survives partitioning without altering registered building faces', () => {
  const layers = decode(bytes('harbor/14-4827-6160')),
    rows = JSON.parse(bytes('records/amenities'))['4827,6160']
  function build(points) {
    const b = buildLayers(layers, 4827, 6160, () => null, null, null, {
      gardens: parkDetail(points, layers, 4827, 6160),
    })[1]
    partition(b, 3 * TILE, 0)
    return b
  }
  const bare = build([]),
    detail = build(rows)
  assert.ok(detail.surfaceEnd > bare.surfaceEnd)
  assert.equal(detail.buildings.length, bare.buildings.length)
  assert.deepEqual(detail.index.subarray(detail.surfaceEnd), bare.index.subarray(bare.surfaceEnd))
})
test('do not plant a second fixture on bespoke grounds, a roof or water', () => {
  function triangles(id, h) {
    let main = new Batch(),
      near = new Batch()
    main.flat(
      [
        [0, 0],
        [0, 10],
        [10, 10],
        [10, 0],
      ],
      h,
      0,
    )
    parkDetail([[5, 5, 'bin', 0, id]], {}, 4824, 6160)(main, near, new Batch())
    return near.indices.length
  }
  assert.ok(triangles('B017', -1) > 0)
  assert.equal(triangles('B016', -1), 0)
  assert.equal(triangles('B017', 0), 0)
  assert.equal(triangles('B017', 20), 0)
})
