import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/4538714.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4832-6158.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 4538714))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 4538714 + 1), undefined)
match(feature, rings, 4538714)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 40, d, 0, -1, 0)?.y

test('4538714: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('three pitches, plant and lower west roof above 149th Street', () => {
  near(top(20, 40), 27.104)
  near(top(10, 20), 11.72)
  near(top(10, 70), 10.8)
  near(top(31, 45), 32.48)
  near(top(6, 30), 6.7)
  near(top(2, 37), 4.68)
})

test('west portal returns, stair risers, recessed gate and classroom strip', () => {
  const west = (s, y) => hit(-3, y, 42.3 - s, 1, 0, 0)
  near(west(1.1, 1.13).distance, 1.8)
  near(west(5.04, 1.9).distance, 8.14)
  near(west(5, 0.25).distance, 2.1)
  near(west(5.23, 0.64).distance, 3)
  near(west(5.5, 3.27).distance, 1.71)
  assert.equal(west(5, 9.96).kind, 9.375)
})
