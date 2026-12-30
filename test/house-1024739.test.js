import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1024739.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6157.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1024739))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1024739 + 1), undefined)
match(feature, rings, 1024739)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 40, d, 0, -1, 0)?.y

test('1024739: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('higher rear loft, east roof, central hip, canopy over sidewalk', () => {
  near(top(9, 8), 25.95)
  near(top(29, 10), 18.73)
  near(top(21, 15), 20.72)
  near(top(18, 3), 20.645)
  near(top(32, -3), 5)
  assert.equal(top(32, -3.7), undefined)
})

test('five divided fanlights over the iron balcony; lower glazing and canopy', () => {
  for (let i = 0; i < 5; i++) {
    const x = 9.6 + i * 4.5
    assert.equal(hit(x + 0.32, 11.82, -5).kind, 9.375)
    near(hit(x + 0.32, 11.82, -5).d, -0.475)
    near(hit(x + 0.32, 7.47, -5).d, -1.52)
    near(hit(x + 2.25, 12, -5).d, -0.86)
  }
  assert.equal(hit(34.45, 1.5, -5).kind, 9.25)
  near(hit(34.45, 4.96, -5).d, -3.56)
})
