import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1048645.js'
import spec from '../../../surveys/1048645.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('East 82nd: shallow front drain, two raised patches and a ridge behind', () => {
  for (const [x, d, h] of [[4, 1, 9.41], [8, 4, 9.24], [1.5, 8, 11.46], [7, 6, 11],
    [1, 14, 8.927], [5.705, 15, 10.486], [8.705, 22, 9.397], [10.5, 28, 8.927]]) {
    const hit = top(x, d)
    near(hit.height, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(0.25, 28), undefined)
  assert.equal(top(5, 29.7), undefined)
})

test('six high sashes; divided main lights between solid recessed entries', () => {
  for (const x of [0.72, 2.6, 4.58, 6.58, 8.46, 10.35]) {
    near(front(x, 7.1).depth, 0.18)
    assert.equal(front(x, 7.1).kind, 9.375)
    near(front(x, 6.31).depth, -0.125)
  }
  for (const x of [2.49, 4.52, 6.44, 8.31]) {
    near(front(x, 3.62).depth, 0.18)
    near(front(x, 0.48).depth, 0.18)
  }
  for (const x of [0.61, 10.3]) near(front(x, 3.6).depth, 0.25)
  for (const x of [2.14, 11.342 - 2.14]) near(probe([x, 3, -1.15], [0, -1, 0]).height, 2.05 * 10 / 12)
  near(top(1, -1.16).height, 2.05)
  near(top(5, -0.63).height, 2.05)
})

test('packed triangles stay in bounds and leave the sidewalk clear', () => {
  assert.ok(index.length <= 12000 * 3)
  for (const { x, y, z } of points) {
    assert.ok(x >= -0.001 && x <= 11.343)
    assert.ok(y >= -0.651 && y <= 11.461 && z <= 29.584)
    if (y < 2.4) assert.ok(z >= -1.69)
  }
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
