import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1044768.js'
import spec from '../../../surveys/1044768.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Actual street edge, depth increasing toward the back.
const points = [], span = Math.hypot(-19, -11)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (8486 * TILE) / 4096
  const z = position[i + 2] + (12850 * TILE) / 4096
  points.push(new Vector3((-19 * x - 11 * z) / span, position[i + 1] + 0.68, (19 * z - 11 * x) / span))
}

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)


test('346 East 69th: steep crown over the square belfry, short rakes and lower nave', () => {
  for (const [x, d, h] of [
    [4.97, 2.27, 25.76], [5.05, 2.27, 25.76], [5.97, 2.27, 23.06], [3.7, 0.19, 20.3],
    [1.5, 1, 11.629], [8.6, 2.4, 12.733], [1.5, 3.8, 10.28], [4.4, 5.3, 10.28],
    [4.6, 10, 11.08], [4.4, 14.58, 11.1], [4.35, 18.8, 11.14], [-0.6, 22, 10.28],
  ]) near(top(x, d).height, h)
  assert.equal(top(9.4, 22), undefined)
  assert.equal(top(4.3, 23.18), undefined)
})

test('paired lights, oculus and three narrow belfry recesses', () => {
  for (const x of [0.96, 2.32, 7.39, 8.73]) near(front(x, 3.14).depth, 0.18)
  for (const x of [1.68, 8.13]) {
    for (const sign of [-1, 1]) {
      const light = front(x + sign * 0.4, 7.52)
      assert.equal(light.kind, 9.375)
      near(light.depth, 0.21)
    }
    near(front(x, 7.52).depth, 0)
    near(front(x, 8.33).depth, -0.088)
  }
  near(front(4.97, 7.54).depth, 0.29)
  near(front(4.97, 8.33).depth, -0.09)
  near(front(4.97, 8.49).depth, -0.18)
  near(front(5.09, 13.22).depth, 0.23)
  for (const x of [4.17, 5.11, 5.98]) near(front(x, 17.95).depth, 0.53)
})

test('the hood springs from both caps and projects beyond the circular rim only above the eye', () => {
  for (const side of [-1, 1]) {
    near(front(4.97 + side * 1.17, 7.48).depth, -0.45)
    near(front(4.97 + side * 0.82, 8.36).depth, -0.45)
    near(front(4.97 + side * 0.82, 6.72).depth, 0)
  }
  near(front(4.97, 8.7).depth, -0.45)
  near(front(4.97, 8.92).depth, 0)
  near(probe([4.97, 7.54, -0.32], [0, 1, 0]).height, 8.57)
  for (const x of [3.49, 6.51]) near(front(x, 7.09).depth, -0.36)
})

test('the canopy braces have an underside and end at projecting blocks', () => {
  for (const x of [3.43, 6.51]) {
    near(probe([x, 2, -0.645], [0, 1, 0]).height, 3.224)
    near(front(x, 3.51).depth, -1.046)
  }
})

test('canopy, paneled leaves, tablets and pavement clearance', () => {
  for (const x of [3.49, 6.51]) near(front(x, 6.32).depth, -0.324)
  near(front(4.52, 1.35).depth, 0.518)
  near(front(4.97, 3.69).depth, -1.09)
  near(top(5, -0.63).height, 3.888)
  near(probe([5, 1, -0.63], [0, -1, 0]).height, 1 / 6)
  assert.ok(index.length / 3 < 4200)
  for (const { x, y, z } of points) {
    assert.ok(x >= -0.805 && x < 9.937 && y <= 25.761 && z < 23.069)
    assert.ok(z > (y < 3 ? -0.86 : -1.10))
  }
  assertTriangleAreas(points, index, 1e-9)
})
