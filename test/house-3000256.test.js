import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3000256.js'
import spec from '../surveys/3000256.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const [[a, b], [c, d]] = spec.ring, span = Math.hypot(c - a, d - b)
const u = (c - a) / span, v = (d - b) / span, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.9, v * x - u * z))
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
const front = (x, h) => probe([x, h, -15], [0, 0, 1])
const top = (x, d) => probe([x, 135, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Brooklyn Borough Hall: six free-standing shafts, deep windows and plaza stair', () => {
  for (const x of [0.67, 3.99, 7.37, 10.69, 14.01, 17.41]) {
    const shaft = front(x, 8.4)
    assert.ok(shaft.depth > 1.48 && shaft.depth < 1.57)
  }
  for (const x of [-13.9, -10.65, -7.55, -4.37, -1.19, 2.37, 5.63, 8.9, 12.24,
    15.58, 19, 22.11, 25.15, 28.2, 31.4]) {
    near(front(x + 0.16, 10.14).depth, 5.81)
    assert.equal(front(x + 0.16, 10.14).kind, 9.375)
  }
  for (let i = 0; i < 18; i++) {
    near(probe([9, 4, i * 0.28 - 3.26], [0, -1, 0]).height, (i + 1) / 6)
  }
})

test('Pitched wings, belfry stages and crown remain distinct', () => {
  near(top(-12, 5.6).height, 17.62)
  near(top(24.9, 32).height, 19.54)
  near(top(-7.4, 32).height, 20.22)
  near(top(0, 21.2).height, 19.63)
  near(top(8.8, 21.25).height, 44.88)
  assert.equal(top(8.8, 34), undefined)
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})
