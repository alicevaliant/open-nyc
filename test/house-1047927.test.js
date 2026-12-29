import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047927.js'
import spec from '../surveys/1047927.json' with { type: 'json' }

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

test('1025 Park Avenue: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('1025 Park Avenue: staggered rear, inset court and narrow right tail', () => {
  for (const [x, d, y] of [[8, 1.45, 15.04], [5, 4, 17.77], [4, 13, 18.23],
    [12, 12, 21.24], [12, 18.84, 3.88], [16.5, 19, 21.24]]) near(roof(x, d).h, y)
  assert.equal(roof(16.5, 20.4), undefined)
})

test('1025 Park Avenue: paired oriels, recessed lights and arched portal', () => {
  for (const x of [7.69, 9.24, 10.79]) {
    for (const y of [6.91, 9.08]) {
      const p = front(x, y)
      assert.equal(p.kind, 9.375)
      near(p.z, -0.79)
    }
  }
  for (const x of [4.71, 13.77]) {
    for (const y of [7.32, 9.09, 10.15]) near(front(x, y).z, 0.218)
  }
  near(front(9.12, 3.63).z, 0.103)
  near(front(9.12, 4.17).z, 0.27)
  near(roof(9.12, -0.96).h, 0.156)
  near(roof(9.72, -0.6).h, 0.31)
  near(roof(9.12, -0.6).h, 6.04)
  near(roof(9.12, -0.5).h, 6.24)
})
