import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1001100.json' with { type: 'json' }

const batch = new Batch()
const feature = loadHouseFeature(spec)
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

test('176 Broadway centers the hoods on deep triplets and projects a ledge over the entrance alone', () => {
  for (const c of [4.53, 11.17, 18.005]) {
    for (const dx of [-1.29, 0, 1.29]) near(hit(c + dx, 11.45).kind, 9.375)
    for (const dx of [-.78, .78]) near(hit(c + dx, 11.45).d, -.62)
    near(hit(c, 13.43).d, -.84)
    near(hit(c + 1.52, 13.43).kind, 9.375)
    near(hit(c, 30.6).kind, 9.375)
    near(hit(c, 31.24).d, -.032)
    near(hit(c, 9.16).d, c === 11.17 ? -1.32 : -.62)
  }
  for (const x of [9.11, 11.17, 13.23]) near(hit(x, 8.71).d, -1.15)
})
