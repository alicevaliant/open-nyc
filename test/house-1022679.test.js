import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1022679.js'
import spec from '../surveys/1022679.json' with { type: 'json' }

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

test('138 West 48th: six upper lights, recessed doors, canopy waves and fluted columns', () => {
  for (const center of [7.49, 10.88, 14.26]) {
    for (const dx of [-0.26, 0.26]) {
      const p = front(center + dx, 7.84)
      assert.equal(p.kind, 9.375)
      near(p.depth, 0.147)
    }
  }
  for (const x of [3.7, 7.96, 11.39, 14.77, 18.91]) near(front(x, 1.92).depth, 0.367)
  near(front(5.68, 4.56).depth, -0.79)
  near(probe([7.05, 5.12, -5], [0, 0, 1]).depth, -4.06)
  near(top(10.87, -2.72).h, 4.42)
  assert.equal(top(2.9, -2.72), undefined)
})

test('138 West 48th: changing width and stepped roofs above sidewalk datum', () => {
  near(top(8, 2).h, 13.14)
  near(top(8, 9).h, 14.66)
  near(top(4, 26).h, 20.87)
  near(top(11, 26).h, 22.99)
  assert.equal(top(22.4, 14), undefined)
  near(top(22.4, 24).h, 20.87)
  for (const z of [2, 9, 26]) {
    for (const dir of [-1, 1]) assert.ok(probe([11, 8, z], [dir, 0, 0]))
  }
  assert.ok(index.length / 3 <= 12000)
})
