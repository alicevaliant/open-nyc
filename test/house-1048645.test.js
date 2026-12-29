import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1048645.js'
import spec from '../surveys/1048645.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('East 82nd: shallow front drain, two raised patches and a ridge behind', () => {
  for (const [x, d, h] of [[4, 1, 9.41], [8, 4, 9.24], [1.5, 8, 11.46], [7, 6, 11],
    [1, 14, 8.927], [5.705, 15, 10.486], [8.705, 22, 9.397], [10.5, 28, 8.927]]) {
    const hit = top(x, d)
    near(hit.height, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(0.25, 28), undefined)
  assert.equal(top(5, 29.7), undefined)
})

test('six high sashes; divided main lights between solid recessed entries', () => {
  for (const x of [0.72, 2.6, 4.58, 6.58, 8.46, 10.35]) {
    near(front(x, 7.1).depth, 0.18)
    assert.equal(front(x, 7.1).kind, 9.375)
    near(front(x, 6.31).depth, -0.125)
  }
  for (const x of [2.49, 4.52, 6.44, 8.31]) {
    near(front(x, 3.62).depth, 0.18)
    near(front(x, 0.48).depth, 0.18)
  }
  for (const x of [0.61, 10.3]) near(front(x, 3.6).depth, 0.25)
  for (const x of [2.14, 11.342 - 2.14]) near(probe([x, 3, -1.15], [0, -1, 0]).height, 2.05 * 10 / 12)
  near(top(1, -1.16).height, 2.05)
  near(top(5, -0.63).height, 2.05)
})

test('packed triangles stay in bounds and leave the sidewalk clear', () => {
  assert.ok(index.length <= 12000 * 3)
  for (const { x, y, z } of points) {
    assert.ok(x >= -0.001 && x <= 11.343)
    assert.ok(y >= -0.651 && y <= 11.461 && z <= 29.584)
    if (y < 2.4) assert.ok(z >= -1.69)
  }
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
