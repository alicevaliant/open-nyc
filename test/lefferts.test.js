import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/lefferts.js'
import spec from '../surveys/3347228.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index } = batch.pack()
const points = []
// x along the east porch, z into the house, y above park grade.
const n = Math.sqrt(5)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (7501 * TILE) / 4096, z = position[i + 2] - (12203 * TILE) / 4096
  points.push(new Vector3((-x - 2 * z) / n, position[i + 1] + 1.56, (z - 2 * x) / n))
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

test('three dormers on each slope, taller ridge behind and separate kitchen', () => {
  for (const x of [2.83, 7.12, 11.34]) assert.ok(Math.abs(top(x, 1.6) - 6.773) < 0.02)
  for (const x of [2.283, 6.787, 11.073]) assert.ok(Math.abs(top(x, 12.68) - 6.982) < 0.02)
  assert.ok(top(1.83, 1.6) < 5.02)
  assert.ok(Math.abs(top(7, 7.17) - 9.24) < 0.02)
  assert.ok(Math.abs(top(18, 8.11) - 7.38) < 0.02)
  assert.ok(Math.abs(top(22.27, 8.11) - 8.808) < 0.02)
})

test('a round column stands in front of the recessed door and sash', () => {
  assert.ok(Math.abs(front(3.05, 1.95) - 0.106) < 0.02)
  assert.ok(Math.abs(front(7.12, 1.95) - 2.359) < 0.01)
  assert.ok(Math.abs(front(1.834, 2.49) - 2.371) < 0.01)
})

test('nothing escapes the site or collapses after packing', () => {
  for (const { x, y, z } of points) {
    assert.ok(x > -1.54 && x < 22.64 && y > -0.36 && y < 10.7 && z > -0.95 && z < 15.75)
  }
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-5)
  }
})
