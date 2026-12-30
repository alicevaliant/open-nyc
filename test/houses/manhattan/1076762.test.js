import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1076762.js'
import spec from '../../../surveys/1076762.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('524 Fort Washington: taper, recesses and high return behind the avenue parapet', () => {
  near(top(4, 0.18).height, 12.38)
  for (const [x, d] of [[3, 1], [8.1, 13], [2, 22], [-2, 25]]) {
    const hit = top(x, d)
    near(hit.height, 11.533 - 0.00421 * d)
    assert.equal(hit.kind, 5)
  }
  near(top(-9, 26.4).height, 14.5)
  for (const [x, d] of [[-8, 20], [8.65, 8], [8.6, 19]]) assert.equal(top(x, d), undefined)
  assert.ok(index.length / 3 < 12000)
  assertTriangleAreas(points, index, 1e-9, 'collapsed triangle')
})

test('524 Fort Washington: two six-light banks, medallion, menorah and portals', () => {
  for (const y of [6.22, 9.48]) {
    for (const x of [1.79, 2.96, 4.08, 5.26, 6.41, 7.51]) {
      const pane = front(x, y)
      assert.equal(pane.kind, 9.375)
      near(pane.depth, 0.206)
    }
    near(front(4.69, y).depth, 0.042)
  }
  near(front(2.12, 2).depth, 0.34)
  near(front(7.12, 2).depth, 0.24)
  near(front(4.64, 8.4).depth, -0.15)
  for (let i = -3; i <= 3; i++) near(front(4.66 + i * 0.23, 11.9).depth, -0.065)
})
