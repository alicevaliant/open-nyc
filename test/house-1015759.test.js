import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1015759.js'
import spec from '../surveys/1015759.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 60, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

function wall(i, x, y) {
  const [a, b] = spec.fit.edge[i], [c, d] = spec.fit.edge[i + 1]
  const span = Math.hypot(c - a, d - b), u = (c - a) / span, v = (d - b) / span
  const hit = probe([a + u * x + v * 2, y, b + v * x - u * 2], [-v, 0, u])
  return (hit.depth - b - v * x) / u
}

test('Gilsey: paired narrow Broadway windows, triplet at the clip, single arched head on 29th', () => {
  for (const x of [7.63, 9.18]) near(front(x, 12.2).depth, 0.24)
  near(front(8.4, 12.2).depth, 0)
  for (const x of [1.53, 2.65, 3.77]) near(wall(1, x, 21.2), 0.24)
  near(wall(1, 2.65, 21.92), 0.24)
  near(wall(1, 1.53, 21.92), 0)
  near(wall(2, 7, 21.92), 0.24)
  near(wall(2, 3.29, 2.08), 0.44)
  near(wall(1, 2.65, 29.95), -0.32)
  for (const i of [0, 1, 2]) near(wall(i, 2.2, 23.75), -0.47)
})

test('Gilsey: no projecting relief or openings through the two existing shop backings', () => {
  for (const x of [8.26, 9.18, 10.36, 10.85, 11.52, 12, 14.31, 15.4, 15.76])
    for (const h of [0.15, 1.45, 3.81]) near(front(x, h).depth, 0)
  for (const x of [0.25, 2.84, 5.42])
    for (const h of [0.15, 1.45, 3.81]) near(wall(4, x, h), 0)
})

test('Gilsey: lower deck, three high fields, cone and roof slope', () => {
  for (const [x, d, h] of [[13, 11, 33.78], [8, 6, 36.9], [19, 24, 38.46],
    [7, 19.5, 40.1], [12.38, 30.18, 45.05], [8, 2.08, 33.46]]) {
    const hit = top(x, d)
    near(hit.height, h)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(1, 9), undefined)
})

test('Gilsey: packed extent, nondegenerate faces and triangle ceiling', () => {
  assert.ok(index.length / 3 <= 12000)
  for (const { x, y, z } of points) {
    assert.ok(y >= -0.651 && y <= 45.051 && z >= -0.48 && z <= 51.92)
    assert.ok(x > -1.41 && x < 33.8)
    if (y < 2.5) assert.ok(z >= -0.27)
  }
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})
