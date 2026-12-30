import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { Triangle } from 'three'
import { draw } from '../../../src/houses/manhattan/1009118.js'
import spec from '../../../surveys/1009118.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('25 East 10th: outer sash, central passage, grille, projecting unit and trim', () => {
  for (const x of [2.2, 4.8, 6.6, 8.5, 10.45, 12.21, 14.83]) {
    for (const y of [3.57, 9.32, 17.43, 26.24]) {
      near(front(x, y).depth, 0.21)
      assert.ok(front(x, y).kind > 9.125)
    }
  }
  near(front(8.42, 1.83).depth, 0.94)
  near(front(2.24, 1.58).depth, -0.018)
  near(front(6.57, 6.12).depth, -0.335)
  near(front(8.33, 5.61).depth, -0.37)
  near(front(8.33, 25.23).depth, -0.35)
})

test('25 East 10th: both notches preserved below setback and raised cap', () => {
  for (const [x, d, y] of [[7, 1, 27.97], [2.55, 3.75, 31.14], [7, 10, 31.14],
    [-1, 19, 27.97], [11, 11, 34.06], [12, 7, 34.14], [11.33, 15.23, 38.28]])
    near(top(x, d).height, y)
  for (const [x, d] of [[2, 12], [14.73, 10.21], [18, 0], [5, -0.5]]) assert.equal(top(x, d), undefined)
  assert.ok(index.length / 3 < 12000)
  for (const { x, y, z } of points) {
    assert.ok(x > -3.15 && x < 17.31 && y >= -0.651 && y < 38.282 && z > -0.39 && z < 24.25)
    if (y < 2.5) assert.ok(z > -0.22)
  }
  for (let i = 0; i < index.length; i += 3)
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
})
