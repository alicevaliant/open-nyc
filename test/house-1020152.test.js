import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1020152.js'
import spec from '../surveys/1020152.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / length, position[i + 1] + 0.68, (z * dx - x * dz) / length))
}
function cast(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction)), p = new Vector3()
  let distance = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      hit = { h: p.y, z: p.z, kind: detail[a * 3 + 2] }
      distance = d
    }
  }
  return hit
}
const roof = (x, d) => cast([x, 65, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('243 East 34th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('243 East 34th: arches, left door landing and projecting center balcony', () => {
  near(front(1.32, 2.71).z, -0.33)
  for (const x of [1.32, 3.52, 5.76]) {
    assert.equal(front(x, 3.19).kind, 9.375)
    assert.equal(front(x + 0.55, 3.29).kind, 0)
  }
  near(cast([1.32, 2, 0.48], [0, -1, 0]).h, 0.64)
  near(roof(3.6, -0.85).h, 4.29)
  for (const x of [1.22, 3.26, 5.67]) near(front(x, 5.68).z, -0.17)
  for (const x of [1.3, 3.5, 5.78]) near(front(x, 9.41).z, -0.17)
  for (const x of [1.47, 5.69]) assert.equal(front(x, 12.98).kind, 9.375)
})

test('243 East 34th: mansard, two tilted roofs, raised areas and clipped back corners', () => {
  for (const [x, d, h] of [[1, 1.87, 16.81], [1.5, 5, 15.8765], [3.8, 8, 18.04],
    [4, 15, 15.6615], [3.5, 16, 8.9004], [2, 21, 9.91], [2, 29, 9.1097]]) near(roof(x, d).h, h)
  assert.equal(roof(-1, 29), undefined)
  assert.equal(roof(5.5, 29.5), undefined)
})
