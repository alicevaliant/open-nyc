import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1003224.json' with { type: 'json' }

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
const top = (x, d) => hit(x, 80, d, 0, -1, 0)?.y

test('1003224: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Madison: glass over an open terrace, set-back tower and two distinct roof levels', () => {
  near(top(-18, -2), 18.14)
  near(top(24, -2), 11)
  near(top(21, -20), 53.33)
  near(top(46, -19), 53.07)
  near(top(72, -20), 58.27)
  near(top(72, -7), 46.54)
  assert.ok(hit(-18, 12.4, 4).d < -4.8)
  near(hit(-18, 16, 4).kind, 9.375)
  near(hit(16.31, 23, 4).kind, 9.375)
  near(hit(19, 23, 4).d, -4.65)
})

test('Jefferson: the glazed rail and open terrace turn past a second round pier', () => {
  const west = (y, z) => hit(-25, y, z, 1, 0, 0)
  near(west(11.35, -9.2).kind, 9.375)
  near(west(12.2, -9.2).distance, 6.274)
  near(west(12.2, -6.6).distance, 4.07)
  assert.ok(west(12.2, -6.3).distance > 4.18)
  assert.equal(west(12.2, -4), undefined)
})

test('Madison: sixteen interior fins with half lights at the cap ends; dark heads below', () => {
  const pitch = 21.1 / 16
  for (let i = 0; i < 16; i++) {
    near(hit(-21.1 + (i + 0.5) * pitch + 0.03, 16, 4).d, 1.074)
    near(hit(-21.1 + (i + 0.25) * pitch, 16, 4).kind, 9.375)
  }
  for (const y of [4.25, 7.64, 10.46]) {
    near(hit(-19.9, y - 0.4, 4).kind, 0)
    near(hit(-19.9, y - 1, 4).kind, 9.375)
  }
})
