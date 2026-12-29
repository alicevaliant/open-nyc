import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1057054.js'
import spec from '../surveys/1057054.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 60, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('240 Riverside Drive: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Riverside wedge: roof steps, inset tank and narrow end', () => {
  near(roof(6, 2).h, 39.89)
  near(roof(24, 5).h, 43)
  near(roof(18, 8).h, 47.08)
  near(roof(16.36, 3.81).h, 49.16)
  assert.equal(roof(4, 8), undefined)
})

test('Riverside: paired recessed sash give way to a deeper entry and raised relief belt', () => {
  for (const x of [3.74, 15.43, 17.26, 29.22]) {
    const glass = front(x, 14.53)
    assert.ok(glass.kind > 9.125)
    near(glass.z, -0.168)
  }
  near(front(16.35, 14.53).z, 0)
  near(front(15.48, 1.6).z, -0.47)
  assert.ok(front(24.56, 7).z > 0.15)
  assert.ok(front(16.37, 41.1).kind > 9.125)
})
