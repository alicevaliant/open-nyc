import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe, assertTriangleAreas } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/bronx/2000226.js'
import spec from '../../../surveys/2000226.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
const hit = meshProbe(points, index, detail)
const front = (x, y) => hit([x, y, -5], [0, 0, 1]).z
const above = (x, d) => hit([x, 25, d], [0, -1, 0])
function near(value, expected, tolerance = 0.01) {
  assert.ok(Math.abs(value - expected) < tolerance, `${value} vs ${expected}`)
}

test('423 East 136th: raised door beside twin round parlor lights and proud keys', () => {
  near(above(1.02, -0.45).y, 2.46, 0.05)
  assert.ok(front(1.02, 3.55) > 0.09)
  for (const x of [2.65, 3.83]) {
    assert.ok(front(x, 4.37) > 0.08 && front(x, 5.25) > 0.08)
    assert.ok(front(x - 0.37, 5.25) < 0.03)
    assert.ok(front(x, 5.58) < -0.07)
  }
  near(front(3.24, 4.37), 0, 0.04)
})

test('423: the hood over the middle light rises above its neighbors on each tier', () => {
  for (const [sash, hood] of [[7.54, 9.45], [10.67, 12.71]]) {
    for (const x of [0.85, 2.28, 3.77]) assert.ok(front(x, sash) > 0.08)
    assert.ok(front(2.28, hood) < -0.06)
    for (const x of [0.85, 3.77]) near(front(x, hood), 0, 0.04)
  }
})

test('423: falling deck behind the coping runs to the oblique rear edge', () => {
  near(above(2.5, 0.05).y, 14.625, 0.05)
  for (const d of [1, 6, 11.5]) near(above(2.5, d).y, 13.115 - 0.05252 * d)
  assert.equal(above(1, 12.48), undefined)
  near(above(4.2, 12.48).y, 13.115 - 0.05252 * 12.48)
  assert.equal(above(4.2, 12.6), undefined)
  assertTriangleAreas(points, index, 1e-8)
})
