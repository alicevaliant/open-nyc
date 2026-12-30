import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1016921.js'
import spec from '../../../surveys/1016921.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -15], [0, 0, 1])
const top = (x, d) => probe([x, 135, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Fifth at 29th: raised corner, stepped setbacks and two roof enclosures', () => {
  for (const [x, d, y] of [[20, 1, 62.48], [6, 1, 69.57], [20, 3.9, 76.48],
    [20, 5.8, 83.46], [9, 12, 90.53], [20, 19, 97.96], [21, 34, 101.04]]) {
    near(top(x, d).height, y)
  }
  assert.equal(top(25, 46), undefined)
  near(top(18, 46).height, 90.53)
})

test('261: flanking lights splay into the revolving door; grille and colored caps project', () => {
  for (const sign of [-1, 1]) {
    near(front(9 + sign * 1.495, 1.62).depth, 0.54)
    near(front(9 + sign * 2.48, 4.95).depth, -0.37)
    near(front(9 + sign * 2.48, 4.27).depth, -0.244)
    near(front(9 + sign * 1.16, 7.2).depth, 0.005)
  }
  near(front(9, 2.27).depth, 0.19)
  near(front(9, 3.6).depth, -0.235)
  near(front(9, 5.79).depth, -0.06)
  assert.equal(front(9.61, 7.1).kind, 9.375)
  assert.ok(front(9.28, 0.88).depth > 0.7)
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9)
})
