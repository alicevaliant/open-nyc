import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1064328.js'
import spec from '../surveys/1064328.json' with { type: 'json' }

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


test('Dyckman: two steel sash tiers, one louvre and a recessed rolling door', () => {
  for (const x of [4.6, 6.25, 7.24]) {
    for (const y of [5.2, 9.4]) assert.equal(front(x, y).kind, 9.375)
  }
  assert.equal(front(2.1, 8.62).kind, 9.375)
  assert.equal(front(10.12, 8.62).kind, 0)
  near(front(5.62, 1.7).depth, 0.2)
  near(front(5.62, 3.7).depth, -0.39)
  near(front(5.28, 6.1).depth, -0.072)
  assert.equal(front(12.75, 5.45).kind, 9.375)
  assert.equal(front(14.55, 5.45).kind, 9.375)
})

test('Dyckman: steps down twice across the roof, below the high central parapet', () => {
  for (const d of [3, 12, 21]) {
    near(top(2, d).h, 15.56)
    near(top(7, d).h, 13.78)
    near(top(15, d).h, 7.74)
  }
  near(top(6, 0.18).h, 16.73)
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
})
