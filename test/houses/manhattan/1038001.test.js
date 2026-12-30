import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe, assertTriangleAreas } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1038001.js'
import spec from '../../../surveys/1038001.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const points = inwardPoints(position, spec.ring)
const hit = meshProbe(points, index, detail)
const front = (x, y) => hit([x, y, -5], [0, 0, 1]).z
const above = (x, d) => hit([x, 25, d], [0, -1, 0])
function near(value, expected, tolerance = 0.01) {
  assert.ok(Math.abs(value - expected) < tolerance, `${value} vs ${expected}`)
}

test('209 East 48th: left entry under a broad canopy, stacked pairs and left-hand projecting box', () => {
  assert.ok(front(1.18, 1.72) > 0.1)
  for (const x of [1.2, 3]) near(hit([x, 3.4, -0.4], [0, -1, 0]).y, 3.04, 0.05)
  for (const y of [4.31, 7.5]) {
    assert.ok(front(1.18, y) > 0.07 && front(4.17, y) > 0.07)
    near(front(2.55, y), 0, 0.03)
  }
  assert.ok(front(1.18, 6.91) < -0.2 && front(4.17, 6.91) > 0.07)
})

test('209: continuous ribbon with a bracketed box and a shade below the blank parapet band', () => {
  for (const x of [1.18, 2.55, 4.17]) {
    assert.ok(front(x, 10.91) > 0.07)
    near(above(x, -0.3).y, 11.56, 0.05)
    near(front(x, 12.18), 0, 0.03)
  }
  assert.ok(points.some(({ x, y, z }) => x > 1.7 && x < 2.7 && y > 10 && y < 11 && z < -0.3))
})

test('209: sloped main roof drops to the low rear wing', () => {
  near(above(2.5, 0.05).y, 13.505, 0.05)
  for (const d of [1, 6, 13.8]) near(above(2.5, d).y, 13.0532 - 0.06286 * d)
  for (const d of [14.8, 17.3]) near(above(2.5, d).y, 2.61, 0.05)
  assert.equal(above(2.5, 18.1), undefined)
  assertTriangleAreas(points, index, 1e-8)
})
