import test from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1043977.js'
import spec from '../../../surveys/1043977.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -7], [0, 0, 1])
const top = (x, d) => probe([x, 80, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('210 East 73rd: setbacks, side notches and canopy', () => {
  near(top(2.85, 5).height, 28.08)
  near(top(17, 1.9).height, 28.08)
  near(top(17, 4.1).height, 31.5)
  near(top(17, 23.8).height, 28.08)
  assert.equal(top(2.55, 12), undefined)
  near(top(15.19, -3).height, 3.2)
  near(top(14, -2.71).height, 2.77)
  assert.equal(top(15, -3.85), undefined)
})

test('210 East 73rd: ironwork, door setback, stone head and barred light', () => {
  near(front(15.19, 1.35).depth, 0.232)
  near(front(15.625, 1.46).depth, 0.166)
  near(front(15.19, 2.16).depth, -0.076)
  near(front(17.86, 1.45).depth, -0.08)
  assert.equal(front(17.86, 1.64).kind, 9.375)
  assert.equal(front(15.21, 4.63).kind, 9.375)
})

test('BIN 1043977: finite, non-degenerate packed mesh within the study budget', () => {
  assert.ok(index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
