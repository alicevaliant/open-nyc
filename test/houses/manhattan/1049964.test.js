import test from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Batch } from '../../../src/tiles.js'
import { draw } from '../../../src/houses/manhattan/1049964.js'
import spec from '../../../surveys/1049964.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('East 84th: steep skew roof with a distinct eastern spire', () => {
  near(top(3, 12).height, 17.52 - 1.4 * (5.89 + 0.16 * 12 / 29.9 - 3))
  near(top(9, 20).height, 17.52 - 1.4 * (9 - 5.89 - 0.16 * 20 / 29.9))
  assert.ok(top(9.88, 0.58).height > 22)
  near(top(1.6, 0.52).height, 12.427)
  assert.equal(top(0, 12), undefined)
})

test('the rose, projecting door leaf and eastern light lie on different planes', () => {
  near(front(6.17, 9.96).depth, 0.124)
  const rose = front(6.17, 9.89)
  near(rose.depth, 0.23)
  assert.equal(rose.kind, 9.375)
  near(front(5.3, 2.1).depth, -0.514)
  near(front(9.67, 7.24).depth, -0.66)
  assert.equal(top(6, -1.5), undefined)
})

test('main door has five glazed lights; east fanlight has a cross inside a raised star', () => {
  const lights = [-4, -2, 0, 2, 4]
  for (const i of lights) assert.equal(front(5.82 + 0.19 * i, 4.04).kind, 9.375)
  for (const i of [-3, -1, 1, 3]) near(front(5.82 + 0.19 * i, 4.04).depth, -0.548)
  near(front(9.88, 2.65).depth, -0.57) // cross
  near(front(9.88, 2.915).depth, -0.6) // upper horizontal of star
  assert.equal(front(9.88, 3.03).kind, 9.375)
})

test('reveal steps back to the door while the rose hood projects past the rim', () => {
  const jamb = [4.62, 4.70, 4.78].map(x => front(x, 2).depth)
  assert.ok(jamb[0] + 0.08 < jamb[1] && jamb[1] + 0.08 < jamb[2])
  near(front(5.3, 1.55).depth, -0.562)
  near(front(5.91, 11.37).depth, -0.07)
  near(front(5.91, 12.88).depth, -0.19)
  near(front(0.94, 5.79).depth, -0.61)
})

test('finite nondegenerate packed mesh within the individual study budget', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
