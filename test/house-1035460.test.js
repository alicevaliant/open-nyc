import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1035460.js'
import spec from '../surveys/1035460.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 65, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('20 East 50th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('East 50th: street ridge, set-back roofs and lower rear deck', () => {
  for (const [x, d, h] of [[1, 0.24, 50.4], [8.31, 0.24, 51.9], [8, 2, 48.45],
    [9, 7, 52.43], [14, 8, 49.135], [16, 16, 49.9], [5, 26, 46.12]]) near(roof(x, d).h, h)
  assert.equal(roof(8, 31), undefined)
})

test('East 50th: three arches, paired lights and projecting central ribs', () => {
  for (const x of [4.25, 8.31, 12.37]) {
    near(front(x, 6.82).z, -0.05)
    near(front(x + 1.16, 6.55).z, -0.09)
    for (let i = 0; i < 9; i++) {
      const y = 9.4 + i * 3.73
      for (const offset of [-0.69, 0.69]) {
        const light = front(x + offset, y)
        assert.equal(light.kind, 9.375)
        near(light.z, -0.246)
      }
      near(front(x, y).z, 0.14)
    }
    assert.equal(front(x, 45.6).kind, 9.375)
  }
  for (const x of [6.28, 10.34]) near(front(x, 18).z, 0.39)
})
