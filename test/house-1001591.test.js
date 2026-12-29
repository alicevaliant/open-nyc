import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1001591.js'
import spec from '../surveys/1001591.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 64, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 8], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('105 Chambers Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('105 Chambers Street: low end plates, transverse channels and higher core', () => {
  near(roof(5, 3).h, 22.8)
  near(roof(5, 9).h, 20.82)
  near(roof(1.5, 16).h, 27.02)
  near(roof(9, 23.4).h, 26.24)
  near(roof(8, 29).h, 24.64)
  near(roof(6, 36).h, 23.63)
  near(roof(8, 39).h, 21.16)
  near(roof(4, 43).h, 22.87)
  assert.equal(roof(5, 47), undefined)
})

test('105 Chambers Street: 32 rounded lights and deep entrance between display bays', () => {
  for (const x of [1.123, 2.92, 4.717, 6.514, 8.311, 10.108, 11.905, 13.702]) {
    for (const h of [8.87, 12.9, 16.71, 20.13]) {
      const glazing = front(x + 0.16, h + 0.42)
      assert.equal(glazing.kind, 9.375)
      near(glazing.z, 0.055)
      near(front(x + 0.16, h + 0.63).z, 0.297)
    }
  }
  near(front(7.41, 2).z, 0.045)
  near(front(7.41, 4.91).z, 0.53)
  near(front(7.41, 5.68).z, 0.307)
  for (const x of [1.12, 2.92, 4.72, 10.11, 11.91, 13.7]) {
    near(front(x, 2.7).z, 0.024)
  }
})
