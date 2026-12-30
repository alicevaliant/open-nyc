import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1013560.js'
import spec from '../../../surveys/1013560.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -1], [0, 0, 1])
const top = (x, d) => probe([x, 120, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('311 West 34th: inset portals, blind piers and five paired round-head groups', () => {
  assert.ok(index.length <= 12000 * 3)
  for (const x of [8.15, 12.15, 16.15, 20.15, 24.15]) {
    near(front(x + 0.23, 1.6).depth, 0.55)
    near(front(x, 14.84).depth, 0.23)
    near(front(x, 22.67).depth, -0.7)
    for (const off of [-0.47, 0.47]) assert.equal(front(x + off, 27.12).kind, 9.375)
    near(front(x + 1.72, 25).depth, 0)
  }
  near(top(16, -5.4).height, 4.28)
  assert.equal(top(5, -5.4), undefined)
})

test('311 West 34th: gabled hall, open west notch, flat rear and low shoulders', () => {
  for (const [x, d, h] of [[16, 3.4, 38.89], [18.47, 22, 44.86], [9, 18, 41.39],
    [20, 43, 38.43], [3, 50, 33.66], [12, 57, 33.25]]) {
    const hit = top(x, d)
    assert.equal(hit.kind, 5)
    assert.ok(Math.abs(hit.height - h) < 0.05)
  }
  assert.equal(top(1, 26), undefined)
  assert.equal(top(34, 22), undefined)
})
