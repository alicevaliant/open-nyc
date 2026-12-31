import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, packHouse, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/brooklyn/3055034.js'
import spec from '../../../surveys/3055034.json' with { type: 'json' }

test('only the matched building part selects the 3055034 reconstruction', () => {
  const feature = loadHouseFeature(spec)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3055034))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3055034 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3055034), undefined)
})

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, up = false) {
  return depthHit(points, index, detail, [x, y, d], up ? [0, -1, 0] : [0, 0, 1])
}
const top = (x, d) => hit(x, 70, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('Clinton Avenue sash recesses and the boarded arch between roundels', () => {
  for (const [x, y] of [[2.9, 1.55], [7.1, 1.65], [3.5, 6.04], [5.19, 6.06], [6.67, 6.19],
    [1.63, 9.61], [5.01, 9.59], [8.17, 9.66]]) near(hit(x, y, -1).d, 0.21)
  for (const x of [3.08, 7.14]) near(hit(x, 3.69, -1).d, -0.066)
  for (const x of [4.329, 6.045]) assert.ok(hit(x, 6.7, -1).d < -0.25)
  near(hit(5.08, 3.6, -1).d, -0.034)
  near(hit(5.085, 4.175, -1).d, -0.234)
})

test('inclined sill supports, relieved roundels and a separate carved crest on Clinton', () => {
  for (const x of [3.08, 7.14]) {
    near(hit(x, 0.81, -1).d, -0.135)
    for (const s of [-1, 1]) {
      const support = x + s * 0.606
      assert.ok(hit(support, 0.78, -1).d > hit(support, 0.95, -1).d)
      near(hit(support, 0.95, -1).d, -0.272)
      near(hit(x + s * 0.45, 3.69, -1).d, -0.218)
    }
  }
  near(hit(5.18, 8.45, -1).d, -0.327)
  near(hit(5.18, 8.9, -1).d, -0.344)
})

test('the near garden arch is recessed through the spring, with its rail below it', () => {
  const bow = inwardPoints(position, spec.ring.slice(2))
  const probe = (x, y) => depthHit(bow, index, detail, [x, y, -0.5], [0, 0, 1])
  for (const y of [1.91, 2.67, 3.36]) {
    const glass = probe(1.61, y)
    near(glass.d, 0.21)
    near(glass.kind, 9.25)
  }
  near(probe(1.61, 2.38).d, 0.115)
  near(probe(1.61, 3.735).d, -0.154)
  near(probe(2.106, 3.825).d, 0)
})

test('cross hip, three stacks, two low wings and the mapped southern bow', () => {
  near(top(5.11, 10), 15.15)
  near(top(5.1, 7.1), 17.66)
  near(top(5.1, 15.2), 17.73)
  near(top(3, 30.5), 15.51)
  near(top(-3.8, 4.2), 8.42)
  near(top(-4.2, 20.9), 8.03)
  assert.ok(top(12.46, 11.4) > 11.91)
  assert.equal(top(12.46, 4), undefined)
  assert.equal(top(-3.6, 27), undefined)
  near(top(5, -6.12), 0)
  near(top(5, -8.03), -0.685)
  assert.equal(top(5, -10), undefined)
  assert.ok(points.every((v) => v.z > -9.83))
})

test('bounded, finite mesh with no collapsed triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
