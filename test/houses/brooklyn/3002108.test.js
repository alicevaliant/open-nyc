import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/brooklyn/3002108.js'
import spec from '../../../surveys/3002108.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 170, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('16 Court: two lower shoulders, side wing and narrower cap; rear notch remains open', () => {
  assert.ok(index.length <= 36000)
  near(top(4, 12).height, 62.51)
  near(top(21, 2).height, 63.7)
  near(top(36, 11).height, 89.23)
  near(top(20, 17).height, 137.78)
  assert.equal(top(31, 26), undefined)
})

test('16 Court: the paired rows and gallery give way to two recessed window grids', () => {
  for (let j = 0; j < 12; j++) {
    const y = 21.6 + 3.33 * j
    assert.equal(front(7.43, y).kind, 9.375)
    near(front(8.45, y).depth, -0.16)
    assert.equal(front(9.47, y).kind, 9.375)
    assert.equal(probe([-3, y, 4], [1, 0, 0]).kind, 9.375)
  }
  assert.equal(front(5.4, 62.1).kind, 9.375)
  near(front(17.62, 70.64).depth, 4.337)
  near(front(19.89, 92.53).depth, 6.437)
})
