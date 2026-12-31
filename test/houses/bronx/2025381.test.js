import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/2025381.json' with { type: 'json' }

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
const top = (x, d) => hit(x, 20, d, true)?.y
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('2025381 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 2025381)
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('the south front is a screen, not a full-height roof', () => {
  near(top(4, -0.42), 5.857)
  near(top(4, 0), 3.64)
  near(top(4, 3.7), 3.64)
  near(top(3.66, 6.43), 6.06)
  near(top(3.66, 21), 3.64)
  near(top(10, 16), 4.49)
  near(top(17.3, 25.3), 5.665)
  near(top(23, 28), 4.49)
  assert.equal(top(12, 29.8), undefined)
})

test('Morrison has paired inset leaves, a thin canopy, then a divided transom over the book displays', () => {
  for (const x of [7.83, 8.67]) {
    near(hit(x, 1.37).d, -0.5 - 0.017 * x + 0.322)
    assert.equal(hit(x, 1.37).kind, 9.375)
    near(hit(x, 2.688).d, -0.5 - 0.017 * x - 1.611)
  }
  near(top(5, -1.9), 2.852)
  assert.equal(top(5, -2.4), undefined)
  for (const x of [10.29, 13.1, 15.6, 18.19, 20.73, 23.48]) {
    near(hit(x, 4.05).d, -0.5 - 0.017 * x + 0.101)
    assert.equal(hit(x, 4.05).kind, 9.375)
    assert.equal(hit(x, 2.922).kind, x > 14.64 ? 9.25 : 9.375)
    assert.equal(hit(x, 0.63).kind, 0)
  }
  near(hit(17.2, 4.11).d, -0.837)
  near(hit(18.51, 3.63).d, -0.833)
  near(hit(18.51, 1.92).d, -0.7)
})

test('the paired transoms in bays two, four and six have a second inset frame', () => {
  for (const x of [10.29, 11.37, 15.4, 16.47, 20.59, 21.76]) {
    const wall = -0.5 - 0.017 * x
    near(hit(x, 2.58).d, wall + 0.035)
    near(hit(x, 2.64).d, wall + 0.035)
    near(hit(x, 2.83).d, wall + 0.108)
    near(hit(x, 2.97).d, wall + 0.035)
  }
  for (const x of [13.1, 18.19, 23.48]) {
    near(hit(x, 2.58).d, -0.5 - 0.017 * x + 0.108)
    near(hit(x, 2.97).d, -0.5 - 0.017 * x + 0.108)
  }
})

test('each leaf steps back from a crossbar to a framed light, with glass above the door head', () => {
  for (const x of [7.74, 8.63]) {
    const wall = -0.5 - 0.017 * x
    near(hit(x, 1.03).d, wall + 0.176)
    near(hit(x, 1.94).d, wall + 0.322)
    near(hit(x, 2.04).d, wall + 0.28)
    near(hit(x, 2.17).d, wall + 0.249)
    near(hit(x, 2.31).d, wall + 0.387)
    assert.equal(hit(x, 2.31).kind, 9.375)
  }
})
