import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1076265.js'
import spec from '../surveys/1076265.json' with { type: 'json' }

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

test('25 West 52nd: stepped podium, not a second tower', () => {
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite))
  near(top(2, 0.6).h, 26.82)
  near(top(8.8, 0.6).h, 26.56)
  near(top(5, 2.1).h, 24.87)
  assert.equal(top(8, 10), undefined)
  near(top(9, 26).h, 6.15)
  near(top(15, 26).h, 8.12)
})

test('25 West 52nd: jointed shaft, alternating arch wedges and recessed entrance', () => {
  const x = span * TILE / 8192
  near(front(x - 2.45, 1.32).depth, -0.33)
  near(front(x, 7.8).depth, -0.42)
  near(front(x, 6.93).depth, 1.18)
  near(front(x + 2.51, 4.75).depth, -0.26)
  near(front(x + 1.68, 1.72).depth, 1.18)
  assert.ok(front(x + 1.68, 1.72).kind > 9.125)
})
