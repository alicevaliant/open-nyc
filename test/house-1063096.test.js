import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1063096.js'
import spec from '../surveys/1063096.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 99, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('142 Audubon: four roof levels and the small high southern head follow the irregular returns', () => {
  near(top(-7.4, 5.4).h, 15.09)
  near(top(5, 2).h, 10.71)
  near(top(11.8, 6).h, 10.71)
  near(top(5, 6).h, 13.56)
  near(top(5, 16).h, 7.93)
  for (const [x, d] of [[-3, 14], [13, 15], [5, 19]]) near(top(x, d).h, 4.67)
  for (const [x, d] of [[-7.4, 2], [10, 16], [12, 18], [5, 21]]) assert.equal(top(x, d), undefined)
})

test('142 Audubon: shallow southern setback, six lower sashes and two rows with paired centers', () => {
  for (const x of [-4.39, -1.96, 1.35, 7.31, 10.54, 13]) {
    const p = front(x, 2.54)
    assert.equal(p.kind, 9.375)
    if (x < 0) assert.ok(p.depth > 0.69 && p.depth < 0.76)
    else near(p.depth, 0.141)
  }
  for (const h of [5.97, 8.83]) {
    for (const x of [-4.68, -2.86, -1.02, 1.51, 3.96, 4.69, 7.13, 9.62, 11.47, 13.35]) {
      assert.equal(front(x, h).kind, 9.375)
    }
    near(front(4.32, h).depth, -0.011)
  }
  near(front(4.69, 2.37).depth, 0.306)
  near(front(4.62, 3.48).depth, 0.31)
  near(front(4.32, 12.04).depth, -0.32)
  assert.equal(front(11, 13), undefined)
})

test('142 Audubon Avenue: finite packed triangles within the individual study budget', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `degenerate triangle ${i / 3}`)
  }
})
