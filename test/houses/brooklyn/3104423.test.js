import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, packHouse, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/brooklyn/3104423.js'
import spec from '../../../surveys/3104423.json' with { type: 'json' }

test('only the matched building part selects the 3104423 reconstruction', () => {
  const feature = loadHouseFeature(spec)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3104423))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3104423 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3104423), undefined)
})

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, up = false) {
  return depthHit(points, index, detail, [x, y, d], up ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 30, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('a shallow canopy precedes the steep roof, cross gable, counterpitch and long rear fall', () => {
  near(top(1, 1), 6.923)
  near(top(1, 3), 7.966)
  near(top(2.92, 2.7), 8.71)
  near(top(1, 3.75), 8.708)
  near(top(1, 4.5), 8.158)
  near(top(-1, 18), 7.771)
  assert.equal(top(-1, 12), undefined)
})

test('glazing sits behind the triple sash and grille, with an open balcony above', () => {
  for (const x of [1.06, 1.91, 2.79]) {
    const p = hit(x, 2.41, -3)
    near(p.d, 0.107)
    assert.equal(p.kind, 9.375)
  }
  near(hit(4.75, 2.33, -3).d, 0.123)
  near(hit(3.47, 3.13, -3).d, -0.04)
  for (const x of [2.34, 3.1, 3.87]) near(hit(x, 5.82, -3).d, 2.257)
  near(hit(3.15, 5.21, -3).d, -0.049)
})

test('the apron flares over a stepped drip with two staggered rows of diamond joints', () => {
  near(hit(2.18, 4.37, -1).d, -0.398)
  for (let i = 0; i < 12; i++) {
    const x = (i + 0.5) * 0.49
    // Halfway across each repeat: seam above, tile below.
    near(hit(x, 4.775, -1).d, -0.165)
    near(hit(x, 4.585, -1).d, -0.282)
  }
  near(hit(0.98, 4.775, -1).d, -0.177)
  near(hit(0.98, 4.585, -1).d, -0.27)
})

test('paired scrolls bridge the standards; four door curls converge to the right of centre', () => {
  for (const x of [0.22, 2.06, 3.96, 5.79]) {
    for (const y of [5.35, 5.84, 6.33]) near(hit(x, y, -1).d, -0.083)
  }
  near(hit(4.763, 2.93, -1).d, -0.009)
  near(hit(4.963, 2.935, -1).d, -0.009)
  near(hit(4.98, 2.546, -1).d, -0.017)
})

test('each lower window steps back from a plain sash to a divided upper light', () => {
  for (const x of [1.083, 1.93, 2.777]) {
    near(hit(x, 2.41, -1).d, 0.107)
    near(hit(x, 3.13, -1).d, 0.127)
    near(hit(x - 0.35, 2.41, -1).d, 0.009)
    near(hit(x - 0.35, 3.13, -1).d, 0.047)
  }
})

test('walk-up stops short of the sidewalk; brick posts carry separate finials', () => {
  near(top(4.4, -0.54), 1.47)
  near(top(4.4, -1.25), 0.924)
  near(top(4.4, -2.15), 0.196)
  near(top(3.57, -2.417), 1.984)
  near(top(5.67, -2.417), 1.984)
  for (const p of points) assert.ok(p.z > -2.65 && p.z < 20 && p.y < 8.72)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
