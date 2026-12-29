import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1015650.js'
import spec from '../surveys/1015650.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 100, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('220 Fifth Avenue: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('220 Fifth Avenue: two elevated roofs either side of the central flat and its street skirt', () => {
  for (const [x, d, h] of [[5, 7, 82.33], [34, 8, 81.86], [18, 9, 74.08], [24, 13, 79.58]]) {
    near(roof(x, d).h, h)
  }
  near(roof(18, 2).h, 78.88)
  assert.equal(roof(14, 16), undefined)
  assert.equal(roof(16, -1.1), undefined)
})

test('220 Fifth Avenue: nine and four tall arched lights above eleven rows of paired sash', () => {
  for (const x of [2.75, 6.78, 11.03, 15.35, 19.65, 23.91, 28.09, 32.25, 36.12]) {
    for (let i = 0; i < 11; i++) near(front(x + 0.52, 15.3 + i * 3.715).z, -0.245)
    near(front(x + 0.42, 68.85).z, -0.25)
    near(front(x + 1.15, 69.18).z, 0)
    near(front(x, 59.38).z, 0.68)
  }
  for (const d of [2.42, 6.13, 10.11, 13.83]) {
    const at = (y) => cast([42, y, -d - 0.52], [-1, 0, 0])
    assert.equal(at(68.85).kind, 9.25)
    assert.equal(at(15.35).kind, 9.25)
  }
})
