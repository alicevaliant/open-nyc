import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/conference.js'
import spec from '../surveys/5087656.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index } = batch.pack()
const points = []
// x along the stone front, z into the house, y above front grade.
const n = Math.sqrt(985)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (-46495 * TILE) / 4096, z = position[i + 2] - (51759 * TILE) / 4096
  points.push(new Vector3((12 * x + 29 * z) / n, position[i + 1] + 1.08, (29 * x - 12 * z) / n))
}
function hit(origin, direction) {
  const ray = new Ray(origin, direction), p = new Vector3()
  let nearest = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = points[index[i]], b = points[index[i + 1]], c = points[index[i + 2]]
    if (ray.intersectTriangle(a, b, c, false, p)) nearest = Math.min(nearest, origin.distanceTo(p))
  }
  return ray.at(nearest, p)
}
const front = (x, y) => hit(new Vector3(x, y, -6), new Vector3(0, 0, 1)).z
const top = (x, d) => hit(new Vector3(x, 30, d), new Vector3(0, -1, 0)).y

test('the long roof breaks to a shallower pitch above the rear extension', () => {
  assert.ok(Math.abs(top(6.832, 4.37) - 11.81) < 0.03)
  assert.ok(Math.abs(top(6.832, 8.61) - 7.15) < 0.03)
  assert.ok(Math.abs(top(6.832, 12.53) - 4.17) < 0.03)
  assert.ok(Math.abs(top(0.285, 4.14) - 12.85) < 0.02)
  assert.ok(Math.abs(top(13.71, 4.14) - 12.68) < 0.02)
})

test('stone projects beyond the recessed glazing, and the stair reaches the bank', () => {
  assert.ok(front(2.144, 2.91) > 0.12)
  assert.ok(front(6.832, 1.93) > 0.17)
  assert.ok(front(4.1, 0.37) < 0.05)
  assert.ok(front(6.832, 0.37) < -2.7)
  assert.ok(top(6.832, -3.4) > 0.05)
  assert.ok(top(6.832, -6.83) < 0.18)
  assert.ok(top(6.832, -8.5) < -0.3)
})

test('nothing escapes the site or collapses after packing', () => {
  for (const { x, y, z } of points) {
    assert.ok(y > -0.88 && y < 12.87)
    if (y > 0.18) assert.ok(x > -0.1 && x < 14.3 && z > -3.11 && z < 15.5)
    else assert.ok(x > -9.16 && x < 22.24 && z > -9.72 && z < 15.5)
  }
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-5)
  }
})
