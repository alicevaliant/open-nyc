import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1081059.js'
import spec from '../surveys/1081059.json' with { type: 'json' }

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
const front = (x, h) => cast([x, h, 5], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('59 West 44th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('59 West 44th: parapet, lower deck, raised rectangle and skew west edge', () => {
  for (const [x, d, h] of [[6, 0.15, 44], [8, 1.84, 42.67], [8, 4, 46.35], [18, 4.2, 42.67]]) {
    near(roof(x, d).h, h)
  }
  assert.equal(roof(2.5, 9.1), undefined)
  near(roof(20.53, 9.1).h, 42.67)
})

test('59 West 44th: paired folded stacks stand forward of three inset center lights', () => {
  for (const y of [11, 13.86, 17.3, 21, 24.4, 27.8, 30.73, 34.22, 37.9]) {
    for (const x of [2.14, 5.95, 16.02, 19.75]) {
      near(front(x, y).z, 0.71)
      assert.equal(front(x, y).kind, 9.375)
      assert.ok(front(x - 0.84, y).z < 0.56 && front(x - 0.84, y).z > 0.37)
    }
    for (const x of [9.55, 11.22, 12.89]) {
      near(front(x, y).z, -0.23)
      assert.equal(front(x, y).kind, 9.375)
    }
  }
  near(front(3.45, 37.3).z, 0.92)
  near(front(4.11, 8.74).z, 0.55)
  near(front(11.22, 10).z, 0.28)
})
