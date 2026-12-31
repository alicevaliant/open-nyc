import test from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1039815.js'
import spec from '../../../surveys/1039815.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('314 East 53rd: shallow rear roof and two round dormers, not an extra flat storey', () => {
  for (const d of [0.72, 4.25, 7.93]) near(top(2.67, d).height, 11.3 - 0.0325 * d)
  for (const x of [1.26, 3.77]) {
    near(top(x, -0.485).height, 11.06)
    assert.equal(top(x, -0.485).kind, 5)
    near(front(x + 0.065, 10.64).depth, -0.413)
    assert.equal(front(x + 0.065, 10.64).kind, 9.375)
  }
  assert.equal(top(5.15, 7.2), undefined)
  assert.equal(top(5.32, -0.16), undefined)
})

test('two upper sashes shift toward the centre above the lower pair; doorway on the right', () => {
  for (const [x, h] of [[1.02, 7.66], [3.53, 7.65], [0.55, 3.54], [2.78, 4.42]]) {
    near(front(x, h).depth, 0.17)
    assert.equal(front(x, h).kind, 9.375)
  }
  for (const [x, h] of [[0.55, 7.66], [2.61, 7.67], [3.32, 3.93]]) {
    assert.ok(front(x, h).depth <= 0 && front(x, h).depth >= -0.029)
  }
  near(front(3.83, 3.68).depth, 0.113)
  near(top(4.2, -0.63).height, 1.71)
  near(top(4.2, -1.35).height, 1.14)
  assert.equal(top(4.2, -2.68), undefined)
})

test('four-over-four wall sashes, divided lower dormer lights and a stepped white hood', () => {
  for (const [x, b, t] of [[1.085, 6.43, 8], [3.535, 6.43, 8], [0.64, 2.86, 4.99], [2.78, 2.86, 4.99]]) {
    const at = fraction => front(x, b + (t - b) * fraction)
    for (const pane of [1, 3, 5, 7]) assert.equal(at(pane / 8).kind, 9.375)
    for (const bar of [0.25, 0.75]) near(at(bar).depth, 0.136)
    near(at(0.5).depth, 0.092)
  }
  for (const x of [1.26, 3.77]) {
    near(front(x + 0.11, 9.897).depth, -0.466)
    near(front(x + 0.11, 9.97).depth, -0.413)
    near(front(x, 10.95).depth, -0.55)
    near(front(x, 11.04).depth, -0.568)
  }
  near(front(4.54, 3.34).depth, 0.168)
  near(front(4.54, 3.52).depth, 0.113)
  near(front(4.9, 5.13).depth, -0.227)
  near(front(4.9, 5.39).depth, -0.469)
  near(front(4.2, 5.64).depth, -0.572)
})

test('finite nondegenerate packed mesh within the individual study budget', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
