import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1047422.js'
import spec from '../../../surveys/1047422.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('7 East 95th: garden ledge, full rear bar and taller rear roof box', () => {
  for (const [x, d, h] of [[0.85, 6, 11.96], [2.36, 6, 21.99], [6.23, 6, 21.67],
    [-6.4, 19, 21.67], [6.23, 24, 24.89], [7.5, 27.6, 21.67]]) {
    const hit = top(x, d)
    near(hit.height, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(-5, 12), undefined)
  assert.equal(top(-10, 20), undefined)
  near(top(-10, 17).height, 21.67)
})

test('fanlight, shadowed lower sills and varying depth through the upper arcade', () => {
  near(front(1.63, 2.6).depth, 0.369)
  near(front(1.67, 4.68).depth, 0.42)
  near(front(0.93, 4.85).depth, -0.137)
  for (const x of [4.44, 7.88]) {
    near(front(x, 2.01).depth, -0.214)
    near(front(x, 2.58).depth, 0.25)
  }
  for (const x of [1.36, 4.28, 7.38]) {
    const light = front(x + 0.15, 8.55)
    near(light.depth, 0.23)
    assert.equal(light.kind, 9.375)
    near(front(x, 6.72).depth, -0.27)
  }
})

test('the west gallery and the oculus row above it lie in different planes', () => {
  const side = (u, h) => probe([-4, h, (16.224 - u) * 0.99982], [1, 0, 0])
  for (const x of [2.32, 5.43, 8.37, 11.52, 14.54])
    assert.equal(side(x + 0.12, 8.49).kind, 9.375)
  for (const x of [8.12, 10.05, 11.93, 13.76]) assert.equal(side(x, 15.09).kind, 9.375)
  assert.equal(side(8.77, 15.09).kind, 0)
  for (const { x, y, z } of points) {
    assert.ok(x >= -10.42 && x <= 9.321 && y >= -0.651 && y <= 24.891 && z <= 28.355)
    if (y < 2.4) assert.ok(z >= -0.22)
  }
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})
