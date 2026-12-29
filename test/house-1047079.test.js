import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047079.js'
import spec from '../surveys/1047079.json' with { type: 'json' }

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

test('60 East 93rd Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 30000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('60 East 93rd: six recessed lights, rail lips, basement bars and hooded dormers', () => {
  for (const x of [3.25, 6.95, 10.64]) {
    for (const y of [3.59, 8.36]) {
      const p = front(x + 0.21, y)
      assert.equal(p.kind, 9.375)
      near(p.z, -0.29)
    }
    near(front(x, 2.89).z, 0.225)
    near(front(x, 0.7).z, -0.039)
    near(front(x + 0.23, 14.09).z, -0.596)
    near(front(x, 14.99).z, -0.365)
  }
  near(front(5, 11.89).z, 0.387)
  near(front(5, 12.66).z, -0.016)
})

test('60 East 93rd: lower side passage, main steps and separate rear volume', () => {
  for (const [x, d, h] of [[5, 4, 16.31], [6, 9, 19.01], [11, 15, 19.31],
    [3.3, 18.5, 22.71], [7, 20, 19.6], [16, 21, 3.69], [15.3, 6, 7.05]]) {
    near(roof(x, d).h, h)
  }
  assert.equal(roof(15, 0.75), undefined)
  assert.equal(roof(15, 25.23), undefined)
  for (let i = 0; i < 5; i++) near(roof(15, 1.43 + 0.293 * i).h, 0.155 * (i + 1))
})
