import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1017208.js'
import spec from '../surveys/1017208.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const [[a, b], [c, d]] = spec.ring, span = Math.hypot(c - a, d - b)
const u = (c - a) / span, v = (d - b) / span, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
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
const top = (x, d) => probe([x, 60, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Park Avenue: full-width lip, terrace and narrow setback roof, conical cap, low yard', () => {
  for (const [x, d, y] of [[3, 0.2, 26.87], [2, 2.1, 26.12], [0.2, 6, 29.84], [1.5, 7, 26.12],
    [5, 9, 30.7], [4.85 - 0.041 * 14.85, 14.85, 39.25], [4, 19.7, 32.04], [3, 21, 4.94]]) {
    const hit = top(x, d)
    near(hit.height, y)
    if (d > 1) assert.equal(hit.kind, 5)
  }
  assert.equal(top(7.3, 29), undefined)
})

test('Park Avenue: five louver stacks, recessed left panes and glazed right strip, covered entry', () => {
  for (const y of [4.51, 10.81, 15.7, 20.11, 23.75]) near(front(2.7, y).depth, 0.17)
  for (const y of [8.05, 12.95, 17.9, 21.54, 25.2]) near(front(1.1, y).depth, -0.34)
  near(front(3.86, 18).depth, 0)
  near(front(6.42, 18).depth, 0.15)
  near(front(3.25, 1.4).depth, 0.35)
  near(front(2.5, 2.93).depth, -1.75)
})

test('58 Park: no low projection into the walk or collapsed packed faces', () => {
  assert.ok(index.length / 3 <= 12000)
  for (const { x, y, z } of points) {
    assert.ok(y >= -0.651 && y <= 39.251 && z >= -1.751 && z <= 31.36)
    assert.ok(x > -1.165 && x < 7.92)
    if (y < 2.7) assert.ok(z >= -0.011)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})
