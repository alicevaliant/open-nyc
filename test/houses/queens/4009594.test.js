import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, packHouse, inwardPoints, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { studiesFor } from '../../../src/study.js'
import { draw } from '../../../src/houses/queens/4009594.js'
import spec from '../../../surveys/4009594.json' with { type: 'json' }

test('only the matched building part selects the 4009594 reconstruction', () => {
  const feature = loadHouseFeature(spec)
  const study = studiesFor(spec.tile.join(','))
  const matches = feature.loadGeometry().filter((ring) => study(feature, [ring], 4009594))
  assert.equal(matches.length, 1)
  assert.equal(study(feature, matches, 4009594 + 1), undefined)
  assert.equal(study(feature, [[...matches[0]].reverse()], 4009594), undefined)
})

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, up = false) {
  return depthHit(points, index, detail, [x, y, d], up ? [0, -1, 0] : [0, 0, 1])
}
const side = (d, y) => 8 - depthHit(points, index, detail, [-8, y, d], [1, 0, 0]).distance
const top = (x, d) => hit(x, 70, d, true)?.y
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.005, `${value} vs ${expected}`)
}

test('the curtain projects from the lobby and steps in at the dark upper panel', () => {
  near(hit(7, 3, -3).d, 0)
  for (const y of [9.95, 14.84, 19.29]) near(hit(7, y, -3).d, -0.69)
  near(hit(7, 20.65, -3).d, -0.51)
  near(hit(41, 20.65, -3).d, -0.12)
  near(top(3, -2.4), 0.154)
  near(top(3, -1), 0.77)
  assert.equal(top(3, -2.6), undefined)
})

test('each corner tier has a projecting diagonal, six lights and two glazing depths', () => {
  for (const [y, h] of [[9.95, 14.84], [14.84, 19.29], [19.29, 23.8]]) {
    const pitch = (h - y) / 6
    near(hit(-0.5, y + 2 * pitch, -3).d, -0.63)
    near(hit(0.4, y + 4 * pitch, -3).d, -0.63)
    near(hit(0.4, y + 2 * pitch, -3).d, -0.53)
    near(hit(0.55, y + pitch / 2, -3).d, -0.15)
    for (let i = 1; i < 6; i++) {
      near(hit(1.75, y + i * pitch, -3).d, -0.475)
      near(hit(1.75, y + (i - 0.5) * pitch, -3).d, -0.42)
    }
    near(hit(6, y + (h - y) / 4, -3).d, -0.565)
    near(hit(6, y + pitch, -3).d, -0.51)
  }
})

test('the 36th Street mullions stop at the fascias and begin with a narrow bay', () => {
  near(side(7.4, 10.15), 3.29)
  near(side(6.4, 10.15), 3.17)
  near(side(4.75, 8.4), 3.15)
  for (const y of [9, 13.85, 18.35, 23.25]) near(side(3, y), 3.36)
})

test('two rails descend the side flight in front of recessed entrance lights', () => {
  near(side(4.5, 1.88), 0.1)
  near(side(4.5, 1.58), 0.2)
  for (const d of [5.5, 8.3]) {
    const height = x => depthHit(points, index, detail, [x, 2.2, d], [0, -1, 0]).y
    near(height(-2.7), 1.615)
    near(height(-3.2), 1.365)
  }
})

test('raised wings enclose two lower roof levels and an oval platform', () => {
  near(top(7, 23), 24.31)
  near(top(12, 17), 19.3)
  near(top(20, 23), 19.63)
  near(top(26, 53), 20.17)
  near(top(36, 44), 27.54)
  near(top(10, 5), 28.62)
})

test('bounded, finite mesh with no collapsed triangles', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
