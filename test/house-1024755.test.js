import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1024755.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6157.gz', import.meta.url))))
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
