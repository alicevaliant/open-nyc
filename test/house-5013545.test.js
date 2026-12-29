import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-5013545.js'
import spec from '../surveys/5013545.json' with { type: 'json' }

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

const side = (d, h) => probe([28, h, d], [-1, 0, 0])

test('Saint Paul’s: recessed rose, lancets and porch flower', () => {
  assert.ok(position.every(Number.isFinite) && index.length < 36000)
  near(front(6.685, 7.81).depth, 0.285)
  near(front(6.685, 8.72).depth, 0.22)
  near(front(6.685, 8.245).depth, 0.162)
  for (const x of [3.45, 9.78]) {
    near(front(x, 4.28).depth, 0.31)
    assert.equal(front(x, 4.28).kind, 9.375)
  }
  near(front(6.685, 11.95).depth, 0.33)
  for (const d of [18.36, 22.66, 3.606]) assert.equal(side(d, d < 5 ? 5.66 : 3.57).kind, 9.375)
  near(top(18.1, 3.606).h, 8.61)
})

test('Saint Paul’s: rising nave axis, separate rear ridge and steep cross porch', () => {
  for (const d of [2.3, 16.6, 30.2]) {
    const x = 6.68465 + 0.013601 * d
    near(top(x, d).h, 14.01375)
    near(top(x + 2.5, d).h, 14.01375 - 2.5 * 1.236376)
  }
  for (const d of [29.7, 41.3]) near(top(17.12213 + 0.004105 * d, d).h, 9.90434)
  near(top(16, 3.0585 + 0.03022 * 16).h, 7.07903)
  near(top(16, 4.0585 + 0.03022 * 16).h, 7.07903 - 1.82104)
  near(top(13.5, 29).h, 5.81)
  assert.equal(top(16, 12), undefined)
})
