import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1025013.js'
import spec from '../../../surveys/1025013.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -5], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('St. Luke’s: asymmetric roof, rear drop and tower', () => {
  for (const [x, d, y] of [
    [2, 10, 12.84], [10, 10, 12.65], [5.9, 10, 16.3195], [5, 26, 9.2],
    [18, 13, 17.13], [12.7, 24, 7.3], [-1, 21, 7.4],
  ]) {
    near(top(x, d).height, y)
    assert.equal(top(x, d).kind, 5)
  }
  assert.equal(top(16, 22), undefined)
  assert.equal(top(-3, 11), undefined)
  assert.ok(index.length / 3 <= 12000)
  assertTriangleAreas(points, index, 1e-9, 'collapsed triangle')
})

test('St. Luke’s: recessed lights, stairs, crossing and open bell arches', () => {
  near(front(6.09, 8.7).depth, 0.29)
  near(front(2.91, 7.14).depth, -1.53)
  near(front(-2.54, 5.31).depth, -3.092)
  near(top(6.19, -2.72).height, 0.16)
  near(top(-1.67, -0.77).height, 22.67)
  near(top(13.94, -0.5).height, 23.35)
  assert.equal(front(13.94, 20.51), undefined)
  near(front(14.42, 4.12).depth, -2.67)
  near(front(19.62, 7).depth, -2.769)
})
