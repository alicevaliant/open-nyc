import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1033308.js'
import spec from '../surveys/1033308.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 75, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} should be near ${b}`)

test('205 West 89th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('205 West 89th: lower court deck, open court, paired raised volumes and wrapped eaves', () => {
  for (const [x, d, h] of [[32, 7, 47.86], [32, 14, 43.8], [14, 33, 43.8], [50, 32, 43.8],
    [8, 14, 50.99], [55, 13, 50.92], [10, 44, 54.99], [54, 44, 54.95], [32, 0, 48.02], [65, 10, 48.02]]) {
    near(roof(x, d).h, h)
  }
  assert.equal(roof(32, 32), undefined)
  assert.equal(roof(32, -1.5), undefined)
})

test('205 West 89th: Broadway glazing, narrow lights, balcony and return', () => {
  for (const x of [3.06, 10.15, 26.94, 34.56, 41.49, 53.07, 60.27]) {
    near(front(x, 24.4).z, -2.25)
    assert.equal(front(x, 24.4).kind, 9.375)
  }
  near(front(53.4, 24.4).z, -2.06)
  near(front(46, 16.08).z, -0.97)
  near(front(60.1, 2.2).z, -2.48)
  assert.equal(cast([70, 24.4, -5.05], [-1, 0, 0]).kind, 9.375)
})
