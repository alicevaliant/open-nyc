import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe, assertTriangleAreas } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/bronx/2000230.js'
import spec from '../../../surveys/2000230.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
const hit = meshProbe(points, index, detail)
const front = (x, y) => hit([x, y, -5], [0, 0, 1]).z
const above = (x, d) => hit([x, 25, d], [0, -1, 0])
function near(value, expected, tolerance = 0.01) {
  assert.ok(Math.abs(value - expected) < tolerance, `${value} vs ${expected}`)
}

test('415 East 136th: transom above the raised door, two separate flat parlor caps', () => {
  near(above(0.9, -0.45).y, 2.35, 0.05)
  assert.ok(front(0.76, 3.53) > 0.08 && front(0.9, 4.86) > 0.08)
  for (const x of [2.5, 3.69]) {
    assert.ok(front(x, 4.45) > 0.08 && front(x, 5.25) > 0.08)
    assert.ok(front(x, 5.58) < -0.05)
  }
  near(front(3.1, 5.58), 0, 0.04)
})

test('415: middle tier has three arches; only the center hood rises above the top sash heads', () => {
  for (const x of [0.95, 2.26, 3.69]) {
    assert.ok(front(x, 7.5) > 0.08 && front(x, 10.56) > 0.08)
  }
  for (const x of [0.95, 3.69]) {
    assert.ok(front(x, 8.8) > 0.04)
    assert.ok([8.96, 9.04, 9.12, 9.2].some(y => front(x, y) < -0.04))
    near(front(x, 12.32), 0, 0.03)
  }
  assert.ok(front(2.26, 9.2) > 0.01 && front(2.26, 9.5) < -0.04)
  assert.ok(front(2.26, 12.32) < -0.04)
})

test('415: coping stands above a shallow rear-falling deck kept inside both skew seams', () => {
  near(above(2.5, 0.05).y, 14.48, 0.05)
  for (const d of [1, 6, 12.2]) near(above(2.5, d).y, 13.167 - 0.03428 * d)
  assert.equal(above(2.5, 12.4), undefined)
  for (const { x, z: d } of points) {
    const u = x + 3 * d / 281
    if (d > 0) assert.ok(u >= -0.002 && u < 4.662)
  }
  assertTriangleAreas(points, index, 1e-8)
})
