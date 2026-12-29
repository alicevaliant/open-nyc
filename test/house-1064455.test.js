import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1064455.js'
import spec from '../surveys/1064455.json' with { type: 'json' }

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

// Distances on the return follow the skew footprint rather than a rotated box.
const skew = 0.527214 / 21.891945
const side = (d, y) => probe([11, y, d], [-1, 0, 0])
const local = (x, d) => x - skew * d

test('178 Bennett: separate door, triple lights and paired gable under slit', () => {
  near(front(1.28, 1.48).depth, 0.533)
  near(front(1.16, 6.1).depth, 0.145)
  for (const [x, h] of [[1.33, 5.9], [4.1, 2.35], [4.68, 3.19], [5.58, 5.9],
    [2.3, 8.9], [3.05, 9.42], [2.69, 11.63]]) {
    const p = front(x, h)
    near(p.depth, 0.167)
    assert.equal(p.kind, 9.375)
  }
  near(front(4.52, 3.22).depth, -0.039)
  near(front(1.11, 0.49).depth, -0.45)
  near(front(1.11, 0.1).depth, -1.35)
})

test('north return: ten window pairs under three dormers, not five', () => {
  for (const d of [2.92, 7.07, 11.16, 15.23, 19.08]) {
    for (const h of [2.35, 5.91]) {
      assert.equal(side(d + 0.19, h).kind, 9.375)
      assert.equal(side(d - 0.19, h).kind, 9.375)
      assert.equal(side(d, h).kind, 0)
    }
  }
  for (const d of [6.71, 10.48, 14.2]) {
    assert.equal(side(d + 0.24, 9.4).kind, 9.375)
    assert.ok(top(local(7, d), d).h > 10.6)
  }
  for (const d of [2.9, 18.8]) assert.ok(top(local(7, d), d).h < 9.25)
})

test('Bennett roof: offset ridge, skew eaves and coping; no degenerate faces', () => {
  near(top(2.435, 0.03).h, 14.23)
  for (const d of [1.2, 7, 18.7, 21.4]) {
    near(top(local(2.435, d), d).h, 13.692)
    for (const [x, y] of [[0.41, 11.63], [4.55, 11.59]]) {
      assert.ok(Math.abs(top(local(x, d), d).h - y) < 0.035)
    }
  }
  assert.equal(top(2, 22), undefined)
  assert.ok(index.length / 3 < 8500)
  for (const p of vertices) assert.ok(p.y >= -0.651 && p.y <= 14.231 && p.z >= -1.351)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `degenerate triangle ${i / 3}`)
  }
})
