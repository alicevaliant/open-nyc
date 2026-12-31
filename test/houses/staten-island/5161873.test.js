import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas, depthHit, outwardPoints } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/5161873.json' with { type: 'json' }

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

test('5161873: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('five glazed heads over solid shutters and a separate plank door', () => {
  for (const [x, y] of [[1.61, 4.62], [2.96, 4.62], [5.37, 4.59], [2.95, 2.28], [5.36, 2.23]]) {
    near(hit(x, y - 0.19, 1).kind, 9.375)
    near(hit(x, y - 0.8, 1).d, -0.052)
    assert.ok(hit(x - 0.242, y - 0.2, 1).d > 0.06)
  }
  near(hit(1.61, 1.5, 1).d, -0.052)
  assert.ok(points.every(p => p.z < 0.27))
})

test('plank door and shutter straps: only the light above the door is left-hung', () => {
  for (const x of [1.36, 1.67]) near(hit(x, 1, 1).d, -0.073)
  for (const [x, y, pivot] of [
    [1.61, 3.4, 1.387], [2.96, 3.4, 3.186], [5.37, 3.4, 5.583],
    [2.95, 1.07, 3.163], [5.36, 1.04, 5.558],
  ]) {
    near(hit(pivot, y, 1).d, 0.087)
    near(hit((x + pivot) / 2, y, 1).d, -0.031)
    near(hit((3 * x - pivot) / 2, y, 1).d, -0.052)
  }
})

test('left gable: recessed panels between laps and a pair of projecting diagonal edges', () => {
  const left = outwardPoints(position, [spec.ring[3], spec.ring[0]])
  const depth = (fromStreet, y, z = 1) =>
    depthHit(left, index, detail, [9.548 - fromStreet, y, z], [0, 0, -1])?.d
  for (const [d, y] of [[2.16, 1.5], [5.43, 6.23]]) {
    near(depth(d, y), -0.008)
    near(depth(d + 0.32, y), 0.04)
    near(depth(d, y + 0.54), 0.09)
  }
  // A ray from the road to the lower panel must clear the near jamb.
  near(depthHit(left, index, detail, [23.943, 1.6, 3.125], [-16.555, 0, -3.133]).d, -0.008)
  assert.ok(depth(4, 1.675) > depth(4, 1.84) + 0.02)
  near(depth(3.9, 3.16), 0.21)
  near(depth(3.9, 3.16, 0.15), 0.095)
})

test('flared front and steeper back meet at the sagging ridge below the stack', () => {
  near(top(3.4, -0.25), 5.55, 0.04)
  near(top(3.4, -3), 6.69, 0.04)
  near(top(3.4, -5.47), 8.27, 0.05)
  near(top(3.4, -8), 6.33, 0.04)
  near(top(5.94, -5.31), 9.36)
})
