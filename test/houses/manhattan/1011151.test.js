import test from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/manhattan/1011151.js'
import spec from '../../../surveys/1011151.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const [a, b] = spec.ring, u = b[0] - a[0], v = b[1] - a[1], w = Math.hypot(u, v)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((u * x + v * z) / w, position[i + 1] + 0.68, (v * x - u * z) / w))
}
const cast = meshProbe(points, index, detail, (p, kind) => ({ depth: p.z, height: p.y, kind }))
const top = (x, d) => cast([x, 70, d], [0, -1, 0])
const front = (x, y) => cast([x, y, -8], [0, 0, 1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.004, `${a} vs ${b}`)

test('packed street study stays within budget without degenerate faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 3 * 12000)
  assertTriangleAreas(points, index, 1e-9, 'collapsed triangle')
})

test('121 Christopher: two sloped roof levels separated at the notch and a raised box', () => {
  near(top(4, 0.15).height, 10.33)
  for (const [x, d] of [[1, 1], [6, 7.8], [12, 3]])
    near(top(x, d).height, 9.045 - 0.011 * x - 0.063 * d)
  for (const [x, d] of [[6, 8.6], [12, 20]]) near(top(x, d).height, 6.9 + 0.025 * (x - 9))
  near(top(4, 20).height, 9.53)
  assert.equal(top(0.6, 10), undefined)
  assert.equal(top(9, 29), undefined)
})

test('offset canopy, three recesses and separate banks of punched openings', () => {
  near(top(5, -1.2).height, 3.68)
  near(top(9, -3).height, 4.23)
  for (const [x, d] of [[4, -1], [11.6, -2], [9, -3.25]]) assert.equal(top(x, d), undefined)
  for (const x of [1.2, 3.05]) near(front(x, 8.2).depth, 0.162)
  for (const x of [1.2, 3.05, 12.67, 14.51]) near(front(x, 5).depth, 0.162)
  for (const x of [4.83, 6.68, 9.12, 10.87]) near(front(x, 6.12).depth, 0.162)
  near(front(8, 6.12).depth, 0)
  near(front(10.8, 5.6).depth, -0.29)
  for (const [x, y] of [[6.7, 7.77], [9.1, 7.71]]) {
    near(front(x, y + 0.335).depth, 0.12)
    near(front(x, y + 0.2935).depth, 0.0025)
  }
  near(front(1.1, 0.74).depth, 0.855)
  near(front(14.22, 0.74).depth, 0.415)
  for (let i = 0; i < 6; i++) {
    const glass = front(5.72 + i * 1.01, 1.5)
    near(glass.depth, 0.625)
    assert.equal(glass.kind, 9.375)
  }
})

test('121 Christopher: recessed case, uninterrupted sidelight and five railed leaves below broad transoms', () => {
  near(front(5.5, 1.92).depth, 0.58)
  near(front(5.5, 1.2).depth, 0.625)
  near(front(5.5, 0.24).depth, 0.67)
  near(front(6.3, 1.07).depth, 0.625)
  for (let i = 0; i < 5; i++) {
    const x = 6.64 + i * 0.95
    near(front(x + 0.4, 1.07).depth, 0.52)
    near(front(x + 0.4, 1.5).depth, 0.625)
    near(front(x + 0.1, 0.91).depth, 0.47)
    near(front(x, 2.5).depth, i === 0 || i === 3 ? 0.52 : 0.625)
  }
})

test('121 Christopher: two rounded bowl lamps below the cantilever', () => {
  const upward = x => cast([x, 1.8, -1.875], [0, 1, 0])
  for (const x of [4.87, 7.39]) {
    near(upward(x).height, 2.65)
    assert.equal(upward(x + 0.1).kind, 9)
    near(upward(x + 0.16).height, 2.78)
    near(upward(x + 0.21).height, 3.04)
  }
})
