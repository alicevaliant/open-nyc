import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047024.js'
import spec from '../surveys/1047024.json' with { type: 'json' }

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

test('Brick Presbyterian Church: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Park Avenue: shaded three-bay porch behind the columns and separate small entrance', () => {
  near(front(8.13, 4).z, -0.466)
  near(front(12.67, 6).z, -0.491)
  for (const x of [6.15, 10.45, 14.57]) {
    near(front(x + 0.18, 2.2).z, -3.19)
    assert.equal(front(x + 0.18, 7.2).kind, 9.375)
  }
  near(front(25.28, 2.3).z, -2.94)
  near(front(10.74, 21.42).z, -3.235)
})

test('Park Avenue: pitched nave, stepped side roof and tower lantern', () => {
  near(roof(10.46, 22).h, 18.38)
  near(roof(24.7, 18).h, 10.05)
  near(roof(25, 31).h, 8.36)
  near(roof(25, 38).h, 11.14)
  near(roof(13.01, 6.25).h, 36.29)
  near(Math.max(...points.map(p => p.y)), 44.71)
})
