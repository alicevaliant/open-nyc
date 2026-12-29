import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1006642.js'
import spec from '../surveys/1006642.json' with { type: 'json' }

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

test('7th Street: low front deck, inset roof screen and higher sloping inner roof', () => {
  near(top(12, 4.6).height, 28.64)
  near(top(14, 6).height, 41.364)
  near(top(10, 18).height, 40.519 + 0.10949 * 10 + 0.00361 * 18)
  near(top(15, 23).height, 40.519 + 0.10949 * 15 + 0.00361 * 23)
  near(top(23, 31).height, 41.08)
  near(top(18, 42).height, 37.3)
  assert.equal(top(31, 0), undefined)
})

test('a triangular opening on East 7th above inset doors and a long cut on Cooper Square', () => {
  assert.equal(front(27.9, 15.6).kind, 9.375)
  assert.equal(front(27.9, 12.5).kind, 0)
  assert.equal(front(27.9, 22).kind, 0)
  near(front(24.03, 2.27).depth, 2.045)
  const side = (y, d) => probe([37, y, d], [-1, 0, 0])
  assert.equal(side(22.22, 15.1).kind, 0)
  assert.equal(side(22.22, 22.4).kind, 9.375)
  assert.equal(side(22.22, 33.1).kind, 0)
  assert.equal(side(13.69, 41.8).kind, 9.375)
  assert.equal(side(11.62, 41.8).kind, 0)
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})
