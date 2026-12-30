import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2097100.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const fit = studiesFor(spec.tile.join(','))
const matches = feature.loadGeometry().filter((r) => fit(feature, [r], spec.bin))
assert.equal(matches.length, 1)
fit(feature, matches, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d = -4, down = false) {
  return depthHit(points, index, detail, [x, y, d], down ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 70, d, true)?.y
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('2097100 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 2097100)
  assert.ok(index.length / 3 < 12000)
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('the front tower, nave ridge, rear spire and stepped east leg are independent heights', () => {
  near(top(11.375, 3), 47)
  near(top(11.44, 20), 24.882)
  near(top(3, 20), 24.882 - .597 * 8.44)
  near(top(11.534, 45.91), 37.83)
  near(top(25, 7), 20.763)
  near(top(25, 27), 3.963)
  assert.equal(top(20, 50), undefined)
})

test('Immaculate Conception has three long lights and a pale projecting wheel above', () => {
  for (const x of [10.095, 11.195, 12.295]) assert.equal(hit(x, 12.2).kind, 9.375)
  near(hit(10.645, 12.2).d, -.696)
  near(hit(11.195, 18).d, -.641)
  near(hit(7.48, 13.13).d, -1.684)
  near(hit(11.21, 20.9).d, -1.24)
})
