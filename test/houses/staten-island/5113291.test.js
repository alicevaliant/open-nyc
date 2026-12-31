import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas } from '../../../support/house-mesh.js'
import { Ray, Vector3 } from 'three'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/staten-island/5113291.js'
import spec from '../../../surveys/5113291.json' with { type: 'json' }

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

test('Our Lady of Pity packs within budget without collapsed triangles', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Richmond Avenue: two tall raking fins with a clear opening around the cross', () => {
  for (const x of [2.21, 4.93]) {
    near(top(x, -0.6), 13.674, 0.01)
    near(top(x, 1.9), 15.528, 0.01)
  }
  near(top(3.53, 0.1), 14.1)
  near(top(3.06, 0.13), 12.81)
  near(hit(3.06, 12.74, -4).d, 0.067)
  near(hit(3.06, 13.8, -4).d, 28.09, 0.02) // clear to the rear cap
  near(top(-0.66, -1.85), 9.36)
  near(top(7.67, -1.6), 9.36)
  assert.equal(top(3.5, -2.3), undefined)
})

test('Three glass banks and three independently paneled openings beneath the lintel', () => {
  for (const x of [1.22, 3.09, 5.62]) {
    const pane = hit(x, 3.77, -4)
    near(pane.d, 0.284)
    near(pane.kind, 9.375)
    near(hit(x, 6.31, -4).d, 0.188)
  }
  for (const x of [1.06, 2.72, 3.8, 5.46]) {
    near(hit(x, 0.54, -4).d, 0.259)
    near(hit(x, 0.21, -4).d, 0.29)
    near(hit(x, 2.75, -4).d, -0.025)
  }
})

test('Seven strips above the first wing bay, alternating glazing and infill below three stone caps', () => {
  // Start 1.5 m outside the angled wall, aiming along its inward normal.
  const bay = (u, h) => hit(-3.87 - 0.903 * u - 0.428 * 1.5, h,
    1.72 + 0.428 * u - 0.903 * 1.5, 0.428, 0, 0.903)
  for (const u of [1.5, 6.58, 9.24, 12.5]) near(bay(u, 4.12).distance, 1.25, 0.02)
  for (let j = 0; j < 7; j++) {
    const u = 1.85 + (j + 0.5) * 4.11 / 7
    near(bay(u, 3.3).distance, 1.454)
    const lower = bay(u, 1.8)
    near(lower.distance, j % 2 ? 1.454 : 1.482)
    near(lower.kind, j % 2 ? 0 : 9.25)
  }
})

test('Middle light: robe extends behind the lower mullion but the head is unobstructed', () => {
  for (const y of [3.82, 5.7]) {
    near(hit(3.63, y, -4).d, 0.19)
    near(hit(3.5, y, -4).d, 0.222)
  }
  near(hit(3.63, 7.35, -4).d, 0.213)
})

test('Four leaf pulls and sloped mouldings around the ten fields on a centre leaf', () => {
  for (const x of [0.82, 3.41, 3.57, 6.19]) near(hit(x, 1.15, -4).d, 0.157)
  for (const x of [2.7235, 3.2065]) {
    for (let i = 0; i < 5; i++) {
      const y = 0.52 + 0.407 * i
      const field = hit(x, y, -4)
      near(field.d, 0.259)
      assert.notEqual(field.kind, -7) // Deck shader would paint the entire field as a dark seam.
      near(hit(x + 0.167, y, -4).d, 0.282)
      near(hit(x + 0.201, y, -4).d, 0.305)
    }
  }
})

test('Behind the portal, two steep pitches give way to rising side planes and a falling hip', () => {
  near(top(3.46, 14), 12.84)
  for (const s of [-1, 1]) {
    near(top(3.46 + s * 3, 14), 11.31, 0.02)
    const x = 3.46 + s * 13
    near(top(x, 13), 7.93, 0.1)
    near(top(x, 20), 9.18, 0.1)
    near(top(x, 25), 7.27, 0.2)
    near(top(3.46 + s * 11, 5), 3.92)
  }
  near(top(3.46, 36), 3.8)
  assert.equal(top(3.46, 39), undefined)
})
