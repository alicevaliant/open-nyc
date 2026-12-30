import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { draw } from '../../../src/houses/manhattan/1008983.js'
import spec from '../../../surveys/1008983.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Recover the study frame from packed city vertices. Positive z is into the lot.
const points = inwardPoints(position, spec.ring)

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('East 11th: front apron, ridge and slopes, lower wing, high rear strip', () => {
  const shear = spec.fit.shear / spec.fit.depth
  for (const [q, d, y] of [[6, 1.5, 17.9], [9, 5, 19.94], [4, 11, 19.54],
    [10, 13, 22], [17, 21, 19.13], [17, 26, 22.3], [22, 22, 15.386], [23, 27, 17.2]]) {
    const hit = top(q - shear * d, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(27.25, 27), undefined)
})

test('East 11th: asymmetric shutters and arch, canopy above stepped entrance', () => {
  for (const x of [2.32, 3.55, 8.66, 10.57, 15.19, 17.3, 21.76, 23.13, 24.8])
    near(front(x, 7.37).depth, 0.26)
  near(front(9.73, 12.91).depth, -0.025)
  near(front(8.42, 11.64).depth, 0.27)
  near(front(4.22, 11.96).depth, -0.79)
  near(front(18.6, 2.91).depth, -1.68)
  near(front(3.2, 1.9).depth, 0.49)
  near(probe([3.2, 3.67, -4], [0, 0, 1]).depth, -3.57)
  for (let i = 0; i < 3; i++) near(stepHeight(3.2, 0.18 + 0.29 * i), 0.43 - 0.14 * i)
})

function stepHeight(x, out) {
  return probe([x, 2, -out], [0, -1, 0]).height
}

test('125 East 11th Street: packed extent, pedestrian clearance and triangle budget', () => {
  assert.ok(index.length / 3 <= 12000)
  for (const { x, y, z } of points) {
    assert.ok(y >= -0.651 && y <= 22.301 && z >= -3.58 && z <= 30.162)
    assert.ok(x > -0.511 && x < 27.35)
    if (y < 2.35) assert.ok(z >= -2.391)
  }
  assertTriangleAreas(points, index, 1e-9, 'collapsed triangle')
})
