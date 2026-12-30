import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1013557.js'
import spec from '../../../surveys/1013557.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('West 34th: shoulder, triangular crown, setback parapet and lower rear roof', () => {
  for (const [x, d, h] of [[1.1, 0.26, 19.08], [5.98, 0.33, 21.39], [3, 0.83, 18.25],
    [1.1, 1.71, 22.22], [2.2, 1.59, 22.74], [8.2, 5, 21.13], [3.5, 6.2, 22.96],
    [8.2, 10, 18.11], [5.3, 17.15, 16.38], [4, 17.4, 19.78], [6, 25, 18.11]]) {
    const hit = top(x, d)
    near(hit.height, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(11.8, 25), undefined)
  assert.equal(top(3, 27.5), undefined)
})

test('West 34th: double portals, deep arched screen and seven smaller arches', () => {
  for (const x of [4.5, 7.46]) {
    near(front(x, 1.01).depth, 0.34)
    assert.equal(front(x + 0.11, 3.42).kind, 9.375)
    near(front(x, 3.97).depth, -0.19)
  }
  for (const x of [1.52, 10.49]) {
    for (const y of [6.13, 9.01, 11.98]) near(front(x + 0.09, y).depth, 0.162)
  }
  near(front(5.49, 9.13).depth, 0.418)
  near(front(6.19, 13.2).depth, 0.48)
  near(front(5.98, 14.02).depth, -0.096)
  for (const x of [1.46, 3.4, 4.69, 5.98, 7.27, 8.56, 10.49]) {
    near(front(x + 0.07, 17.25).depth, 0.205)
    assert.equal(front(x, 17.25).kind, 9.375)
  }
  near(front(1.46, 15.907).depth, 0.074)
  near(front(5.98, 15.907).depth, 0.074)
})

test('packed triangles stay in bounds and leave the sidewalk clear', () => {
  assert.ok(index.length <= 12000 * 3)
  for (const { x, y, z } of points) {
    assert.ok(x >= -0.378 && x <= 11.958)
    assert.ok(y >= -0.651 && y <= 22.961 && z <= 27.342)
    if (y < 2.4) assert.ok(z >= -0.196)
  }
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
