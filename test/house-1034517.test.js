import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1034517.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4825-6157.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1034517))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1034517 + 1), undefined)
match(feature, rings, 1034517)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 180, d, 0, -1, 0)?.y

test('1034517: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('1034517: tower slab, lower service court and separate roof plates', () => {
  const wing = [...features(tile.building)].find(f => f.id === 2597379522)
  for (const ring of wing.loadGeometry()) assert.equal(match(wing, [ring], 1034517), undefined)
  near(top(3, 5), 148.59)
  near(top(3, 14), 144.74)
  near(top(21, 15), 151.53)
  near(top(8, 18), 150.08)
  assert.equal(top(-6, 4), undefined) // the separate lower wing stays generated
})

test('1034517: twenty-eight full strips turn the corner below split slots', () => {
  for (let i = 1; i <= 28; i++) {
    const y = 144.24 - 3.82 * i
    const hitNorth = hit(4.9, y, -3)
    near(hitNorth.kind, 9.375)
    near(hitNorth.d, 0.16)
    near(hit(4.9, y + 1.48, -3).d, 0)
    near(hit(-3, y, 10.21, 1, 0, 0).kind, 9.375)
  }
  near(hit(4.9, 144.24, -3).d, -0.068)
  near(hit(10.75, 144.24, -3).d, 0)
  near(hit(4.9, 33.46, -3).d, -0.068)
})
