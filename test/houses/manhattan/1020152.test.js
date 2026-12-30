import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, outwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1020152.js'
import spec from '../../../surveys/1020152.json' with { type: 'json' }

const { position, detail, index } = packHouse(draw, spec)
const points = outwardPoints(position, spec.ring)
const cast = meshProbe(points, index, detail, (p, kind) => ({ h: p.y, z: p.z, kind }))
const roof = (x, d) => cast([x, 65, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('243 East 34th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'face')
})

test('243 East 34th: arches, left door landing and projecting center balcony', () => {
  near(front(1.32, 2.71).z, -0.33)
  for (const x of [1.32, 3.52, 5.76]) {
    assert.equal(front(x, 3.19).kind, 9.375)
    assert.equal(front(x + 0.55, 3.29).kind, 0)
  }
  near(cast([1.32, 2, 0.48], [0, -1, 0]).h, 0.64)
  near(roof(3.6, -0.85).h, 4.29)
  for (const x of [1.22, 3.26, 5.67]) near(front(x, 5.68).z, -0.17)
  for (const x of [1.3, 3.5, 5.78]) near(front(x, 9.41).z, -0.17)
  for (const x of [1.47, 5.69]) assert.equal(front(x, 12.98).kind, 9.375)
})

test('243 East 34th: mansard, two tilted roofs, raised areas and clipped back corners', () => {
  for (const [x, d, h] of [[1, 1.87, 16.81], [1.5, 5, 15.8765], [3.8, 8, 18.04],
    [4, 15, 15.6615], [3.5, 16, 8.9004], [2, 21, 9.91], [2, 29, 9.1097]]) near(roof(x, d).h, h)
  assert.equal(roof(-1, 29), undefined)
  assert.equal(roof(5.5, 29.5), undefined)
})
