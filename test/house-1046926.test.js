import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1046926.js'
import spec from '../surveys/1046926.json' with { type: 'json' }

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

test('1067 Fifth Avenue: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('1067 Fifth Avenue: front ridge, flat roof, stepped core and notch in the T', () => {
  near(roof(5.1, 1.5).h, 46.24)
  near(roof(8, 7).h, 43.63)
  near(roof(5.61, 15).h, 50.36)
  near(roof(7.8, 18).h, 51.75)
  near(roof(4, 24).h, 46.52)
  assert.equal(roof(1, 24), undefined)
})

test('1067 Fifth Avenue: paired panes, turned shoulders, alternating balconies and canopy', () => {
  for (const x of [3.36, 7.6, 11.84]) {
    for (const y of [8, 11.5, 14.5, 18, 21.5, 25, 28.1, 31.4, 34.9, 41.1]) {
      for (const offset of [-0.52, 0.52]) assert.equal(front(x + offset, y).kind, 9.375)
    }
    near(front(x, 14.5).z, 0.092)
  }
  near(front(3.36, 17.14).z, 0.56)
  near(front(7.6, 30.52).z, 0.74)
  near(front(7.6, 2.67).z, 4.72)
  near(front(8.73, 12.81).z, 0)
  near(front(8.73, 12.3).z, 0.03)
})
