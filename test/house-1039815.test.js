import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1039815.js'
import spec from '../surveys/1039815.json' with { type: 'json' }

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

test('314 East 53rd: shallow rear roof and two round dormers, not an extra flat storey', () => {
  for (const d of [0.72, 4.25, 7.93]) near(top(2.67, d).height, 11.3 - 0.0325 * d)
  for (const x of [1.26, 3.77]) {
    near(top(x, -0.485).height, 11.06)
    near(front(x + 0.065, 10.64).depth, -0.413)
    assert.equal(front(x + 0.065, 10.64).kind, 9.375)
  }
  assert.equal(top(5.15, 7.2), undefined)
  assert.equal(top(5.32, -0.16), undefined)
})

test('two upper sashes shift toward the centre above the lower pair; doorway on the right', () => {
  for (const [x, h] of [[1.02, 7.66], [3.53, 7.65], [0.55, 3.54], [2.78, 4.42]]) {
    near(front(x, h).depth, 0.17)
    assert.equal(front(x, h).kind, 9.375)
  }
  for (const [x, h] of [[0.55, 7.66], [2.61, 7.67], [3.32, 3.93]]) {
    assert.ok(front(x, h).depth <= 0 && front(x, h).depth >= -0.029)
  }
  near(front(3.83, 3.68).depth, 0.113)
  near(top(4.2, -0.63).height, 1.71)
  near(top(4.2, -1.35).height, 1.14)
  assert.equal(top(4.2, -2.68), undefined)
})

test('finite nondegenerate packed mesh within the individual study budget', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
