import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/2043514.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => select(feature, [ring], spec.bin))
assert.equal(rings.length, 1)
assert.equal(select(feature, rings, spec.bin + 1), undefined)
const batch = new Batch()
select(feature, rings, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const points = []
const [[ox, oz], [bx, bz]] = [spec.ring[0], spec.ring[1]]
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

test('2043514: no collapsed faces in the packed study', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('2043514: the square belfry rises above the cross-gable and the stepped nave', () => {
  near(top(11.49, -2.54), 28.64)
  near(top(5.6, -2.48), 13.98)
  near(top(5.6, -1.28), 12.6)
  near(top(11.59, -25), 15.012)
  near(top(7.4, -25), 11.5)
  near(top(11.72, -43), 13.572)
  near(top(20.3, -43), 4.72)
  near(top(-3, -11.3), 5.31)
  assert.equal(top(2, -22), undefined)
})

test('2043514: side lancets, deeper entrance and stair clear the walk', () => {
  near(hit(5.18, 7.6, 4).d, -0.055)
  assert.ok(hit(5.18, 7.6, 4).kind > 9.125)
  assert.ok(hit(0, 8, -2.73, 1, 0, 0).kind > 9.125)
  near(hit(11.83, 2.6, 4).d, 0.431)
  near(hit(11.25, 12.8, 4).d, 0.7)
  for (let i = 0; i < 7; i++) near(top(9.5, 1.2 + i * 0.295), (7 - i) * 1.15 / 7)
  assert.equal(top(9.5, 3.2), undefined)
})

test('2043514: two rails divide three recessed fields on the west gable', () => {
  const west = y => hit(0, y, -2.72, 1, 0, 0)
  for (const y of [7.1, 8, 9]) {
    near(west(y).distance, 3.22)
    assert.ok(west(y).kind > 9.125)
  }
  for (const y of [7.455, 8.505]) near(west(y).distance, 3.19)
  near(hit(0, 8, -2.16, 1, 0, 0).distance, 3.05)
})

test('2043514: the oblique bay has one inset light with a crossbar', () => {
  const span = Math.hypot(0.94, 1.8), dx = 1.8 / span, dz = -0.94 / span
  const bay = y => hit(-0.77 - dx, y, -1.27 - dz, dx, 0, dz)
  for (const y of [2.1, 3]) {
    near(bay(y).distance, 1.17)
    assert.ok(bay(y).kind > 9.125)
  }
  near(bay(2.525).distance, 1.144)
})

test('2043514: the belfry mullion stands ahead of both banks but behind the arch', () => {
  near(hit(11.49, 16.16, 4).d, 0.09)
  for (const side of [-1, 1]) {
    const x = 11.49 + side * 0.5
    near(hit(x, 16.16, 4).d, -0.16)
    near(hit(x, 16.094, 4).d, -0.11)
    near(hit(11.49 + side * 1.2, 16.16, 4).d, 0.304)
  }
})
