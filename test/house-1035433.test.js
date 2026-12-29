import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1035433.js'
import spec from '../surveys/1035433.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 40, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('5 East 48th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('5 East 48th Street: two corners, center parapet and separate roof levels', () => {
  for (const [x, d, h] of [[1.4, 0.55, 22.74], [7.8, 0.55, 22.74], [4.52, 0.22, 20.34],
    [5, 5, 19.4], [1.8, 10.6, 24.29], [1.5, 12.3, 25.27], [2, 18, 21.935],
    [5.6, 12, 19.266], [5.6, 18, 18.733], [1.1, 24, 14.31], [5.6, 24, 11.465]]) {
    near(roof(x, d).h, h)
  }
  assert.equal(roof(6.1, 26.5), undefined)
})

test('5 East 48th Street: arch profiles, balcony and divided upper lights', () => {
  for (const x of [1.14, 7.78]) {
    near(front(x, 8.1).z, -0.71)
    near(front(x + 0.65, 9.99).z, 0)
    assert.equal(front(x, 12.48).kind, 9.375)
    assert.equal(front(x - 0.23, 16.78).kind, 9.375)
  }
  near(front(4.45, 8.04).z, -0.87)
  near(front(4.45, 9.79).z, -0.87)
  near(front(4.45, 10.74).z, 0.903)
  near(front(4.45, 11.88).z, 0.88)
  for (const x of [2.95, 3.8, 4.98, 5.83]) near(front(x, 12.66).z, -0.218)
  for (const x of [3, 3.87, 4.76]) near(front(x + 0.115, 16.42).z, -0.218)
  near(roof(3.85, -3.1).h, 20.195)
})
