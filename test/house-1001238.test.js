import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1001238.js'
import spec from '../surveys/1001238.json' with { type: 'json' }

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

test('St Peter’s: broad gabled roof with a high cross near the front ridge', () => {
  for (const [x, d, y] of [[13.43, 1.63, 24.79], [12.4, 1.62, 23.76], [13.43, 22, 19.33],
    [5, 12, 17.01], [22, 26, 16.85]]) {
    const hit = top(x, d)
    assert.ok(Math.abs(hit.height - y) < 0.035, `${hit.height} near ${y}`)
    if (d > 2) assert.equal(hit.kind, 5)
  }
  assert.equal(top(26.5, 37.15), undefined)
  assert.equal(top(0.5, 36.83), undefined)
})

test('six columns stand well forward of three portals, above the broad stair', () => {
  for (const x of [1.48, 6.26, 11.04, 15.83, 20.61, 25.39]) {
    assert.ok(Math.abs(front(x, 6.1).depth - 0.8) < 0.01)
    near(front(x, 13.1).depth, 0.8)
  }
  for (const x of [8.5, 13.6, 18.3]) assert.ok(front(x, 4).depth > 5.45)
  assert.ok(front(13.6, 8.17).depth > 5.45)
  near(front(8.5, 8.17).depth, 5.24)
  for (let i = 0; i < 11; i++) near(probe([12, 4, 0.26 - i * 0.263], [0, -1, 0]).height, 2.05 * (11 - i) / 12)
  assert.equal(top(12, -2.56), undefined)
})

test('Church Street: all six tall lights are recessed, with pale panels above', () => {
  const side = (y, d) => probe([30, y, d], [-1, 0, 0])
  for (const d of [10.19, 14.38, 18.53, 22.75, 26.8, 30.93]) {
    assert.equal(side(6.14, d).kind, 9.375)
    assert.equal(side(11.18, d).kind, 0)
    assert.equal(side(6.14, d + 1.2).kind, 0)
  }
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})
