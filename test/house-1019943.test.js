import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1019943.js'
import spec from '../surveys/1019943.json' with { type: 'json' }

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

test('East 30th: raised middle storey between two lower decks and a front rim', () => {
  for (const [d, y] of [[0.22, 12.98], [1.2, 12.07], [2.1, 14.79], [12.85, 14.79], [13.1, 12.04], [19.9, 12.04]]) {
    const hit = top(1.4, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(1.4, 20.8), undefined)
  assert.equal(top(4, 18), undefined)
})

test('No. 208 has a grilled basement, paired upper sash, and tall right-hand stoop', () => {
  for (const [x, y] of [[1.34, 9.2], [3.62, 9.2], [1.35, 7], [3.63, 7], [1.46, 3.4], [1.45, 0.7]]) {
    const hit = front(x, y)
    near(hit.depth, 0.165)
    assert.equal(hit.kind, 9.375)
  }
  near(front(1.4, 0.7).depth, -0.048)
  near(front(3.97, 4.52).depth, 0.245)
  near(front(3.97, 5.34).depth, -0.39)
  near(top(3.97, -0.62).height, 2.17)
  for (let i = 0; i < 10; i++) near(top(3.97, -0.9 - 0.273 * i).height, 2.17 * (10 - i) / 11)
  assert.equal(top(3.97, -3.57), undefined)
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})
