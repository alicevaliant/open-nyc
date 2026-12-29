import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1009862.js'
import spec from '../surveys/1009862.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Fixed to the eastern MVT edge, with depth increasing towards the rear.
const points = [], span = Math.hypot(6, 15)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] + (271 * TILE) / 4096
  const z = position[i + 2] + (4471 * TILE) / 4096
  points.push(new Vector3((-6 * x - 15 * z) / span, position[i + 1] + 0.68, (6 * z - 15 * x) / span))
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
const front = (x, h) => probe([x, h, -1], [0, 0, 1])
const top = (x, d) => probe([x, 22, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('95 Bedford: falling deck, raised shoulder, stepped cross-cut and rear', () => {
  for (const [x, d, y] of [
    [4, 1, 14.964], [5, 13, 14.429], [1, 8.7, 16.82], [2.5, 8.7, 14.621],
    [1, 17, 13.915], [2.6, 17, 10.255], [5, 17, 7.74], [2, 27, 14.15],
  ]) {
    const hit = top(x, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  near(top(7.47, 27.3).height, 14.15)
  assert.equal(top(7.47, 8), undefined)
  assert.equal(top(7.4, 28.78), undefined)
  near(top(1.1, 28.78).height, 14.15)
  near(top(1.1, -0.2).height, 15.85)
  near(top(3.656, -0.2).height, 16.71)
})

test('the pedestrian barrel is taller at its center and deeper than either carriage door', () => {
  near(front(0.91, 2.63).depth, 0.65)
  near(front(0.96, 2.63).depth, 0.68)
  near(front(0.56, 2.82).depth, 0)
  for (const x of [3.28, 5.8]) {
    near(front(x + 0.1, 2.92).depth, 0.34)
    near(front(x - 1.03, 3.07).depth, 0)
    near(front(x, 1.78).depth, 0.263)
  }
  near(front(4.53, 2.27).depth, 0)
  near(front(0.29, 2.1).depth, -0.145)
  // The scrolls stand off the plaster over the central pier, not over the entry.
  near(front(1.07, 3.69).depth, 0)
  near(front(4.54, 4.12).depth, -0.11)
  near(front(4.54, 3.58).depth, -0.068)
  near(front(4.54, 3.37).depth, -0.049)
})

test('nine divided lights, the open left casement and two tiers of framed spandrels', () => {
  for (const x of [1.42, 3.68, 5.92]) {
    for (const h of [4.82, 8.06, 11.21]) {
      const hit = front(x + 0.134, h)
      assert.ok(hit.kind === 9.25 || hit.kind === 9.375)
      if (x === 1.42 && h === 8.06) assert.ok(hit.depth < 0)
      else near(hit.depth, 0.17)
    }
    for (const y of [7.39, 10.59]) {
      near(front(x, y).depth, -0.026)
      near(front(x + 0.45, y).depth, -0.086)
    }
  }
  near(front(1.42, 8.06).depth, 0.28)
  near(front(3.68, 8.06).depth, 0.137)
})

test('95 Bedford stays inside both skew party lines with a clear pavement and valid triangles', () => {
  assert.ok(index.length / 3 < 10000)
  for (const { x, y, z } of points) {
    const d = Math.max(0, z)
    assert.ok(x >= -0.00584 * d - 0.001 && x <= 7.313 + 0.0088 * d)
    assert.ok(y >= -0.651 && y <= 16.821 && z >= -0.535 && z < 28.828 - 0.02173 * x)
    if (y < 2.4) assert.ok(z >= -0.158)
  }
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})
