import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4016337.js'
import spec from '../../../surveys/4016337.json' with { type: 'json' }

const { position, index, detail } = packHouse(draw, spec)
const [[a, b], [c, d]] = spec.ring
const span = Math.hypot(c - a, d - b), u = (c - a) / span, v = (d - b) / span
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 0.68, x * v - z * u))
}
function hit(x, y, depth, dx = 0, dy = 0, dz = 1) {
  const ray = new Ray(new Vector3(x, y, depth), new Vector3(dx, dy, dz).normalize())
  const p = new Vector3()
  let best
  for (let i = 0; i < index.length; i += 3) {
    const l = index[i], m = index[i + 1], r = index[i + 2]
    if (!ray.intersectTriangle(points[l], points[m], points[r], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (!best || distance < best.distance) best = { distance, y: p.y, d: p.z, kind: detail[l * 3 + 2] }
  }
  return best
}
const top = (x, depth) => hit(x, 40, depth, 0, -1, 0)?.y
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}

test('Saint Irene Chrysovalantou packs within budget without collapsed triangles', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('The twin caps stand above a second, narrower ridge and stepped aisle pitches', () => {
  near(top(1.28, 0.75), 12.64)
  near(top(9.68, 0.75), 12.64)
  near(top(5.48, 8), 10.7)
  near(top(3.48, 8), 9.9)
  near(top(9.48, 8), 7.656)
  near(top(1.48, 8), 7.656)
  assert.equal(top(11.25, 22), undefined)
  near(top(5.48, 28.5), 10.7)
})

test('23rd Avenue has three pierced arches and a full stair below the screened lights', () => {
  for (const x of [3.45, 5.48, 7.51]) assert.ok(hit(x, 4.78, -4).d > 1)
  near(hit(5.48, 6.11, -4).d, -0.375)
  near(hit(4.21, 3.35, -4).d, -0.32)
  near(hit(5.01, 2.92, -4).d, 1.06)
  near(hit(5.95, 2.92, -4).d, 1.15)
  for (const x of [1.28, 9.68]) {
    near(hit(x, 10, -4).d, -0.015)
    near(hit(x + 0.155, 10, -4).d, -0.039)
  }
  for (let i = 1; i <= 10; i++) near(top(5.48, -0.39 - 0.275 * i), 1.78 * (11 - i) / 11 + 0.008)
  assert.equal(top(5.48, -3.5), undefined)
})

test('Shorter lights look across the central gable from both inside returns', () => {
  for (const side of [-1, 1]) {
    const wall = 5.48 + 2.81 * side
    const across = (h, d) => hit(wall - 0.3 * side, h, d, side, 0, 0)
    near(across(9.68, 1.1).distance, 0.3) // solid wall above the slope
    near(across(10.24, 1.34).distance, 0.285) // glass between roses
    near(across(10.24, 1.495).distance, 0.261) // pale cross bar
    near(across(11.67, 1.34).distance, 0.25) // crown of the surround
    near(across(11.82, 1.34).distance, 0.3)
  }
})

test('The central leaf has two inset lower fields, a full upper field and stepped lintel', () => {
  for (const x of [4.8, 5.2]) near(hit(x, 2.42, -4).d, 1.1)
  near(hit(5, 2.42, -4).d, 1.06) // dividing stile
  near(hit(5, 3.1, -4).d, 1.1) // no divider above the waist rail
  near(hit(5, 3.54, -4).d, 1.035)
  near(hit(5.95, 4.16, -4).d, 0.98)
  near(hit(5.95, 4.31, -4).d, 1.035)
})
