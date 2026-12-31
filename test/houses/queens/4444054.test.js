import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/4444054.json' with { type: 'json' }

const batch = new Batch()
const tile = loadHouseTile('4834-6158')
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4444054))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 4444054 + 1), undefined)
match(feature, rings, 4444054)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 40, d, 0, -1, 0)?.y

test('4444054: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 3000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Fresh Meadows roof screen rises above its inner unit and flat roof', () => {
  near(top(7, 9), 4.075)
  near(top(21.4, 6.2), 6.57)
  near(top(23, 9), 6.06)
  near(top(20, -2), 3.71)
  assert.equal(top(20, -2.6), undefined)
})

test('Fresh Meadows: nine inset sashes after the plain glass, ten along the return', () => {
  near(hit(6.5, 2.55, -3).d, 0.176)
  for (let i = 0; i < 9; i++) {
    const x = 7 + i * 1.235
    near(hit(x + 0.6, 2.55, -3).d, 0.133)
    near(hit(x + 0.07, 2.55, -3).d, 0.052)
    near(hit(x + 0.6, 2.27, -3).d, 0.052)
    // The frame has a real return between the face and the glass.
    near(hit(x + 0.6, 2.55, 0.09, -1, 0, 0).distance, 0.5)
  }
  for (let i = 0; i < 10; i++) {
    const d = 12.98 + i * 1.225
    const side = y => hit(32, y, d + 0.6, -1, 0, 0)
    // The skew wall must not be buried in the rectangular backing.
    for (const y of [1.6, 3.4]) {
      assert.ok(side(y).kind >= 9.25)
      near(side(y).distance - side(2.55).distance, 0.043)
    }
    assert.equal(side(2.55).kind, 9.25)
    near(side(2.55).distance - side(2.27).distance, 0.081)
  }
  assert.equal(hit(32, 2.55, 26, -1, 0, 0).kind, 0)
})

test('Fresh Meadows: two rails turn back at the low end of the ramp', () => {
  for (const z of [0.56, 1.92]) {
    near(hit(30, 0.76, -z, -1, 0, 0).distance, 0.184)
    near(top(29.576, -z), 1)
  }
  assert.equal(top(29.8, -1.2), undefined)
})

test('paired doors, strip glazing, projecting corner glass on both streets', () => {
  for (const x of [20, 21.25]) near(hit(x, 1.65, -3).d, 0.187)
  near(hit(8.44, 2.59, -3).d, 0.133)
  near(hit(8.44, 1.6, -3).d, 0.176)
  near(hit(27.1, 2.41, -3).d, -0.334)
  assert.equal(hit(32, 2.41, 0.75, -1, 0, 0).kind, 9.375)
  near(hit(27.1, 3.85, -3).d, -0.445)
})
