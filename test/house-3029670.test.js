import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3029670.js'
import spec from '../surveys/3029670.json' with { type: 'json' }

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

test('260 Eastern Parkway: paired roof steps, rear hip, high point, T plan', () => {
  for (const [x, d, y] of [[8, 12, 16.42], [97, 11, 16.42], [26, 10, 20.9], [35, 12, 24.5],
    [67, 9, 24.5], [50, 17, 29.88], [51.4, 25, 25], [51.4, 44, 22.43], [44, 28, 22.56]]) {
    const hit = top(x, d)
    assert.ok(Math.abs(hit.height - y) < 0.09, `roof ${x},${d} gave ${hit.height}`)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(35, 27), undefined)
  assert.equal(top(68, 27), undefined)
  near(top(8, 20.5).height, 16.42)
  assert.equal(top(16, 20.5), undefined)
})

test('260 Eastern Parkway: paired leaves, hood, recesses, column flutes and stair', () => {
  for (const x of [46.2, 51.25, 56.3]) {
    for (const off of [-0.55, 0.55]) near(front(x + off, 1.94).depth, 0.16)
    near(front(x + 0.24, 8.5).depth, 0.49)
  }
  near(front(51.25, 4.26).depth, -1.02)
  near(front(51.25, 7.2).depth, -1.52)
  for (const x of [61.35, 66.4, 71.45, 76.5]) near(front(x + 0.3, 4.31).depth, 0.24)
  const post = 51.25 + 5.05 / 2
  assert.ok(front(post, 10).depth < -0.88)
  assert.ok(front(post + 0.07, 10).depth > -0.84)
  near(top(51.25, -3.3).height, 1.14)
  for (let i = 1; i <= 8; i++) near(top(51.25, -4.23 - 0.36 * i).height, 1.14 - i * 0.127)
})

test('260 Eastern Parkway: packed extent and triangle budget', () => {
  assert.ok(index.length / 3 < 12000)
  for (const { x, y, z } of points) {
    assert.ok(y >= -0.56 && y <= 29.89)
    assert.ok(x > -0.09 && x < 102.5 && z >= -7.3 && z <= 47.21)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})
