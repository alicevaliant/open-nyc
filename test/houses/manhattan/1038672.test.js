import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1038672.js'
import spec from '../../../surveys/1038672.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const [a, b] = spec.ring, u = b[0] - a[0], v = b[1] - a[1], w = Math.hypot(u, v)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((u * x + v * z) / w, position[i + 1] + 0.68, (v * x - u * z) / w))
}
const cast = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const top = (x, d) => cast([x, 60, d], [0, -1, 0])
const front = (x, y) => cast([x, y, -8], [0, 0, 1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('sound packed triangles within the individual study budget', () => {
  assert.ok(index.length < 3 * 12000)
  assertTriangleAreas(points, index, 1e-9, 'collapsed triangle')
})

test('304 East 44th: offset penthouses, radial cap, notch and low rear strip', () => {
  for (const [x, depth, h] of [
    [4, 4, 24.67], [17, 12, 24.67], [18, 4.5, 30.12], [9, 12, 28.09], [3.025, 13.87, 34.875],
    [2, 20, 22.24], [7, 22, 21.3], [11, 26, 24.02], [4, 29, 4.71],
  ]) near(top(x, depth).height, h)
  assert.equal(top(18, 19), undefined)
  assert.equal(top(4, 31), undefined)
})

test('44th Street: grilles, high portal and secondary entrance below the three recessed stacks', () => {
  for (const x of [3.1, 11.86]) near(front(x, 2.06).depth, 0.13)
  near(front(3.11, 3.87).depth, 0.13)
  near(front(11.86, 3.87).depth, 0)
  near(front(7.53, 1.48).depth, 0.88)
  near(front(14.24, 1.06).depth, 0.12)
  for (const x of [2, 6.22, 10.39]) {
    for (const y of [9.32, 12.15, 16.4]) {
      const light = front(x, y)
      assert.equal(light.kind, 9.375)
      near(light.depth, 0.39)
    }
  }
  for (const { y, z } of points) assert.ok(y > 6.85 || z > -0.3)
})
