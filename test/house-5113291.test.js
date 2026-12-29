import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-5113291.js'
import spec from '../surveys/5113291.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index, detail } = batch.pack()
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
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `triangle ${i / 3}`)
  }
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
