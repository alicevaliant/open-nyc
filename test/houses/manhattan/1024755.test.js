import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1024755.json' with { type: 'json' }

const batch = new Batch()
const tile = loadHouseTile('4824-6157')
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1024755))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1024755 + 1), undefined)
match(feature, rings, 1024755)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 40, d, 0, -1, 0)?.y

test('1024755: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('West 47th: stepped parapet, rising cross roof and rear high block', () => {
  near(top(1.2, 0.19), 14.85)
  near(top(4, 0.19), 16.26)
  near(top(6.81, 0.19), 17.74)
  near(top(15.3, 0.19), 18.9)
  near(top(15.3, 9), 20.509)
  near(top(4, 25), 22.08)
  near(top(15.4, 25), 23.84)
  near(top(27, 25), 14.41)
})

test('West 47th: curved screen in relief and supported entrance canopy', () => {
  near(hit(8.5, 9.75, -6).d, -0.41)
  near(hit(12, 10.55, -6).d, -0.413)
  near(hit(12, 10.59, -6).d, -0.42)
  near(hit(15.25, 15.7, -6).d, -0.715)
  // The inner curve must not mask the arch with a flat strip.
  near(hit(15.25, 14.02, -6).d, -0.31)
  near(hit(12, 4.73, -6).d, -3.37)
  near(top(17.2, -3.4), 5.345)
  assert.equal(top(17.2, -3.7), undefined)
  assert.equal(hit(1, 2, -6).kind, 9.375)
})

test('West 47th: the west light cuts through the brick joints and has two lined jambs', () => {
  const joint = 6.207
  near(hit(1.1, joint, -2).d, -0.027)
  const pane = hit(1.63, joint, -2)
  near(pane.d, 0.16)
  assert.equal(pane.kind, 9.375)
  near(hit(1.63, joint, 0.09, -1, 0, 0).distance, 1.63 - 1.22)
  near(hit(1.63, joint, 0.09, 1, 0, 0).distance, 1.99 - 1.63)
})

test('West 47th: eleven screen crosses stand above their pockets and return to the backing', () => {
  const h = 9.925
  for (let i = 0; i < 11; i++) {
    const x = 8.5 + (i + 0.5) * 13.5 / 11
    near(hit(x, h, -2).d, -0.45)
    near(hit(x - 0.3, h, -2).d, -0.31)
    near(hit(x - 0.31, h + 0.31, -2).d, -0.254)
    // Across the void between a pocket and the top of the horizontal arm.
    near(hit(x - 0.3, h + 0.11, -0.28, 0, -1, 0).y, h + 0.06)
  }
  // The arch must be lined both at its spring and up behind its lip.
  near(hit(9, 13.82, -2).d, -0.5)
  near(hit(10.1, 13.4, -0.32, 0, 1, 0).y, 13.684)
})
