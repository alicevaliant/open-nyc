import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe, assertTriangleAreas } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/bronx/2000227.js'
import spec from '../../../surveys/2000227.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
const hit = meshProbe(points, index, detail)
const front = (x, y) => hit([x, y, -5], [0, 0, 1]).z
const above = (x, d) => hit([x, 25, d], [0, -1, 0])
function near(value, expected, tolerance = 0.01) {
  assert.ok(Math.abs(value - expected) < tolerance, `${value} vs ${expected}`)
}

test('421 East 136th: high left entry, bowed parlor grille and two separate barred cellar lights', () => {
  near(above(1.08, -0.45).y, 2.38, 0.05)
  assert.ok(above(1.08, -3.2).y < above(1.08, -2).y)
  assert.ok(front(1.08, 3.45) > 0.12)
  for (const x of [3.07, 4.31]) {
    assert.ok(front(x + 0.08, 1.36) > front(x, 1.36) + 0.08)
    // Sample across the bars: the grille stands further out at the foot,
    // but both halves still admit sight lines through to recessed glazing.
    const slice = y => Array.from({ length: 21 }, (_, i) => front(x + (i - 10) * 0.022, y))
    const low = slice(3.42), high = slice(4.7)
    assert.ok(Math.max(...low) > 0.1 && Math.max(...high) > 0.1)
    assert.ok(Math.min(...low) < Math.min(...high) - 0.1 && Math.min(...high) < -0.05)
  }
  near(front(3.71, 1.36), 0, 0.04)
})

test('421: both upper trios have a projecting unit at the center sash only', () => {
  for (const sill of [6.74, 10.04]) {
    for (const x of [0.99, 2.56, 4.13]) {
      assert.ok(front(x, sill + 0.74) > 0.08)
      const foot = front(x, sill + 0.2)
      assert.ok(x === 2.56 ? foot < -0.05 : foot > 0.05)
    }
  }
})

test('421: high cap, sloping deck and skew party lines', () => {
  near(above(2.5, 0.05).y, 14.725, 0.05)
  for (const d of [1, 6, 12.2]) near(above(2.5, d).y, 13.174 - 0.0433 * d)
  assert.equal(above(2.5, 12.4), undefined)
  for (const { x, z: d } of points) {
    const u = x + 14 * d / 318
    if (d > 0) assert.ok(u >= -0.002 && u < 5.281)
  }
  assertTriangleAreas(points, index, 1e-8)
})
