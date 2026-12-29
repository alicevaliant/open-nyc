import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1053152.js'
import spec from '../surveys/1053152.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const a = spec.ring[0], b = spec.ring[1]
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
const roof = (x, d) => cast([x, 60, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 5], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Manhattan Center for Science and Mathematics: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('East portico: door and upper lights sit behind the two round shafts', () => {
  for (const x of [60.16, 63.84]) near(front(x, 10).z, -5.18)
  near(front(62.87, 5).z, -8.12)
  assert.equal(front(62.16, 8.1).kind, 9.375)
  near(front(54.93, 6).z, -5.52)
  for (const x of [37.63, 82.75, 103.68]) {
    assert.equal(front(x, 10.68).kind, 9.375)
    assert.equal(front(x, 14.5).kind, 9.375)
  }
})

test('East River side: raised center over low links and two end pavilions', () => {
  for (const [x, d, y] of [[62, 14, 21.72], [62.4, 34.2, 42.21], [9.6, 35.8, 26.86],
    [115.5, 33.2, 26.86], [32, 19, 3.5], [30, 30, 16.76], [30, 56, 12.78],
    [84, 20, 3.5], [94, 31, 16.74], [82, 24.8, 19.68]]) near(roof(x, d).h, y)
  assert.equal(roof(40, 5), undefined)
  assert.equal(roof(90, 10), undefined)
})
