import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/2018252.json' with { type: 'json' }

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

test('2018252 uses one exact polygon and does not transfer to an edited ring', () => {
  assert.equal(spec.bin, 2018252)
  const ring = matches[0]
  ring[1].x++
  assert.equal(fit(feature, [ring], spec.bin), undefined)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Bainbridge has five smaller upper lights above the four flanking the portico', () => {
  for (const x of [2.17, 4.77, 7.24, 10.01, 12.55]) {
    const pane = hit(x, 4.63)
    near(pane.d, 0.121)
    assert.equal(pane.kind, 9.375)
    near(hit(x + 0.494, 4.64).d, -0.107, 0.013)
  }
  for (const x of [2.18, 4.69, 9.91, 12.48]) assert.equal(hit(x, 2.12).kind, 9.25)
  near(hit(7.1, 1.31).d, 0.083)
  near(hit(7.675, 2.24).d, 0.092)
  near(hit(5.95, 1.92).d, -1.607)
  near(top(7.1, -2.54), 0.181)
  near(top(7.1, -1.72), 4.074)
  assert.equal(top(7.1, -2.8), undefined)
})

test('Bainbridge shutter rails cross two recessed fields at different heights', () => {
  // Outer upper pair, lower left and the pair directly over the porch.
  for (const [x, rail] of [[4.22, 4.89], [5.32, 4.89], [1.48, 2.604], [6.69, 4.692], [7.8, 4.692]]) {
    near(hit(x, rail).d, -0.131)
    for (const offset of [-0.19, 0.19]) near(hit(x, rail + offset).d, -0.107)
  }
  for (const [x, mid, bar] of [[4.77, 4.758, 0.094], [2.18, 2.32, 0.125]]) {
    near(hit(x, mid + 0.14).d, 0.076)
    near(hit(x, mid - 0.14).d, 0.121)
    for (const sign of [-1, 1]) {
      near(hit(x + sign * bar, mid + 0.14).d, 0.039)
      near(hit(x + sign * bar, mid - 0.14).d, 0.084)
    }
  }
})

test('the portico rake and base moulding project beyond the gable field', () => {
  near(hit(7.1, 3.852).d, -1.903)
  near(hit(7.1, 3.56).d, -1.767)
  near(hit(7.1, 3.19).d, -1.875)
})

test('the measured ridge lies between two lower pitches and two higher end stacks', () => {
  near(top(7.1, 2), 7.288, 0.045)
  near(top(7.1, 5.336), 9.474, 0.012)
  near(top(7.1, 8.1), 7.728, 0.035)
  near(top(1.24, 5.2), 10.434)
  near(top(13.61, 4.9), 10.569)
})
