import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1010699.js'
import spec from '../surveys/1010699.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 80, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Christopher: forward terrace, shoulder, core and notched back', () => {
  for (const [x, d, y] of [[7, 1, 46.63], [7, 6, 50.5], [17, 6, 61.22], [16, 10, 55.27],
    [23, 12.6, 56.5], [12, 15, 53.86], [22, 20, 46.63], [12, 22.4, 46.63]]) {
    const hit = top(x, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(23, 22.4), undefined)
  assert.equal(top(2, 13), undefined)
})

test('Christopher: four shafts and asymmetric triple groups read as separate recesses', () => {
  for (const y of [8.65, 19.71, 33.52]) {
    for (const x of [7.26, 11.83, 14.94, 16.92, 18.86, 20.84, 22.9, 24.95, 28.54]) {
      near(front(x, y).depth, 0.16)
      assert.equal(front(x, y).kind, 9.375)
    }
    near(front(17.89, y).depth, -0.31)
    near(front(26.5, y).depth, 0)
  }
  near(front(33.2, 43).depth, -0.77)
  near(front(16.92, 38).depth, -0.77)
  for (const x of [4.25, 18.1]) near(front(x, 3).depth, 0)
})

test('45 Christopher Street: packed faces stay finite, clear of the shop plane and within budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  for (const { y, z } of points) {
    assert.ok(y >= -0.651 && y <= 61.4)
    if (y < 4.22) assert.ok(z > -0.001)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-6)
  }
})
