import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/latimer.js'
import spec from '../surveys/4538072.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index } = batch.pack()
const points = []
// x north along the east front, z west towards the park, y above the path.
const n = Math.hypot(1, 14)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (32553 * TILE) / 4096, z = position[i + 2] + (12823 * TILE) / 4096
  points.push(new Vector3((x - 14 * z) / n, position[i + 1] + 0.68, (-14 * x - z) / n))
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

test('the two broad dormers interrupt the main slopes; the rear wing steps down', () => {
  for (const x of [0.35, 6.2]) {
    assert.ok(top(x, 2) < 6.5)
    assert.ok(Math.abs(top(x, 5) - 7.96) < 0.04)
    assert.ok(top(x, 9) < 6.5)
  }
  assert.ok(Math.abs(top(3.39, 2) - 8.15) < 0.02)
  assert.ok(Math.abs(top(3.39, 14) - 7.36) < 0.08)
  assert.ok(Math.abs(top(-2, 14) - 3.55) < 0.04)
})

test('the open porch shelters a recessed door and the entry has its own smaller gable', () => {
  assert.ok(Math.abs(front(1.19, 2.1) - 1.49) < 0.01)
  assert.ok(Math.abs(top(1.19, -1.6) - 0.146) < 0.01)
  assert.ok(Math.abs(top(1.19, -1) - 0.438) < 0.01)
  assert.ok(top(1.19, 0.3) > 3.88)
  assert.ok(top(4.21, 0.3) < 3.46)
  for (const x of [1.19, 4.21]) assert.ok(front(x, 4.4) > 1.5)
  assert.ok(front(2.16, 4.4) < 1.35)
})

test('all faces stay within the site and survive packing at Flushing coordinates', () => {
  for (const { x, y, z } of points) {
    assert.ok(x > -3.76 && x < 8.2 && y > -1.44 && y < 9.17 && z > -1.86 && z < 19.27)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
