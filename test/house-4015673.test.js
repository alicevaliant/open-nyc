import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/4015673.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4828-6156.gz', import.meta.url))))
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

test('Steinway: cap, tower deck, unequal wings and crossed ridges', () => {
  near(top(3, 3), 18.79)
  near(top(1, 0.5), 15.31)
  near(top(-5, 5), 5.54)
  near(top(9.5, 4), 8.62)
  near(top(-4, 11.07), 12.33)
  near(top(2.13, 16), 12.22)
  near(top(2, 21), 5.02)
})
