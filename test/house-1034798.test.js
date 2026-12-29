import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1034798.js'
import spec from '../surveys/1034798.json' with { type: 'json' }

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

test('7 West 54th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('7 West 54th: stepped masses and two cut-ins before the low rear wing', () => {
  for (const [x, d, h] of [[2, 3, 22], [5, 10, 24.81], [3, 13, 26.97], [6, 13, 28.78],
    [3, 16, 32.29], [5, 21, 27.265], [2.5, 25, 14.43], [5, 29, 14.43]]) {
    near(roof(x, d).h, h)
    assert.equal(roof(x, d).kind, 5)
  }
  assert.equal(roof(0.8, 23), undefined)
  assert.equal(roof(2.5, 28), undefined)
  assert.equal(roof(4, -1.5), undefined)
  near(roof(4, -1.25).h, 0.15)
})

test('7 West 54th: bowed rail, twin arches, paired upper lights and three recessed oculi', () => {
  near(front(3.53, 1.8).z, -0.48)
  near(front(3.86, 5.935).z, 0.91)
  assert.ok(front(2, 5.935).z < 0.76)
  for (const x of [2.15, 5.544]) {
    near(front(x + 0.21, 7).z, -0.26)
    near(front(x, 8.89).z, -0.26)
    assert.equal(front(x + 0.725, 8.89).kind, 0)
    assert.equal(front(x, 12.68).kind, 9.375)
    near(front(x, 17.56).z, 0.318)
  }
  for (const x of [1.301, 3.816, 6.274]) {
    near(front(x, 18.797).z, -0.434)
    assert.equal(front(x, 18.797).kind, 9.375)
  }
})
