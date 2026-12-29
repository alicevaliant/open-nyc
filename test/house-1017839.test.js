import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1017839.js'
import spec from '../surveys/1017839.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 90, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('44 Union Square: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('44 Union Square: two ranks of seven recessed sash bays and projecting portico', () => {
  for (const x of [2.3, 5.17, 8.72, 12.09, 15.45, 19.01, 22]) {
    for (const y of [6.99, 11.21]) {
      const p = front(x + 0.17, y)
      near(p.z, -0.2)
      assert.equal(p.kind, 9.375)
    }
  }
  near(front(7.14, 9.2).z, 0.46)
  near(front(10.19, 9.2).z, 0.686)
  near(front(12.09, 16.24).z, 0.607)
  near(front(4, 14.95).z, 0.74)
  assert.ok(front(10, 2).kind > 1.2 && front(10, 2).kind < 1.25)
})

test('44 Union Square: ridge, lower well, successive shoulders and notched rear', () => {
  for (const [x, d, h] of [[10, 3.2, 18.11], [12, 12, 14.14], [21, 12, 20.93], [13, 21, 17.99],
    [10, 31, 16.89], [17, 31, 20.25], [22, 31, 25.51], [14, 41, 19.37]]) near(roof(x, d).h, h)
  assert.equal(roof(24.5, 34), undefined)
  near(roof(24.5, 41).h, 19.37)
})
