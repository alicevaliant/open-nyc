import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1030262.json' with { type: 'json' }

const batch = new Batch()
const tile = loadHouseTile('4825-6155')
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1030262))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1030262 + 1), undefined)
match(feature, rings, 1030262)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 70, d, 0, -1, 0)?.y

test('1030262: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('140 West 79th: open side courts and stepped roof above both terraces', () => {
  for (const x of [2.6, 21.1]) {
    near(top(x, 0.92), 43.04)
    near(top(x, 23.6), 43.04)
    assert.equal(top(x, 13), undefined)
  }
  near(top(3, 3), 45.99)
  near(top(20, 3), 43.04)
  near(top(10.4, 6), 43.04)
  near(top(11, 10), 48.64)
  near(top(11, 19), 51.86)
})

test('140 West 79th: masonry returns, multi-light sash, iron rail and barrel canopy', () => {
  const front = (x, y) => hit(x, y, -6)
  near(front(14.73, 2).d, -0.17)
  near(front(14.95, 2).d, -0.048)
  assert.equal(front(14.95, 2).kind, 9.375)
  near(front(15.3, 6.24).d, -0.766)
  near(front(16.5, 3.79).d, -0.62)
  near(front(11.96, 3.32).d, -4.82)
  near(front(11.96, 4.43).d, -0.488)
  near(top(11.96, -3), 3.7)
  near(top(12.5, -4.83) ?? -1, -1)
})

test('140 West 79th: broad lower sash between recessed sides and three deep basement lights', () => {
  const front = (x, y) => hit(x, y, -6)
  for (const x of [15.26, 16.78]) near(front(x, 2.62).d, -0.122)
  for (const x of [15.662, 16.02, 16.378]) near(front(x, 2.62).d, -0.091)
  for (const x of [15.5, 15.84, 16.2, 16.54]) assert.equal(front(x, 2.62).kind, 9.375)
  for (const x of [15.15, 16.02, 16.89]) near(front(x + 0.055, 0.4).d, -0.04)
  near(front(16.89, 0.4).d, -0.179)
  near(front(16.46, 0.4).d, -0.205)
  near(front(10.66, 2.18).d, -0.625)
})

test('140 West 79th: open iron grating and four bracket feet at the right balcony', () => {
  for (const x of [14.725, 15.665, 16.605, 17.545]) near(hit(x, 4.94, -6).d, -0.213)
  near(hit(15.2, 4.94, -6).d, -0.17)
  const above = d => hit(15.2, 5, d, 0, 1, 0)?.y
  near(above(-0.36), 5.326)
  assert.equal(above(-0.4), undefined)
})
