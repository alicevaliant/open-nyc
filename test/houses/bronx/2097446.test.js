import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/bronx/2097446.js'
import spec from '../../../surveys/2097446.json' with { type: 'json' }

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

test('St. Frances: glazed drum, shallow cap, cross, stepped returns and two wings', () => {
  near(top(-6.73, 11.04).height, 27.34)
  for (const r of [1.29, 3.87, 5.16]) near(top(-6.73 + r, 11.04).height, 19.8 - 0.03216 * r * r)
  for (const [x, depth, h] of [
    [12, 2.5, 10.71], [13, 11, 13.27], [12, 19, 10.71], [-8, -2, 10.71],
    [-17, -2, 7.25], [-23, 3, 7.25], [-21, 10, 13.27], [-11, 24, 10.71],
    [16.7, -2.4, 8.25], [21.5, 2.5, 10.71], [21, 19, 10.71],
  ]) near(top(x, depth).height, h)
  assert.equal(top(21.5, 6), undefined)
  assert.equal(top(-19, -5), undefined)
})

test('Byron Avenue: four staggered lights, colored door and canopy, pier and end lattice', () => {
  for (const x of [0.35, 3.56, 8.4, 13.2]) {
    const pane = front(x, 6.45)
    near(pane.depth, 0.18)
    assert.equal(pane.kind, 9.375)
    near(front(x, 9.74).depth, -0.086)
  }
  near(front(13.7, 2.2).depth, -1.48)
  near(front(16.55, 4.9).depth, -3.15)
  near(front(21.24, 8.2).depth, -0.122)
  near(front(21.36, 8.2).depth, -0.115)
})

test('west stair recesses, solid entrance fields and staggered center transoms', () => {
  near(front(16.9, 6.7).depth, -2.98)
  near(front(16.9, 6.4).depth, -3.15)
  near(front(17.25, 1.3).depth, -2.98)
  near(front(17.46, 1.3).depth, -3.04)
  for (const x of [13.3, 14, 14.7]) {
    const leaf = front(x, 1)
    near(leaf.depth, 0.085)
    assert.equal(leaf.kind, 0)
  }
  near(front(13.75, 1).depth, 0.18)
  for (const y of [4.26, 5.54, 6.83, 8.11]) {
    near(front(14, y).depth, 0.067)
    assert.equal(front(13.3, y).kind, 9.375)
  }
})

test('near screen: seven slot columns above a solid brick foot', () => {
  for (let i = 0; i < 7; i++) {
    const x = 21.34 + 0.197 * i
    near(front(x, 1.1).depth, 0)
    near(front(x, 8.2).depth, i % 2 ? -0.017 : -0.115)
    near(front(x, 8.42).depth, i % 2 ? -0.115 : -0.017)
  }
})
