import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/brooklyn/3000261.js'
import spec from '../../../surveys/3000261.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 50, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Pearl Street: full front roof, stepped parapet, raised rear and low strip', () => {
  for (const [x, d, y] of [[5, 3.8, 28.96], [10, 18.5, 37.37], [5, 30, 6.25], [23, 30, 7.56],
    [2, 0.29, 29.7], [15.56, 0.29, 31.15], [16, 12, 43.39]]) near(top(x, d).height, y)
  assert.equal(top(25, 31.7), undefined)
  near(top(4, 31.7).height, 6.25)
})

test('Three steps rise to three recessed doors, with divided transoms and stone jambs', () => {
  for (const [i, d] of [0.12, 0.41, 0.72].entries()) {
    near(probe([15.52, 1.1, d], [0, -1, 0]).height, (i + 1) * 0.145)
  }
  for (const x of [14.48, 15.52, 16.56]) {
    near(front(x, 1.8).depth, 0.906)
    assert.equal(front(x, 1.8).kind, 9.375)
    near(front(x, 3.2).depth, 0.906)
  }
  for (const x of [13.18, 17.86]) near(front(x, 1.64).depth, 0)
  for (const x of [13.87, 15.72, 17.57]) {
    near(front(x, 8.12).depth, 0.16)
    assert.equal(front(x, 8.12).kind, 9.375)
  }
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9)
})
