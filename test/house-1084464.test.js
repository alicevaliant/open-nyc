import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1084464.js'
import spec from '../surveys/1084464.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack(), vertices = []
const [ax, az] = spec.ring[0], [bx, bz] = spec.ring[1]
const span = Math.hypot(bx - ax, bz - az), u = (bx - ax) / span, v = (bz - az) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ax * TILE) / 4096, z = position[i + 2] - (az * TILE) / 4096
  vertices.push(new Vector3(u * x + v * z, position[i + 1] + 0.9, v * x - u * z))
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

test('Chapel: colonnade stands clear of the doorway and of the two blind arches', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  for (const x of [3.52, 7.14, 10.86, 14.48]) {
    assert.ok(front(x, 2).depth < -0.48)
    assert.ok(front(x, 7).depth > front(x, 2).depth)
  }
  near(front(9, 4).depth, 3.29)
  near(front(9, 15.08).depth, 3.37)
  for (const x of [1.59, 16.41]) {
    near(front(x, 4).depth, -0.08)
    assert.equal(front(x, 4).kind, 0)
  }
  near(top(9, -1.5).h, 0.34)
})

test('Chapel: profile of nave and crossing, drum glazing and lantern', () => {
  near(top(8.9869, 6).h, 18.26935)
  near(top(6.9869, 6).h, 17.46012)
  near(top(20, 20.33941).h, 18.25625)
  near(top(9.12242, 20.42674).h, 34.98)
  near(top(9.12242, 20.42674 + 4 * Math.cos(Math.PI / 32)).h, 29.05457)
  assert.equal(front(9.12, 22).kind, 9.375)
})
