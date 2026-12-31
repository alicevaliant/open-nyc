import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/5095332.json' with { type: 'json' }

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

test('5095332: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('the arched closure is recessed behind shaped stones and the separate notice', () => {
  near(hit(32.08, 1.8, 2).d, 0.4)
  near(hit(31.37, 1.47, 2).d, 0.466)
  near(hit(31.685, 2.73, 2).d, 0.4)
  near(hit(31.685, 3.07, 2).d, 0.748)
  assert.ok(hit(30.29, 2.54, 2).d > 0.65)
  near(hit(29, 1.17, 2).d, -0.13)
  near(hit(29, 0.67, 2).d, 0.35)
  near(hit(29, 0.12, 2).d, 1.31)
  for (const { z } of points) assert.ok(z < 1.345)
})

test('the arch flattens into a flared keystone below the stepped coping', () => {
  // Above the left spring the red backing remains visible under the stone.
  near(hit(30.69, 2.7, 1).d, 0.4)
  assert.ok(hit(30.76, 2.83, 1).d > 0.65)
  for (const x of [31.55, 31.82]) {
    // The wider head projects over the thin slabs flanking the key's foot.
    assert.ok(hit(x, 2.92, 1).d < 0.72)
    near(hit(x, 3.28, 1).d, 0.748)
  }
  near(top(30.44, 0.55), 3.57)
  near(top(30.85, 0.55), 3.67)
  near(top(32.6, 0.55), 3.67)
  near(top(33.1, 0.55), 3.57)
})

test('the hall has a raised center, a separate parapet and a lower connecting terrace', () => {
  const grade = x => Math.max(0, 1.28 - 0.045 * x)
  near(top(3, -4) + grade(3), 1.988)
  near(top(5.415, -6.705) + grade(5.415), 4.41)
  near(top(3, -13.4) + grade(3), 2.96)
  near(top(5, -15.25), 0.037)
  near(top(17, -1.7) + grade(17), 3.176)
  near(top(23, -4.7) + grade(23), 0.89)
  near(top(23, -5.5) + grade(23), 1.81)
  near(top(31, -3.3), 3.4795)
  near(top(31.72, 0.55), 3.9)
  assert.equal(top(23, -6.5), undefined)
})
