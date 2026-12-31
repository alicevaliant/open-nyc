import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/4442434.json' with { type: 'json' }

const batch = new Batch()
const tile = loadHouseTile('4832-6159')
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4442434))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 4442434 + 1), undefined)
match(feature, rings, 4442434)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 80, d, 0, -1, 0)?.y

test('4442434: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('4442434: stepped roof, low rear stem, rounded gallery tip and entrance cap', () => {
  near(top(33, 12), 50.87)
  near(top(56, 5), 38.96)
  near(top(36, 32), 9.82)
  near(top(77, -2), 34.45)
  near(top(89, -5.2), 30.35)
  near(top(33, -11), 5.68)
  near(top(33, -16), 6.41)
})

test('4442434: seven projecting gallery floors above the base and a convex central bay', () => {
  for (let j = 0; j < 7; j++) {
    const y = 9.7 + j * 4.11
    near(hit(54, y - .04, -4).d, -2.535)
    assert.equal(hit(51.7, y + 1.36, -4).kind, 9.25)
  }
  const center = hit(33, 16, -7)
  assert.equal(center.kind, 9.25)
  assert.ok(center.d < -3.8)
  assert.ok(hit(39.9, 16, -7).d > -2.6)
})

test('4442434: three gallery transoms each span two lower lights above a solid curb', () => {
  near(hit(51, 10, -4).d, -2.535)
  for (const x of [49.85, 50.56, 51.29, 52.02, 52.74]) {
    assert.equal(hit(x, 11.05, -2).kind, 0)
    assert.equal(hit(x + 0.2, 11.05, -2).kind, 9.25)
  }
  for (const x of [49.85, 51.29, 52.74]) assert.equal(hit(x, 12.23, -2).kind, 9.25)
  for (const x of [50.56, 52.02]) assert.equal(hit(x, 12.23, -2).kind, 0)
  // The narrow end window leaves a wider pier toward the adjacent broad one.
  near(hit(62, 12.23, -2).d, 0.06)
  assert.equal(hit(64, 12.23, -2).kind, 9.25)
})

test('4442434: a continuous bowed sill projects beyond the stiles and split glass', () => {
  near(hit(33.65, 14.3, -6).d, -4.11)
  near(hit(33.65, 14.6, -6).d, -4.06)
  near(hit(33, 14.6, -6).d, -3.875)
  assert.equal(hit(33, 15.53, -6).kind, 0)
  assert.equal(hit(33, 16.3, -6).kind, 9.25)
})

test('4442434: doors above landing and stairs descending toward Parsons', () => {
  near(hit(30.5, 2.75, -22).d, -16.319)
  near(top(31, -18), 1.39)
  for (let i = 0; i < 8; i++) near(top(31, -19.48 - i * .32), 1.39 - .154 * (i + 1))
  assert.equal(top(31, -22.2), undefined)
})
