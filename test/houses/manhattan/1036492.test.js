import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1036492.js'
import spec from '../../../surveys/1036492.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Actual street edge, depth increasing toward the back.
const points = [], span = Math.hypot(-23, -13)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (6153 * TILE) / 4096
  const z = position[i + 2] + (11295 * TILE) / 4096
  points.push(new Vector3((-23 * x - 13 * z) / span, position[i + 1] + 0.68, (23 * z - 13 * x) / span))
}

const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)


test('116 East 55th: slate pitch, dormers and drops on the tapered lot', () => {
  for (const [x, depth, h] of [
    [4, 0.91, 12.703], [4, 2.7, 15.621], [0.48, 3.3, 19.26], [11, 3.1, 19.26],
    [3, 6, 17.17], [7.4, 8, 18.68], [2, 11, 20.24], [8, 11, 21.37],
    [4, 15, 21.18], [2, 18, 20.52], [7, 18, 18], [9, 28, 7.11],
  ]) near(top(x, depth).height, h)
  for (const x of [1.99, 5.76, 9.52]) near(top(x, 0.68).height, 13.689)
  assert.equal(top(11.7, 26), undefined)
  assert.equal(top(10.9, 29.82), undefined)
  near(top(-0.2, 29.82).height, 7.11)
})

test('recessed divided lights, paired shutters, gate piers and central door', () => {
  for (const x of [1.739, 5.979, 10.219]) {
    for (const [h, dx] of [[5.29, 1.11], [8.98, 1.015]]) {
      const hit = front(x + 0.19, h)
      near(hit.depth, 0.16)
      assert.equal(hit.kind, 9.375)
      for (const side of [-1, 1]) near(front(x + dx * side, h).depth, -0.074)
    }
  }
  for (const x of [0.36, 2.19, 4.56, 7.4, 9.77, 11.597]) near(front(x, 1.6).depth, -1.33)
  near(front(5.56, 1.6).depth, -1.12)
  near(front(5.61, 1.6).depth, 0.3)
  near(front(4, 11.18).depth, -0.43)
})

test('two six-row tiers with different meeting rails and recessed shutter panels', () => {
  // The unobstructed left bay has two heavier rails below and only one above.
  const x = 1.93
  for (const y of [4.13, 4.61, 5.07, 5.56, 6.02, 8.54, 8.86, 9.24, 9.58, 9.89]) {
    near(front(x, y).depth, 0.117)
    assert.equal(front(x, y - 0.1).kind, 9.375)
  }
  for (const y of [4.61, 5.56, 9.24]) near(front(x, y + 0.025).depth, 0.117)
  for (const y of [4.13, 5.07, 6.02, 8.54, 8.86, 9.58, 9.89]) {
    assert.equal(front(x, y + 0.025).kind, 9.375)
  }
  near(front(2.85, 4.79).depth, -0.115)
  near(front(2.85, 4.92).depth, -0.074)
})

test('raised gate wings, open swept hood and divided dormer crowns', () => {
  for (const x of [4.56, 7.4]) assert.ok(front(x - 0.26, 3).depth < -1)
  near(front(5.98, 2.86).depth, 0)
  near(top(5.98, -0.58).height, 3.26)
  near(top(6.84, -0.58).height, 2.732)
  for (const x of [1.99, 5.76, 9.52]) {
    near(front(x, 13.37).depth, 0.25)
    assert.equal(front(x + 0.09, 13.37).kind, 9.375)
  }
})

test('the court stays inside the curb, no collapsed packed faces', () => {
  assert.ok(index.length / 3 < 5000)
  for (const { x, y, z } of points) {
    assert.ok(x >= -0.31 && x < 11.96 && y <= 21.371 && z < 29.98)
    assert.ok(z >= (y < 3 ? -1.42 : -2.11))
  }
  assertTriangleAreas(points, index, 1e-9)
})
