import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1034203.js'
import spec from '../surveys/1034203.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 70, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('44 West 44th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('West 44th: stepped cornice, two decks, rooftop masses and open notch', () => {
  for (const [x, d, h] of [[7, 1, 39.1], [7, 1.8, 41.65], [4, 8, 42.47], [13, 52, 42.375],
    [6, 17, 53.11], [2.6, 30, 47.195]]) near(roof(x, d).h, h)
  assert.equal(roof(12, 31), undefined)
})

test('West 44th: columned entry, recessed triple middle tier, arched gallery', () => {
  near(front(7.48, 1.71).z, -0.88)
  near(front(6.05, 2.3).z, 0.451)
  assert.ok(front(7.69, 8.94).z > 0.74)
  for (let i = 0; i < 7; i++) {
    for (const x of [1.86, 3.7, 6.13, 7.69, 9.25, 11.72, 13.55]) {
      // The carved central crest hides the bottom of the first tier.
      const hit = front(x, i === 0 ? 10.51 : 9.18 + 3.08 * i)
      near(hit.z, x > 5 && x < 10 ? -1.4 : -0.21)
      assert.equal(hit.kind, 9.375)
    }
  }
  near(front(7.55, 34.58).z, -0.21)
  near(front(7.55, 35.21).z, 0)
})
