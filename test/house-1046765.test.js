import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1046765.js'
import spec from '../surveys/1046765.json' with { type: 'json' }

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

test('52 East 83rd Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36001)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})


test('52 East 83rd: falling main roof, low rear extension and open notch', () => {
  near(roof(2, 2).h, 17.895)
  near(roof(5, 15).h, 17.3815)
  near(roof(5, 20).h, 10.463)
  assert.equal(roof(3, 20), undefined)
})

test('52 East 83rd: two three-bay rows, deep left entrance, unequal dormers and balcony', () => {
  for (const y of [7.76, 11.65]) {
    for (const x of [1.44, 3.86, 6.23]) {
      near(front(x, y).z, -0.24)
      near(front(x, y).kind, 9.375)
    }
  }
  near(front(1.02, 3.85).z, -0.333)
  for (const x of [3.85, 6.24]) near(front(x, 3.78).z, -0.24)
  near(front(1.42, 6.7).z, 0.91)
  for (const x of [1.41, 3.77, 6.1]) near(front(x, 15.43).z, 0.142)
  near(front(3.79, 16.25).kind, 9.375)
  near(front(2.9, 15.08).z, 0.69)
  near(roof(5.2, 0.4).h, 18.79)
  near(roof(1.23, -1.2).h, 2.47 - 2 * 2.47 / 14)
  near(roof(5, -3.32).h, 0.19)
})
