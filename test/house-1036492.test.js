import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1036492.js'
import spec from '../surveys/1036492.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Actual street edge, depth increasing toward the back.
const points = [], span = Math.hypot(-23, -13)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (6153 * TILE) / 4096
  const z = position[i + 2] + (11295 * TILE) / 4096
  points.push(new Vector3((-23 * x - 13 * z) / span, position[i + 1] + 0.68, (23 * z - 13 * x) / span))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let hit, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      hit = { depth: p.z, height: p.y, kind: detail[a * 3 + 2] }
      distance = d
    }
  }
  return hit
}
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)


test('116 East 55th: slate pitch, dormers and drops on the tapered lot', () => {
  for (const [x, depth, h] of [
    [4, 0.91, 12.703], [4, 2.7, 15.621], [0.48, 3.3, 19.26], [11, 3.1, 19.26],
    [3, 6, 17.17], [7.4, 8, 18.68], [2, 11, 20.24], [8, 11, 21.37],
    [4, 15, 21.18], [2, 18, 20.52], [7, 18, 18], [9, 28, 7.11],
  ]) near(top(x, depth).height, h)
  for (const x of [1.99, 5.76, 9.52]) near(top(x, 0.68).height, 13.689)
  assert.equal(top(11.7, 26), undefined)
  assert.equal(top(10.9, 29.82), undefined)
  near(top(-0.2, 29.82).height, 7.11)
})

test('recessed divided lights, paired shutters, gate piers and central door', () => {
  for (const x of [1.739, 5.979, 10.219]) {
    for (const [h, dx] of [[5.29, 1.11], [8.98, 1.015]]) {
      const hit = front(x + 0.19, h)
      near(hit.depth, 0.16)
      assert.equal(hit.kind, 9.375)
      for (const side of [-1, 1]) near(front(x + dx * side, h).depth, -0.074)
    }
  }
  for (const x of [0.36, 2.19, 4.56, 7.4, 9.77, 11.597]) near(front(x, 1.6).depth, -1.33)
  near(front(5.56, 1.6).depth, -1.12)
  near(front(5.61, 1.6).depth, 0.3)
  near(front(4, 11.18).depth, -0.43)
})

test('the court stays inside the curb, no collapsed packed faces', () => {
  assert.ok(index.length / 3 < 5000)
  for (const { x, y, z } of points) {
    assert.ok(x >= -0.31 && x < 11.96 && y <= 21.371 && z < 29.98)
    assert.ok(z >= (y < 3 ? -1.42 : -2.11))
  }
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})
