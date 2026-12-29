import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/keeper.js'
import spec from '../surveys/2018218.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index } = batch.pack()
const points = []
// x southeast along the street, z northeast into the house, y above the path.
const n = Math.hypot(25, 18)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (23869 * TILE) / 4096, z = position[i + 2] + (40645 * TILE) / 4096
  points.push(new Vector3((25 * x + 18 * z) / n, position[i + 1] + 0.68, (18 * x - 25 * z) / n))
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

test('the gable and the cross ridge meet above a lower porch', () => {
  assert.ok(Math.abs(top(3.74, 1.39) - 11.32) < 0.04)
  assert.ok(Math.abs(top(8.19, 6.01) - 11.27) < 0.06)
  assert.ok(top(8.19, 9) < 8.5)
  assert.ok(top(5, 1.39) < 10.15)
  assert.ok(Math.abs(top(8.19, 1.39) - 4.26) < 0.05)
  assert.ok(Math.abs(top(11.7, 5.92) - 12.67) < 0.03)
})

test('steps lead into an open porch, behind the gable and its stone sashes', () => {
  assert.ok(top(8.19, -1.93) < 0.2)
  assert.ok(top(8.19, -0.64) > 0.74)
  for (const x of [8.19, 11.7]) assert.ok(front(x, 2.44) > 2.25)
  assert.ok(front(10.12, 2.44) < 2.15)
  for (const x of [2.11, 5]) {
    for (const y of [2.44, 5.59]) assert.ok(Math.abs(front(x, y) - 0.241) < 0.01)
  }
  assert.ok(front(3.7, 8.68) > 0.11)
})

test('nothing escapes the site or collapses after packing', () => {
  for (const { x, y, z } of points) {
    assert.ok(x > -0.48 && x < 15.04 && y > -1.43 && y < 12.68 && z > -2.01 && z < 10.2)
  }
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-5)
  }
})
