import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1004283.js'
import spec from '../surveys/1004283.json' with { type: 'json' }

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

test('180 Stanton Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Stanton: spokes inside the deep opening, stone surrounds, doors behind gate', () => {
  for (const [x, y] of [[1.16, 7.84], [5.02, 8.47], [4.9, 4.18], [1.12, 4.27], [3.13, 4.17]]) {
    const p = front(x, y)
    assert.equal(p.kind, 9.375)
    assert.ok(p.z < -0.17)
  }
  near(front(3.55, 8.14).z, -0.188)
  near(front(3.84, 8.14).z, 0.076)
  near(front(2.69, 1.53).z, 1.12)
  near(front(2.89, 1.93).z, -0.285)
  near(front(1.16, 5.82).z, 0.302)
  near(front(3.07, 6.25).z, 0.201)
})

test('Stanton: parapet, valley, two measured high groups and rear taper', () => {
  for (const [x, d, y] of [[3, 0.19, 11.13], [2, 2, 10.4057], [2, 12, 11.06],
    [3, 19, 10.07146], [2, 20, 10.99], [2, 26, 10.25717]]) near(roof(x, d).h, y)
  assert.equal(roof(5.67, 23), undefined)
  assert.equal(roof(0.2, 30.33), undefined)
})
