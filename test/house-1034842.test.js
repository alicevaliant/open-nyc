import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1034842.js'
import spec from '../surveys/1034842.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack(), vertices = []
const [ax, az] = spec.ring[0], [bx, bz] = spec.ring[1]
const span = Math.hypot(bx - ax, bz - az), u = (bx - ax) / span, v = (bz - az) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ax * TILE) / 4096, z = position[i + 2] - (az * TILE) / 4096
  vertices.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir)), p = new Vector3()
  let nearest = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(vertices[a], vertices[b], vertices[c], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      result = { h: p.y, depth: p.z, kind: detail[a * 3 + 2] }
    }
  }
  return result
}
const front = (x, y) => probe([x, y, -4], [0, 0, 1])
const top = (x, d) => probe([x, 42, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('30 West 56th: deep entry, waved meeting rail and balustrades on two separate tiers', () => {
  near(front(6.27, 2.91).depth, 0.62)
  for (const [x, y] of [[2.25, 2.01], [9.76, 1.59], [2.19, 6.6], [6.45, 11.43],
    [9.35, 11.9], [2.68, 15.45], [5.21, 15.45], [6.6, 15.45], [9.53, 15.45]]) {
    const p = front(x, y)
    near(p.depth, 0.19)
    assert.equal(p.kind, 9.375)
  }
  near(front(6.3, 7.39).depth, 0.09)
  near(front(6.93, 7.39).depth, 0.19)
  near(front(6.17, 4.63).depth, -0.917)
  near(front(6.17, 14.6).depth, -0.657)
  near(front(2.42, 18.26).depth, -0.79)
  near(front(6.17, 20.12).depth, -0.138)
})

test('Seligman: mansard, set-back roof, tapering high cap and low rear tiers', () => {
  for (const [x, d, h] of [[4, 0.56, 19.92], [5, 3, 21.52], [8, 5, 24.7], [8, 10, 28.29],
    [5, 11, 29.02], [3, 15.1, 27.8], [2, 20, 24.7], [2, 28, 11.02], [7, 28, 6.09], [11, 28, 25.76]]) {
    near(top(x, d).h, h)
  }
  assert.ok(top(1.93, 10.2).h > 35.7)
  near(top(2, 30.2).h, 11.02)
  assert.equal(top(11.2, 30.2), undefined)
})

test('30 West 56th: clear footway and nondegenerate packed triangles', () => {
  assert.ok(index.length / 3 < 8500)
  for (const p of vertices) {
    assert.ok(p.z >= -0.93 && p.y >= -0.651 && p.y <= 35.79)
    if (p.y < 2.35) assert.ok(p.z >= -0.19)
  }
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `degenerate triangle ${i / 3}`)
  }
})
