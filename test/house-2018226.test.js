import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2018226.json' with { type: 'json' }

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
const top = (x, d) => hit(x, 35, d, true)?.y
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('2018226 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 2018226)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Oval courtyard has six sashes on the left turret, staggered merlons and an open court', () => {
  for (const y of [3.32, 6.68, 9.83, 13.12, 16.16, 19.09]) assert.equal(hit(3.87, y).kind, 9.375)
  near(top(2.55, 0.11), 22.87)
  near(top(3.09, 0.11), 22.353)
  near(top(3.9, 3.04), 20.3)
  near(top(-7.45, 12.18), 23.71)
  for (const y of [9.84, 13.12, 16.16, 19.09]) assert.equal(hit(17.72, y).kind, 9.375)
  near(top(9.11, 1.9), 3.147)
  assert.equal(top(9.7, 9), undefined)
})
