import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1025091.js'
import spec from '../surveys/1025091.json' with { type: 'json' }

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

test('339 West 47th: falling roof, high corner, twin rises and rear drop', () => {
  for (const [x, d, y] of [[2, 2, 12.588], [6, 3, 14.87], [4, 8, 12.95],
    [4, 13, 12.9], [6, 16, 12.154], [6, 19, 8.96], [2, 25, 11.52]]) {
    const hit = top(x, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(0.35, 26), undefined)
})

test('339 West 47th: paired inset doors, four roundels and a rose between the side lights', () => {
  for (const x of [3.42, 4.1]) near(front(x, 2.45).depth, 0.13)
  for (const x of [3.01, 3.61, 4.21, 4.81]) near(front(x + 0.14, 6.34).depth, 0.12)
  for (const x of [1.41, 6.17]) near(front(x, 7.21).depth, -0.06)
  near(front(3.86, 10.51).depth, 0.16)
  near(front(2.29, 4.26).depth, -0.31)
})

test('339 West 47th Street: packed extent, pedestrian clearance and triangle budget', () => {
  assert.ok(index.length / 3 <= 12000)
  for (const { x, y, z } of points) {
    assert.ok(y >= -0.651 && y <= 14.871 && z >= -0.34 && z <= 28.17)
    assert.ok(x > -0.001 && x < 8.18)
    if (y < 2.4) assert.ok(z >= -0.231)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})
