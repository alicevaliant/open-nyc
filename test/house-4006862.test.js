import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/4006862.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4827-6156.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4006862))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 4006862 + 1), undefined)
match(feature, rings, 4006862)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 40, d, 0, -1, 0)?.y

test('4006862: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 8500 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Crescent Street: arches are open to set-back glazing, below the triplet windows', () => {
  for (const x of [2.41, 6.29, 14.05, 17.93]) {
    near(hit(x + 0.1, 3.8, -2).d, -0.017)
    near(hit(x + 0.4, 3.98, -2).d, -0.284)
    assert.equal(hit(x + 0.32, 7.16, -2).kind, 9.375)
  }
  near(hit(10.65, 2.3, -2).d, 0.551)
  near(hit(11.265, 2.3, -2).d, -0.521)
  near(hit(10.1, 5.95, -2).d, -0.747)
  near(top(10.1, -1.48), 0.149)
})

test('high parapet, opposing roof falls, rooftop rise and lower rear roof', () => {
  near(top(10.2, 0.18), 11.38)
  near(top(10.2, 2), 8.788)
  near(top(10.2, 13.5), 8.517)
  near(top(10.2, 14), 8.888)
  near(top(10.2, 26.8), 9.13)
  near(top(14.2, 9.25), 11.38)
  near(top(8, 29), 8.045)
  near(top(2, 29), 6.16)
  assert.equal(top(10.2, 30.55), undefined)
})
