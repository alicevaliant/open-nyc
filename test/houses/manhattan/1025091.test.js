import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1025091.js'
import spec from '../../../surveys/1025091.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('339 West 47th: falling roof, high corner, twin rises and rear drop', () => {
  for (const [x, d, y] of [[2, 2, 12.588], [6, 3, 14.87], [4, 8, 12.95],
    [4, 13, 12.9], [6, 16, 12.154], [6, 19, 8.96], [2, 25, 11.52]]) {
    const hit = top(x, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(0.35, 26), undefined)
})

test('339 West 47th: paired inset doors, four roundels and a rose between the side lights', () => {
  for (const x of [3.42, 4.1]) near(front(x, 2.45).depth, 0.13)
  for (const x of [3.01, 3.61, 4.21, 4.81]) near(front(x + 0.14, 6.34).depth, 0.12)
  for (const x of [1.41, 6.17]) near(front(x, 7.21).depth, -0.06)
  near(front(3.86, 10.51).depth, 0.16)
  near(front(2.29, 4.26).depth, -0.31)
})

test('339 West 47th Street: packed extent, pedestrian clearance and triangle budget', () => {
  assert.ok(index.length / 3 <= 12000)
  for (const { x, y, z } of points) {
    assert.ok(y >= -0.651 && y <= 14.871 && z >= -0.34 && z <= 28.17)
    assert.ok(x > -0.001 && x < 8.18)
    if (y < 2.4) assert.ok(z >= -0.231)
  }
  assertTriangleAreas(points, index, 1e-9, 'collapsed triangle')
})
