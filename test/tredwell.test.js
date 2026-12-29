import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { streetTree } from '../src/blocks.js'
import { Batch } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/tredwell.js'
import spec from '../surveys/1008785.json' with { type: 'json' }

const batch = new Batch()
draw(batch, spec)
const { position, index } = batch.pack()
const points = []
// x southeast along the street, z northeast into the house, y above the path.
const n = Math.hypot(14, 9)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (2138 * TILE) / 4096, z = position[i + 2] + (3359 * TILE) / 4096
  points.push(new Vector3((14 * x + 9 * z) / n, position[i + 1] + 0.68, (9 * x - 14 * z) / n))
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

test('front dormers stand over the slate and the rear pair is lower', () => {
  for (const x of [1.99, 5.712]) {
    assert.ok(Math.abs(top(x, 0.86) - 17.786) < 0.02)
    assert.ok(Math.abs(top(x, 14.75) - 17.17) < 0.05)
  }
  assert.ok(Math.abs(top(3.82, 0.86) - 15.35) < 0.05)
  assert.ok(Math.abs(top(3.82, 7.99) - 19.39) < 0.02)
  for (const d of [4.49, 12.29]) assert.ok(top(0.5, d) > 20.21)
})

test('the open stair leads to a recessed paneled leaf under the fanlight', () => {
  for (const x of [1.25, 3.82]) assert.ok(Math.abs(front(x, 3.08) - 0.223) < 0.01)
  assert.ok(front(1.99, 3.08) < 0)
  assert.ok(Math.abs(front(6.094, 3.08) - 0.391) < 0.01)
  assert.ok(Math.abs(front(6.094, 4.52) - 0.189) < 0.01)
  assert.ok(top(6.094, -2.7) < 0.45)
  assert.ok(top(6.094, -0.8) > 1.4)
})

test('the canopy adjustment is confined to one tree at the front', () => {
  const x = Math.fround(967.92), z = Math.fround(-1515.05)
  assert.deepEqual(streetTree('4824,6159', x, -1.02, z, 15), { x, y: -1.02, z, height: 15, spread: 0.55 })
  assert.equal(streetTree('4824,6159', x + 1, -1.02, z, 15).spread, undefined)
  assert.equal(streetTree('4824,6158', x, -1.02, z, 15).spread, undefined)
})

test('nothing escapes the site or collapses after packing', () => {
  for (const { x, y, z } of points) {
    assert.ok(x > -0.21 && x < 8.03 && y > -1.61 && y < 20.27 && z > -3.4 && z < 17.01)
  }
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-5)
  }
})
