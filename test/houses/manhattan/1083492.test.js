import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe, assertTriangleAreas } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1083492.js'
import spec from '../../../surveys/1083492.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Greene toward the corner, then its chord and the shorter Broome frontage.
const a = [417, -2072], b = [437, -2103], c = [436, -2108], d = [411, -2124]
const points = inwardPoints(position, [a, b])
const hit = meshProbe(points, index, detail)
const corner = meshProbe(inwardPoints(position, [b, c]), index, detail)
const broome = meshProbe(inwardPoints(position, [c, d]), index, detail)
const front = (face, x, y) => face([x, y, -5], [0, 0, 1]).z
const above = (u, v) => hit([u, 42, v], [0, -1, 0])
function near(value, expected, tolerance = 0.01) {
  assert.ok(Math.abs(value - expected) < tolerance, `${value} vs ${expected}`)
}

test('Gunther: diminishing upper tiers of recessed sash between the Greene and Broome piers', () => {
  for (const [face, pitch, bays] of [[hit, 16.697 / 6, 6], [broome, 13.434 / 5, 5]]) {
    for (const y of [7.87, 13, 17.3, 21.5, 25.13]) {
      for (let i = 1; i < bays; i++) {
        const pier = front(face, i * pitch, y)
        for (const side of [-0.5, 0.5]) assert.ok(front(face, (i + side) * pitch, y) > pier + 0.09)
      }
    }
    const x = pitch * 1.5
    assert.ok(front(face, x, 15.14) < front(face, x, 13) - 0.2)
    assert.ok(front(face, x, 27.1) < front(face, x, 25.13) - 0.4)
  }
})

test('Gunther: convex transom and upper lights, not a flat chamfer with a central mullion', () => {
  // Compare two points within each half of the 2.308 m chord, clear of the center bar.
  for (const y of [4.15, 7.87, 13, 17.3, 21.5, 25.13]) {
    assert.ok(front(corner, 0.83, y) < front(corner, 0.48, y) - 0.07)
    assert.ok(front(corner, 1.47, y) < front(corner, 1.82, y) - 0.07)
  }
  assert.ok(front(corner, 1.15, 11.2) < front(corner, 1.15, 7.87) - 0.25)
})

test('Gunther: inland roof fall and three raised clusters stop short of the adjoining Broome part', () => {
  for (const [u, v] of [[5, 1.5], [5, 10.7], [11.5, 5], [15.8, 10.7]]) {
    near(above(u, v).y, 27.3 - 0.00343846 * (18.35 - u) * v, 0.05)
  }
  for (const [u, v, y] of [[1, 3, 32.28], [1, 10.7, 30.66], [8, 13.7, 36.24]]) {
    near(above(u, v).y, y, 0.25)
  }
  for (const u of [1, 8, 14]) assert.equal(above(u, 15.2), undefined)
  assertTriangleAreas(points, index, 1e-8)
})
