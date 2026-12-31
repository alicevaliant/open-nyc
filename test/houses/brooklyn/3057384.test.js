import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, packHouse, inwardPoints, depthHit } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/brooklyn/3057384.js'
import spec from '../../../surveys/3057384.json' with { type: 'json' }

test('only the matched building part selects the 3057384 reconstruction', () => {
  const feature = loadHouseFeature(spec)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 3057384))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 3057384 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 3057384), undefined)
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

test('Franklin Avenue: three short triplets, two tall ones and a recessed double door', () => {
  for (const x of [5, 11.35, 17.56]) {
    for (const i of [-1, 0, 1]) {
      near(hit(x + i, 8.13, -3).d, 0.23)
      assert.equal(hit(x + i, 8.13, -3).kind, 9.375)
      if (x !== 11.35) near(hit(x + i, 3.06, -3).d, 0.23)
    }
    near(hit(x + 0.5, 8.13, -3).d, -0.11)
  }
  for (const x of [10.9, 11.8]) near(hit(x, 3, -3).d, 0.236)
  near(top(10.7, -1.3), 1.03)
  near(top(10.7, -3.52), 0.38625)
  assert.equal(top(11, -5.3), undefined)
})

test('Bedford: each tall triplet has a stepped sill over three sunken panels and low openings', () => {
  for (const x of [5, 17.56]) {
    for (const c of [x - 1, x, x + 1]) {
      near(hit(c, 0.24, -1).d, 0.17)
      near(hit(c + 0.43, 0.24, -1).d, -0.031)
      near(hit(c, 1.72, -1).d, 0.03)
      near(hit(c + 0.43, 1.72, -1).d, -0.085)
      near(hit(c, 2.52, -1).d, -0.18)
      near(hit(c, 2.68, -1).d, -0.23)
    }
  }
})

test('Bedford: the panel under each upper triplet sits behind both its end blocks and cap', () => {
  for (const x of [5, 11.35, 17.56]) {
    near(hit(x, 6.86, -1).d, -0.068)
    near(hit(x - 1.5, 6.86, -1).d, -0.13)
    near(hit(x + 1.5, 6.86, -1).d, -0.13)
    near(hit(x, 7.36, -1).d, -0.2)
  }
})

test('Bedford main hip breaks to a low ridge, notch and two rear levels', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  near(top(8, 2.125), 12.75)
  near(top(10, 7.1), 14.76)
  near(top(7, 12.05), 12.75)
  near(top(11, 13), 7.39)
  near(top(11, 22), 7.39)
  near(top(17, 16), 10.43)
  near(top(20, 24), 4.64)
})
