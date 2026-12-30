import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1080930.js'
import spec from '../../../surveys/1080930.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -5], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('4 West 93rd: setback, low connector and jogs retained', () => {
  assert.ok(index.length <= 36000)
  for (const [x, d, h] of [[4, 2, 22.28], [10, 2, 18.3], [10, 10, 22.28],
    [19, 27, 11.72], [6, 36, 11.72], [5, 42, 25.14], [12, 58, 22.07]]) near(top(x, d).height, h)
  assert.equal(top(19, 34), undefined)
  assert.equal(top(13.8, 46), undefined)
  near(top(13.8, 57).height, 22.07)
})

test('round piers in front of the screen; oculus and divided lights', () => {
  for (const x of [2.3, 5.6]) near(front(x, 2).depth, 0.235)
  near(front(3.93, 2).depth, 2)
  near(front(4.1, 4.92).kind, 9.375)
  near(front(2, 4.92).depth, -0.13)
  near(front(9, 1.2).depth, 0.2)
  near(front(9.98, 1.2).depth, 0.17)
  near(front(10.3, 8).depth, 0.2)
  near(top(4, -0.24).height, 0.46 * 2 / 3)
  assert.equal(top(4, -0.8), undefined)
})
