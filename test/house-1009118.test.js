import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1009118.js'
import spec from '../surveys/1009118.json' with { type: 'json' }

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

test('25 East 10th: outer sash, central passage, grille, projecting unit and trim', () => {
  for (const x of [2.2, 4.8, 6.6, 8.5, 10.45, 12.21, 14.83]) {
    for (const y of [3.57, 9.32, 17.43, 26.24]) {
      near(front(x, y).depth, 0.21)
      assert.ok(front(x, y).kind > 9.125)
    }
  }
  near(front(8.42, 1.83).depth, 0.94)
  near(front(2.24, 1.58).depth, -0.018)
  near(front(6.57, 6.12).depth, -0.335)
  near(front(8.33, 5.61).depth, -0.37)
  near(front(8.33, 25.23).depth, -0.35)
})

test('25 East 10th: both notches preserved below setback and raised cap', () => {
  for (const [x, d, y] of [[7, 1, 27.97], [2.55, 3.75, 31.14], [7, 10, 31.14],
    [-1, 19, 27.97], [11, 11, 34.06], [12, 7, 34.14], [11.33, 15.23, 38.28]])
    near(top(x, d).height, y)
  for (const [x, d] of [[2, 12], [14.73, 10.21], [18, 0], [5, -0.5]]) assert.equal(top(x, d), undefined)
  assert.ok(index.length / 3 < 12000)
  for (const { x, y, z } of points) {
    assert.ok(x > -3.15 && x < 17.31 && y >= -0.651 && y < 38.282 && z > -0.39 && z < 24.25)
    if (y < 2.5) assert.ok(z > -0.22)
  }
  for (let i = 0; i < index.length; i += 3)
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
})
