import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1058276.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4826-6153.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1058276))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1058276 + 1), undefined)
match(feature, rings, 1058276)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 80, d, 0, -1, 0)?.y

test('1058276: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('1058276: laser shelf, diamond ends and stepped rear', () => {
  near(top(8, 6), 18.61)
  near(top(28, 4), 23.5)
  near(top(28, 1.68), 23.96)
  for (const x of [0, 55]) near(top(x, 2.34), 21.94)
  near(top(8, 16), 9.82)
  near(top(20, 21), 7.38)
  near(top(38, 19), 10.41)
  near(top(52, 19), 20.31)
})

test('1058276: glass blocks over ribbon, recessed entrance below projecting canopy', () => {
  for (let i = 0; i < 8; i++) {
    const x = 6.25 + i * 6.1
    assert.equal(hit(x + .15, 13.49, -3).kind, 9.25)
    assert.equal(hit(x + .8, 13.49, -3).kind, 0)
  }
  near(hit(30, 11.15, -3).d, -.007)
  near(hit(20, 1.65, -4).d, .292)
  near(top(20, -2.6), 3.58)
  assert.equal(top(20, -3), undefined)
})
