import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe, assertTriangleAreas } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1086876.js'
import spec from '../../../surveys/1086876.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
const hit = meshProbe(points, index, detail)
const front = (x, y) => hit([x, y, -5], [0, 0, 1]).z
const above = (x, d) => hit([x, 25, d], [0, -1, 0])
function near(value, expected, tolerance = 0.01) {
  assert.ok(Math.abs(value - expected) < tolerance, `${value} vs ${expected}`)
}

test('Buckley west: keyed arches over two full-height doors and a shorter center sash', () => {
  for (const x of [1.3, 3.03, 4.8]) {
    assert.ok(front(x, 1.41) > 0.1 && front(x, 2.39) > 0.1)
    assert.ok(front(x, 2.86) < -0.07)
  }
  for (const x of [1.3, 4.8]) assert.ok(front(x, 0.42) > 0.09)
  assert.ok(front(3.03, 0.42) < 0.02)
})

test('Buckley west: three tiers of five recessed lights below a projecting eave and open screen', () => {
  for (const y of [5.92, 9.26, 12.43]) {
    for (const x of [1.25, 2.15, 3.05, 3.95, 4.85]) assert.ok(front(x, y) > 0.12)
    for (const x of [1.7, 2.6, 3.5, 4.4]) assert.ok(front(x, y) < 0.1)
  }
  near(above(3, -0.12).y, 16.5, 0.15)
  assert.ok(points.some(p => p.y > 17 && p.z < 0.8))
  assert.ok(front(3.03, 17) > 1)
})

test('Buckley west: roof masses rise behind the street wall, not at the facade', () => {
  near(above(3, 0.05).y, 16.5, 0.15)
  near(above(3, 4).y, 18.44, 0.45)
  near(above(3, 15).y, 20.75, 0.75)
  assert.equal(above(3, 25), undefined)
  assertTriangleAreas(points, index, 1e-8)
})

test('Buckley west: avoid the mapped overlap with the party wall of 109', () => {
  for (const { x, z: d } of points) {
    if (d > 0) assert.ok(x >= 6 * d / 133 - 0.002, `overlap at x=${x}, d=${d}`)
  }
})
