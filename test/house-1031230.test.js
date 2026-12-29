import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1031230.js'
import spec from '../surveys/1031230.json' with { type: 'json' }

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

test('7 West 83rd Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('West 83rd: low shoulders and gable ahead of a broad hall and east tower', () => {
  for (const [x, d, y] of [[4, 0.5, 19.4], [21.35, 0.2, 28.1], [13, 5, 23.37],
    [4, 11, 27.49], [24, 12, 29.72], [44, 16, 39.12], [44, 29, 10.98]]) {
    near(roof(x, d).h, y)
  }
  assert.equal(roof(44, 1), undefined)
})

test('West 83rd: deep nave lights, smaller wing openings and a single canopy', () => {
  for (const x of [13.3, 20.13, 26.96]) {
    near(front(x + 0.4, 6.4).z, -1.53)
    near(front(x + 0.4, 11.6).z, -1.53)
    near(front(x + 2.82, 6).z, 0.23)
    near(front(x, 14.3).z, 0)
  }
  for (const x of [4.83, 38.25]) {
    for (const y of [8.6, 12.4, 16.2]) near(front(x + 0.1, y).z, -0.21)
  }
  near(roof(38.25, -2.5).h, 3.7)
  assert.equal(roof(4.83, -2.5), undefined)
})
