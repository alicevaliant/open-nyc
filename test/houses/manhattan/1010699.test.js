import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1010699.js'
import spec from '../../../surveys/1010699.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 80, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Christopher: forward terrace, shoulder, core and notched back', () => {
  for (const [x, d, y] of [[7, 1, 46.63], [7, 6, 50.5], [17, 6, 61.22], [16, 10, 55.27],
    [23, 12.6, 56.5], [12, 15, 53.86], [22, 20, 46.63], [12, 22.4, 46.63]]) {
    const hit = top(x, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(23, 22.4), undefined)
  assert.equal(top(2, 13), undefined)
})

test('Christopher: four shafts and asymmetric triple groups read as separate recesses', () => {
  for (const y of [8.65, 19.71, 33.52]) {
    for (const x of [7.26, 11.83, 14.94, 16.92, 18.86, 20.84, 22.9, 24.95, 28.54]) {
      near(front(x, y).depth, 0.16)
      assert.equal(front(x, y).kind, 9.375)
    }
    near(front(17.89, y).depth, -0.31)
    near(front(26.5, y).depth, 0)
  }
  near(front(33.2, 43).depth, -0.77)
  near(front(16.92, 38).depth, -0.77)
  for (const x of [4.25, 18.1]) near(front(x, 3).depth, 0)
})

test('45 Christopher Street: packed faces stay finite, clear of the shop plane and within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  for (const { y, z } of points) {
    assert.ok(y >= -0.651 && y <= 61.4)
    if (y < 4.22) assert.ok(z > -0.001)
  }
  assertTriangleAreas(points, index, 1e-6)
})
