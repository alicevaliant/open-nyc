import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1031645.js'
import spec from '../surveys/1031645.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 60, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('333 Central Park West: recessed outer pairs, triplet, later double and patterned spandrel', () => {
  for (const x of [0.51, 2.63, 3.45, 4.23, 6.35]) {
    const hit = front(x, 5.91)
    near(hit.depth, 0.18)
    assert.equal(hit.kind, 9.375)
  }
  near(front(3.455, 9.24).depth, 0.012)
  near(front(4.014, 7.941).depth, -0.149)
  near(front(3.46, 27.65).depth, -0.02)
  near(front(1.6, 5.26).depth, -0.33)
})

test('333 Central Park West: stepped footprint keeps the park court open between its two wings', () => {
  assert.equal(top(3.5, -7), undefined)
  for (const [x, d] of [[-2, -7], [9, -7], [3.5, 4]]) near(top(x, d).h, 41.09)
  assert.ok(index.length / 3 <= 12000)
})
