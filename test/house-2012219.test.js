import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/2012219.json' with { type: 'json' }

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

test('2012219 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 2012219)
  assert.ok(index.length / 3 < 12000)
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Mount Carmel has a ridge between low sloping aisles, unequal crowns and a stepped annex', () => {
  near(top(10.55 - .01837 * 20, 20), 21.715)
  near(top(2.76, 2.88), 25.26)
  near(top(18.455, 2.88), 26.45)
  near(top(-3, 34), 6.79)
  near(top(-3, 40), 10.89)
  assert.equal(top(-3, 17), undefined)
})
test('three entrance leaves and the five gallery arches sit behind the towers', () => {
  for (const x of [7.31, 10.61, 13.91]) near(hit(x + .47, 1.5).d, .68)
  for (let i = -2; i <= 2; i++) assert.equal(hit(10.61 + 1.77 * i, 8.53).kind, 9.375)
  near(hit(2.76, 13).d, -.211)
  near(hit(10.61, 12.68).d, 1.006)
})
