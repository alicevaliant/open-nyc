import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/4015673.json' with { type: 'json' }

const batch = new Batch()
const tile = loadHouseTile('4828-6156')
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4015673))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 4015673 + 1), undefined)
match(feature, rings, 4015673)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 70, d, 0, -1, 0)?.y

test('4015673: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Steinway: four narrow round-headed sashes, two lower tower windows and the wing entrance', () => {
  for (const x of [1.8, 2.75, 3.7, 4.65]) {
    assert.equal(hit(x, 13.91, -1).kind, 9.375)
    assert.equal(hit(x + 0.23, 13.96, -1).kind, 0)
  }
  for (const h of [7.56, 10.3]) near(hit(3, h, -1).d, 0.239)
  assert.equal(hit(6.55, 0.71, -1).kind, 9.25)
  near(hit(10.85, 5.5, -1).d, 2.389)
})

test('Steinway: return light and sill feet face across the side walls', () => {
  const side = (y, d) => hit(16, y, d, -1, 0, 0)
  assert.equal(side(10.3, 2.68).kind, 9.375)
  near(side(10.3, 2.68).distance, 16 - 5.731)
  near(side(10.3, 3.45).distance, 16 - 5.69)
  for (const d of [6.33, 7.57]) near(side(4.93, d).distance, 16 - 12.54)
  near(side(4.93, 6.95).distance, 16 - 12.3)
})

test('Steinway: pendant tower hood, plain wing cap and short dark gap above the door', () => {
  for (const x of [2.42, 3.68]) {
    near(hit(x, 7.76, -1).d, 0.13)
    near(hit(x, 7.96, -1).d, 0.04)
  }
  near(hit(3.05, 8.38, -1).d, -0.12)
  near(hit(10.85, 7.13, -1).d, 2.14)
  near(hit(6.55, 5.5, -1).d, 2.415)
  near(hit(6.55, 5.66, -1).d, 2.335)
  assert.equal(hit(6.55, 5.81, -1).kind, 9.375)
})

test('Steinway: cap, tower deck, unequal wings and crossed ridges', () => {
  near(top(3, 3), 18.79)
  near(top(1, 0.5), 15.31)
  near(top(-5, 5), 5.54)
  near(top(9.5, 4), 8.62)
  near(top(-4, 11.07), 12.33)
  near(top(2.13, 16), 12.22)
  near(top(2, 21), 5.02)
})
