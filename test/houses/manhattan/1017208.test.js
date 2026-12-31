import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1017208.js'
import spec from '../../../surveys/1017208.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 60, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Park Avenue: full-width lip, terrace and narrow setback roof, conical cap, low yard', () => {
  for (const [x, d, y] of [[3, 0.2, 26.87], [2, 2.1, 26.12], [0.2, 6, 29.84], [1.5, 7, 26.12],
    [5, 9, 30.7], [4.85 - 0.041 * 14.85, 14.85, 39.25], [4, 19.7, 32.04], [3, 21, 4.94]]) {
    const hit = top(x, d)
    near(hit.height, y)
    if (d > 1) assert.equal(hit.kind, 5)
  }
  assert.equal(top(7.3, 29), undefined)
})

test('Park Avenue: five louver stacks, recessed left panes and glazed right strip, covered entry', () => {
  for (const y of [4.51, 10.81, 15.7, 20.11, 23.75]) near(front(2.7, y).depth, 0.17)
  for (const y of [8.05, 12.95, 17.9, 21.54, 25.2]) near(front(1.1, y).depth, -0.34)
  near(front(3.86, 18).depth, 0)
  near(front(6.42, 18).depth, 0.15)
  near(front(3.25, 1.4).depth, 0.35)
  near(front(2.5, 2.93).depth, -1.75)
})

test('58 Park: narrow side light, continuous cap and transom ends over the outer jamb', () => {
  for (const y of [9.93, 14.475, 26.395]) {
    near(front(5.9, y + 0.19).depth, 0.15)
    assert.equal(front(5.9, y + 0.19).kind, 9.375)
    assert.equal(front(6.16, y + 0.19).kind, 9.375)
    near(front(6.32, y + 0.19).depth, -0.074)
    near(front(6.32, y + 0.05).depth, -0.074)
    near(front(7.35, y + 0.01).depth, 0.055)
    near(front(7.35, y + 0.05).depth, -0.055)
    near(front(7.77, y + 0.05).depth, -0.055)
    near(front(7.77, y + 0.19).depth, 0)
  }
})

test('58 Park: no low projection into the walk or collapsed packed faces', () => {
  assert.ok(index.length / 3 <= 12000)
  for (const { x, y, z } of points) {
    assert.ok(y >= -0.651 && y <= 39.251 && z >= -1.751 && z <= 31.36)
    assert.ok(x > -1.165 && x < 7.92)
    if (y < 2.7) assert.ok(z >= -0.011)
  }
  assertTriangleAreas(points, index, 1e-9, 'collapsed triangle')
})
