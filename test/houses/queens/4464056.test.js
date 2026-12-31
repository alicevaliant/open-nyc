import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/4464056.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => select(feature, [ring], spec.bin))
assert.equal(rings.length, 1)
assert.equal(select(feature, rings, spec.bin + 1), undefined)
const batch = new Batch()
select(feature, rings, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const points = []
const [ox, oz] = spec.ring[27]
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ox * TILE) / 4096, z = position[i + 2] - (oz * TILE) / 4096
  points.push(new Vector3(x, position[i + 1] + 1.78, z))
}
function hit(x, y, d, dx = 0, dy = 0, dd = -1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 30, d, 0, -1, 0)?.y

test('4464056: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('4464056: dome, inset roof walk, flat lobby and both ring crowns', () => {
  near(top(-10.35, 12.01), 14.9)
  near(top(-10.35, 22.01), 13.276, 0.025)
  near(top(-10.35, 26), 10.73)
  near(top(-10.35, 27.35), 11.45)
  near(top(-40, 3), 6.85)
  near(top(-28.44, 4.26), 14.15)
  near(top(-29.64, 14.67), 14.15)
  near(top(-6, -9), 9.06)
})

test('4464056: west screen crosses the glazing and leaves glass above and below', () => {
  const probe = y => hit(-58, y, -3.4, 1, 0, 0)
  assert.equal(probe(1.15).kind, 9.375)
  assert.equal(probe(3.4).kind, 0)
  assert.equal(probe(5.8).kind, 9.375)
  assert.ok(probe(5.8).distance > probe(3.4).distance + 2)
})

test('4464056: the two dark rails fall left across the west glass and the upper line reappears', () => {
  function check(degrees, y) {
    const angle = degrees * Math.PI / 180
    const dx = Math.cos(angle), dz = Math.sin(angle)
    const ray = h => hit(-39.98 + 13 * dx, h, 2.47 + 13 * dz, -dx, 0, -dz)
    const rail = ray(y)
    assert.equal(rail.kind, 0)
    for (const pane of [ray(y - 0.2), ray(y + 0.2)]) {
      assert.equal(pane.kind, 9.375)
      near(pane.distance - rail.distance, 0.03)
    }
  }
  check(168, 3.21)
  check(168, 1.79)
  check(198.45, 1.31)
  check(265.15, 1.67)
})
