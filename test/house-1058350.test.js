import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1058350.js'
import spec from '../surveys/1058350.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 70, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('West 137th: shallow aisles meet a steep nave and the low, stepped wing', () => {
  for (const [x, d, h] of [[1, 15, 11.11], [7, 8, 15.9], [13.45, 12, 23],
    [20, 8, 15.83], [25, 9, 11.45], [15, 32, 9.15], [10, 28.6, 9.15]]) {
    const hit = top(x, d)
    assert.ok(Math.abs(hit.height - h) < 0.04)
    assert.equal(hit.kind, 5)
  }
  near(top(8.5, 27).height, 23.48)
  assert.equal(top(10, 32), undefined)
  near(top(13.5, 0.1).height, 25.13)
})

test('seven lights and three recessed red doors under a stepped parapet', () => {
  for (let i = -3; i <= 3; i++) {
    const hit = front(13.5 + i * 1.035, 11.39)
    assert.equal(hit.kind, 9.375)
    near(hit.depth, -0.2)
  }
  for (const x of [10.5, 13.5, 16.5]) near(front(x + 0.27, 2.83).depth, -0.136)
  for (const x of [3.55, 22.7]) assert.equal(front(x, 3.1).kind, 9.375)
  near(front(12, 3).depth, -0.935)
  assert.equal(top(13.5, -1.39), undefined)
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})
