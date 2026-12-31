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

test('St. Luke’s: the two narrow side lights sit behind the stone and their bars', () => {
  for (const x of [1.31, 10.67]) {
    for (const y of [6.68, 8.22, 10.2]) {
      const hit = front(x, y)
      assert.equal(hit.kind, 9.375)
      near(hit.depth, 0.16)
    }
    near(front(x, 7.34).depth, 0.132)
    near(front(x + 0.71, 8.22).depth, 0)
  }
  // An oblique sightline enters the opening before meeting its left jamb.
  near(probe([0.91, 8.4, -0.92], [-0.19, 0, 1]).depth, 0.08)
})

test('St. Luke’s: separate wing arches, paired lancets and three upper lights per bay', () => {
  const wing = meshProbe(inwardPoints(position, spec.ring.slice(2)), index, detail)
  const ray = (x, y) => wing([x, y, -5], [0, 0, 1])
  for (const x of [5.74, 9.49]) {
    for (const [dx, y] of [
      [0.2, 2.8], [-0.56, 5.27], [0.56, 5.27], [-0.56, 8.55], [0.56, 8.55],
      [-0.72, 11], [0, 11], [0.72, 11],
    ]) {
      const hit = ray(x + dx, y)
      assert.equal(hit.kind, 9.375)
      near(hit.z, 0.16)
    }
    near(ray(x + 0.36, 11).z, 0)
    near(ray(x, 3.46).z, -0.19)
    near(ray(x, 6).z, -0.19)
    // Both the curved head and the straight upper jamb return into the wall.
    near(wing([x + 0.56, 5.11, -0.92], [0, 0.2, 1]).z, 0.08)
    near(wing([x, 11, -0.92], [0.3, 0, 1]).z, 0.08)
  }
})
