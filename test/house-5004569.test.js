import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-5004569.js'
import spec from '../surveys/5004569.json' with { type: 'json' }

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

test('Calvary: nave, cross ridge, offset spire, smaller west gable and low rear', () => {
  for (const [x, d, y] of [[5.69, 6, 12.75], [8.69, 6, 9.09], [13, 14.57, 10.92], [17.32, 14.57, 7.38],
    [14.95, 2.42, 19.48], [-8, -0.56, 10.78], [-8.5, -5.1, 8.86], [-7, 15, 1.75]]) {
    const hit = top(x, d)
    near(hit.height, y)
    assert.equal(hit.kind, 5)
  }
  near(top(13.95, 2.42).height, 21.89)
  for (const [x, d] of [[14, 7], [5, -1], [-8, 20], [19, 9]]) assert.equal(top(x, d), undefined)
})

test('Calvary: guards over inset glass, arched entrance, tread sequence and belfry', () => {
  for (const x of [3.78, 5.69, 7.6]) {
    near(front(x, 5.43).depth, 0.04)
    near(front(x, 7.82).depth, 0.231)
  }
  near(front(4.74, 4.2).depth, 0.046)
  near(front(5.69, 10.45).depth, 0)
  near(front(13.93, 2.02).depth, 0.432)
  near(front(14.35, 4.37).depth, 0.46)
  near(front(13.69, 7.41).depth, 0.24)
  near(front(14.35, 14.01).depth, -0.018)
  for (let i = 0; i < 7; i++) near(top(14, -0.7 - i * 0.302).height, 1.211 - i * 1.21 / 7)
})

test('Calvary: bounded, nondegenerate packed mesh', () => {
  assert.ok(index.length / 3 < 12000)
  for (const { x, y, z } of points) {
    assert.ok(x >= -13.59 && x < 22.19 && y >= -0.651 && y <= 21.892 && z > -6.2 && z < 26.26)
    if (x > 0 && y < 2.45) assert.ok(z > -2.68)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})
