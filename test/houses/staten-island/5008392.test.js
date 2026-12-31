import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/5008392.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => select(feature, [ring], spec.bin))
assert.equal(rings.length, 1)
assert.equal(select(feature, rings, spec.bin + 1), undefined)
const batch = new Batch()
select(feature, rings, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const points = []
const [[ox, oz], [bx, bz]] = spec.ring
const w = Math.hypot(bx - ox, bz - oz), u = (bx - ox) / w, v = (bz - oz) / w
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ox * TILE) / 4096, z = position[i + 2] - (oz * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}
function hit(x, y, d, dx = 0, dy = 0, dd = -1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 30, d, 0, -1, 0)?.y

test('5008392: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('lower street end, main hip, porch ridge and clipped east wing remain distinct', () => {
  near(top(2, -1), 7.0734)
  near(top(3, -11.4), 8.34, 0.01)
  near(top(-3, -11.43), 8.4)
  near(top(7.52, -17.2), 9.359)
  near(top(11.25, -10), 4.5)
  assert.ok(top(15.5, -15.25) < 4.04)
  assert.equal(top(15.5, -12.6), undefined)
})

test('three shaded lights per floor, west entrance and an open portico behind the crossing rail', () => {
  for (const x of [1.26, 4.83, 8.64]) {
    for (const y of [2.13, 5.24]) {
      const glass = hit(x, y, 2)
      assert.equal(glass.kind, 9.375)
      near(glass.d, -0.208)
    }
    assert.ok(hit(x, 5.88, 2).d > 0.24)
  }
  const west = (z) => hit(-6, 2.8, z, 1, 0, 0).distance
  near(west(-9.31), 5.42)
  for (const z of [-7.08, -9.89, -12.7, -15.51]) assert.ok(west(z) < 1.87)
  near(west(-8.48), 5.15, 0.011)
})

test('street sashes step back from the casings; only the outer lower lights have muntins', () => {
  near(hit(1.77, 1.53, 2).d, -0.05) // green casing
  near(hit(1.71, 1.53, 2).d, -0.15) // pale stile
  near(hit(1.26, 2.08, 2).d, -0.15) // meeting rail
  near(hit(1.402, 1.53, 2).d, -0.19) // right muntin
  assert.equal(hit(1.26, 1.53, 2).kind, 9.375)
  near(hit(4.83, 2.33, 2).d, -0.15)
  assert.equal(hit(4.83, 2.065, 2).kind, 9.375) // no horizontal bar across center pane
  assert.equal(hit(8.64, 1.53, 2).kind, 9.375) // below the center sill
})

test('peaked heads and deeper drops on the two outer street awnings', () => {
  near(hit(1.26, 6.32, 2).d, 0.015)
  assert.ok(hit(1.72, 6.32, 2).d < -0.08)
  for (const [x, hem] of [[1.26, 2.45], [4.83, 2.64], [8.64, 2.29]]) {
    assert.ok(hit(x, hem + 0.04, 2).d > 0.48)
    assert.equal(hit(x, hem - 0.12, 2).kind, 9.375)
  }
})
