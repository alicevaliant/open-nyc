import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3335929.js'
import spec from '../surveys/3335929.json' with { type: 'json' }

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

test('St. Ann and the Holy Trinity: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length < 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Montague Street: aisle and nave slopes meet beneath the pinnacle row', () => {
  for (const [d, expected] of [[2, 11.165], [9, 21.217], [11, 22.626], [13, 21.233], [20, 11.152]]) {
    near(roof(17, d).h, expected)
  }
  for (const x of [8.24, 12.14, 15.98, 19.77, 23.6, 27.45, 31.24]) near(roof(x, 4.35).h, 22.28)
  near(roof(4.31, 3.97).h, 23.25)
  near(roof(34.88, 3.97).h, 25)
})

test('Clinton Street: hip higher than corner shafts; cross, belt, tilting blades and pointed recess', () => {
  near(roof(39.35, 10.84).h, 35.55)
  near(roof(40.35, 10.84).h, 35.24)
  near(roof(42.85, 6.84).h, 34.65)
  const axis = 39.145
  for (const [y, z] of [[22.63, -6.505], [24.69, -6.5], [25, -6.924], [25.12, -7.027], [31.6, -7.28], [33.7, -6.74]]) {
    near(front(axis, y).z, z)
  }
  assert.equal(roof(40, 1), undefined)
  assert.equal(roof(40, 20), undefined)
})
