import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047509.js'
import spec from '../surveys/1047509.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 100, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('the packed survey mesh is finite, within budget and has nonzero face areas', () => {
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('East 80th: measured ledges, deep north wing notch and high return clusters', () => {
  for (const [x, d, h] of [[1.5, 4, 34.32], [5.8, 1.88, 38.02], [18, 1.7, 41.7],
    [12.4, 21, 45.31], [12.4, 15.2, 49.27], [15, 4.7, 50.92], [14, 8, 58.33],
    [11.1, 6.8, 63.3], [14.5, 12.3, 63.3]]) near(top(x, d).height, h)
  assert.equal(top(1.5, 17), undefined)
  assert.equal(top(8, 27.6), undefined)
})

test('the two street walls have different rhythms, including paired sash and the pale projecting bay', () => {
  for (const x of [1.46, 3.29, 5.09, 7.43, 8.21, 11.11, 13.6, 14.13, 17.27, 19.93]) {
    const hit = front(x, 22.68)
    assert.equal(hit.kind, 9.375, `front ${x} ${hit.depth}`)
    near(hit.depth, 0.16)
  }
  near(front(17.58, 5.7).depth, -0.166)
  near(front(17.9, 3.3).depth, -0.4)
  const east = (d, y) => probe([26, y, d], [-1, 0, 0])
  for (const d of [3, 6.65, 10.18, 12.12, 18.19, 23.72, 25.64]) assert.equal(east(d, 19.3).kind, 9.375)
  assert.equal(east(8, 19.3).kind, 0)
  for (const { x, y, z } of points) {
    assert.ok(y < 63.31 && y >= -0.65)
    if (y < 2.7) assert.ok(z > -0.09 && x < 21.74)
  }
})
