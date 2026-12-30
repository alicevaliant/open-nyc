import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/brooklyn/3000259.js'
import spec from '../../../surveys/3000259.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 170, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('340 Jay: lower court, raised roof plant and projecting room stop at the mapped tower', () => {
  assert.ok(index.length <= 36000)
  near(top(24, 10).height, 26.85)
  near(top(10, 22).height, 32.46)
  near(top(30, 34).height, 13.16)
  near(top(66, 2.6).height, 9.91)
  assert.equal(top(60, 38), undefined)
})

test('Adams: three ribbon banks, post line and lobby behind the clear drive', () => {
  for (const x of [46.37, 55.32, 64.44]) assert.equal(front(x, 7.8).kind, 9.375)
  near(front(65.25, 2.24).depth, 4.09)
  near(front(62.8, 2.24).depth, 7.97)
  near(probe([62.8, 1, 2.4], [0, 1, 0]).height, 4.3)
  assert.equal(front(69.5, 15.5).kind, 9.375)
})
