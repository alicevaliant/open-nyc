import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001100.json' with { type: 'json' }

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

test('1001100 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 1001100)
  assert.ok(index.length / 3 < 12000)
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('176 Broadway retains the notch and low return behind the three tall lights', () => {
  near(top(10, 7), 59.88)
  near(top(18, 15), 54.9)
  near(top(6, 1), 52.73)
  near(top(26, 20), 33.29)
  near(top(26, 35), 52.48)
  assert.equal(top(26, 13), undefined)
  for (const x of [4.2, 11.4, 17.8]) near(hit(x, 14.5).kind, 9.375)
  near(hit(7.7, 3).kind, 9.375)
  near(hit(8, 15).d, -.36)
  near(hit(9, 32.5).d, -.81)
})
