import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1019827.js'
import spec from '../../../surveys/1019827.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('223 East 25th: high box at left, deck valley and sharp rear drop', () => {
  for (const [x, d, y] of [[1.7, 4, 17.71], [3, 4, 13.974], [2, 20.5, 13.248],
    [1, 25, 13.545], [4, 27, 4.96], [-0.2, 28, 4.96]]) {
    const hit = top(x, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(7, 28), undefined)
  assert.equal(top(4, 29.1), undefined)
})

test('carriage leaf, colored transoms, two escape landings and round-headed upper lights', () => {
  near(front(4.29, 1.83).depth, 0.29)
  for (const x of [1.24, 3.84, 5.77]) near(front(x, 3.81).depth, 0.264)
  near(front(4.78, 4.98).depth, -0.98)
  near(front(1.67, 9.41).depth, -0.98)
  near(front(5.73, 9.41).depth, -0.092)
  for (const x of [1.93, 3.855, 5.73]) {
    const hit = front(x - 0.09, 12.35)
    near(hit.depth, 0.19)
    assert.equal(hit.kind, 9.375)
    near(front(x - 0.44, 12.32).depth, -0.05)
  }
})

test('low trim stays close to the wall; the packed model has no collapsed faces', () => {
  for (const { x, y, z } of points) {
    assert.ok(y >= -0.651 && y <= 17.711 && z >= -1.021 && z <= 28.968)
    assert.ok(x >= -0.395 && x <= 7.3)
    if (y < 2.4) assert.ok(z >= -0.13)
  }
  assertTriangleAreas(points, index, 1e-9)
})
