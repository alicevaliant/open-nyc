import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1067571.js'
import spec from '../surveys/1067571.json' with { type: 'json' }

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

test('West 13th: five recessed entries, paired center light and arched wings', () => {
  for (const x of [8.55, 11.48, 15.3, 19.14, 22.05]) {
    near(front(x + 0.09, 2.2).depth, x === 15.3 ? 0.16 : 0.15)
    near(front(x + 0.17, 2.91).depth, 0.3)
  }
  for (const x of [1.98, 5.48, 8.55, 11.48, 14.72, 15.88, 19.14, 22.05, 25.39, 28.79]) {
    for (const h of [6, 11.67]) {
      const p = front(x + 0.117, h)
      near(p.depth, 0.19)
      assert.equal(p.kind, 9.375)
    }
  }
  near(front(5.61, 8.61).depth, 0.19)
  near(front(6.12, 8.81).depth, 0)
  near(front(15, 4.8).depth, -0.245)
})

test('two front ridges, falling center roof, rear hall and court cutouts', () => {
  for (const [x, d, h] of [[4.29, 3, 17.25], [26.85, 4, 17.18], [15, 6, 15.448],
    [3, 12, 16], [3, 17, 18], [15.38, 23, 17.75], [18.38, 21, 16.811]]) {
    near(top(x, d).h, h)
  }
  for (const [x, d] of [[8, 26], [12, 29], [28, 13], [23, 19]]) assert.equal(top(x, d), undefined)
})

test('measured roofs stay within mesh budget and have no zero area faces', () => {
  assert.ok(index.length / 3 < 12000)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(vertices[index[i]], vertices[index[i + 1]], vertices[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `degenerate triangle ${i / 3}`)
  }
})
