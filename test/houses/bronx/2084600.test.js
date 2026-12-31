import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, meshProbe } from '../../../support/house-mesh.js'
import { Triangle, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/bronx/2084600.js'
import spec from '../../../surveys/2084600.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
// Actual street edge, depth increasing toward the back.
const [[x0, z0], [x1, z1]] = spec.ring
const points = [], span = Math.hypot(x1 - x0, z1 - z0)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (x0 * TILE) / 4096
  const z = position[i + 2] - (z0 * TILE) / 4096
  points.push(new Vector3(((x1 - x0) * x + (z1 - z0) * z) / span, position[i + 1] + 0.68,
    ((z1 - z0) * x - (x1 - x0) * z) / span))
}
const probe = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const front = (x, h) => probe([x, h, -8], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.008, `${a} should be near ${b}`)


test('Christ Church: street belfry, longitudinal slate ridge, crossing spire and rear facets', () => {
  for (const [x, d, h] of [[5.05, 0.4, 18.6], [5.126, 7, 12.451], [2.126, 7, 7.945],
    [8.126, 9, 7.945], [5.27, 16.3, 17.38], [-2, 16.155, 12.551], [12, 16.155, 12.551],
    [12, 20.24, 6.09], [12, 22.44, 8.94], [11.6, 1.76, 6.87], [10.3, 1.67, 8.56]]) {
    near(top(x, d).height, h)
  }
  assert.ok(top(5.5, 27).height > 8)
  assert.equal(top(6, 28.05), undefined)
  assert.equal(top(11, 7), undefined)
  assert.equal(top(-1, 7), undefined)
})

test('west window: recessed cusps below an open fork, projecting stops on the hood', () => {
  for (const x of [4.054, 5.04, 6.026]) {
    near(front(x + 0.26, 6.02).depth, 0.088)
    assert.equal(front(x + 0.38, 6.12).kind, 9.375)
  }
  near(front(5.04, 7.4).depth, 0.046)
  assert.equal(front(5.04, 7.9).kind, 9.375)
  for (const x of [3.2, 6.88]) near(front(x, 5.72).depth, -0.31)
})

test('wing lights: a narrow stepped head above wide glass shoulders and inset spandrels', () => {
  for (const x of [10.69, 12.03]) {
    near(front(x, 3.06).depth, 0.12)
    near(front(x, 3.03).depth, 0.2)
    for (const side of [-1, 1]) {
      assert.equal(front(x + side * 0.35, 2.6).kind, 9.375)
      near(front(x + side * 0.23, 2.84).depth, 0.038)
      near(front(x + side * 0.38, 2.96).depth, 0.115)
    }
  }
})

test('three-light pointed glass recessed behind tracery; separate lower pair at right', () => {
  for (const x of [4.05, 5.04, 6.03]) {
    near(front(x, 6.1).depth, 0.35)
    assert.equal(front(x, 6.1).kind, 9.375)
  }
  near(front(5.04, 8.72).depth, -0.25)
  near(front(5.536, 5).depth, 0.04)
  for (const x of [10.69, 12.03]) near(front(x, 2.91).depth, 0.2)
  near(front(8.3, 2.02).depth, -0.056)
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite))
  assert.ok(points.every(({ z }) => z > -0.62))
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(...Array.from(index.slice(i, i + 3), j => points[j])).getArea() > 0)
  }
})
