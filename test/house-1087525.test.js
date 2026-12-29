import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1087525.js'
import spec from '../surveys/1087525.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Actual street edge, depth increasing toward the back.
const points = [], span = Math.hypot(-34, -19)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (4387 * TILE) / 4096
  const z = position[i + 2] + (6220 * TILE) / 4096
  points.push(new Vector3((-34 * x - 19 * z) / span, position[i + 1] + 0.68, (-19 * x + 34 * z) / span))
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

test('242 East 25th Street: finite pack within the individual study budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})

test('242 East 25th: nine three-bay rows; left entry, segmented doors and round pier', () => {
  for (const x of [3.3, 9.27, 14.65]) {
    for (const h of [6.4, 9.23, 12.05, 14.85, 17.68, 20.46, 23.31, 26.15, 29.02]) {
      const light = front(x, h - 1)
      assert.equal(light.kind, 9.375)
      near(light.depth, 0.194)
      near(front(x, h - 2.2).depth, 0.17)
      near(front(x, h - 2.32).depth, -0.057)
    }
  }
  near(front(2.5, 1.2).depth, 0.44)
  near(front(5.45, 1.2).depth, 0)
  for (const x of [8.75, 14.22]) {
    near(front(x, 1.11).depth, 0.51)
    near(front(x, 1.3).depth, 0.39)
  }
  near(front(11.61, 1.28).depth, -0.09)
  near(front(14.1, 31.5).depth, 4.18)
  near(front(14.1, 32.9).depth, -0.04)
  near(front(11.8, 31.5).depth, -0.2)
})

test('242 East 25th: two roof steps behind the street, three bulkheads and split rear', () => {
  for (const [x, d, h] of [[3, 0.12, 36.03], [3, 2, 35.45], [9, 2, 32.6], [14, 2, 29.64],
    [16, 6, 38.38], [2, 10, 46.96], [6.1, 9, 45.13], [10, 11, 41.08], [4, 15, 38.38],
    [3, 19.5, 29.52], [15, 19.5, 26.5]]) near(top(x, d).height, h)
  assert.equal(top(7, -0.4), undefined)
  assert.equal(top(9, 21), undefined)
  assert.equal(top(17.55, 20.55), undefined)
})
