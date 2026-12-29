import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1016921.js'
import spec from '../surveys/1016921.json' with { type: 'json' }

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
const front = (x, h) => probe([x, h, -15], [0, 0, 1])
const top = (x, d) => probe([x, 135, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Fifth at 29th: raised corner, stepped setbacks and two roof enclosures', () => {
  for (const [x, d, y] of [[20, 1, 62.48], [6, 1, 69.57], [20, 3.9, 76.48],
    [20, 5.8, 83.46], [9, 12, 90.53], [20, 19, 97.96], [21, 34, 101.04]]) {
    near(top(x, d).height, y)
  }
  assert.equal(top(25, 46), undefined)
  near(top(18, 46).height, 90.53)
})

test('261: flanking lights splay into the revolving door; grille and colored caps project', () => {
  for (const sign of [-1, 1]) {
    near(front(9 + sign * 1.495, 1.62).depth, 0.54)
    near(front(9 + sign * 2.48, 4.95).depth, -0.37)
    near(front(9 + sign * 2.48, 4.27).depth, -0.244)
    near(front(9 + sign * 1.16, 7.2).depth, 0.005)
  }
  near(front(9, 2.27).depth, 0.19)
  near(front(9, 3.6).depth, -0.235)
  near(front(9, 5.79).depth, -0.06)
  assert.equal(front(9.61, 7.1).kind, 9.375)
  assert.ok(front(9.28, 0.88).depth > 0.7)
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})
