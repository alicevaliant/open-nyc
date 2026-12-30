import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1058350.js'
import spec from '../../../surveys/1058350.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 70, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('West 137th: shallow aisles meet a steep nave and the low, stepped wing', () => {
  for (const [x, d, h] of [[1, 15, 11.11], [7, 8, 15.9], [13.45, 12, 23],
    [20, 8, 15.83], [25, 9, 11.45], [15, 32, 9.15], [10, 28.6, 9.15]]) {
    const hit = top(x, d)
    assert.ok(Math.abs(hit.height - h) < 0.04)
    assert.equal(hit.kind, 5)
  }
  near(top(8.5, 27).height, 23.48)
  assert.equal(top(10, 32), undefined)
  near(top(13.5, 0.1).height, 25.13)
})

test('seven lights and three recessed red doors under a stepped parapet', () => {
  for (let i = -3; i <= 3; i++) {
    const hit = front(13.5 + i * 1.035, 11.39)
    assert.equal(hit.kind, 9.375)
    near(hit.depth, -0.2)
  }
  for (const x of [10.5, 13.5, 16.5]) near(front(x + 0.27, 2.83).depth, -0.136)
  for (const x of [3.55, 22.7]) assert.equal(front(x, 3.1).kind, 9.375)
  near(front(12, 3).depth, -0.935)
  assert.equal(top(13.5, -1.39), undefined)
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9)
})
