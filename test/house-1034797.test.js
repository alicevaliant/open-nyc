import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1034797.js'
import spec from '../surveys/1034797.json' with { type: 'json' }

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

test('11 West 54th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('11 West 54th: low front terrace, lifted middle roof and notched tail', () => {
  for (const [x, d, y] of [[3, 3.2, 21.29], [7, 13, 24.16], [5, 21.9, 20.19], [13, 18.1, 20.19]]) {
    near(roof(x, d).h, y)
    assert.equal(roof(x, d).kind, 5)
  }
  assert.equal(roof(11, 21), undefined)
  assert.equal(roof(6, -2), undefined)
})

test('11 West 54th: five tall lights, keyed heads and projecting central balconies', () => {
  for (const x of [1.64, 4.57, 7.57, 10.52, 13.45]) {
    for (const y of [6.52, 10.4, 14.18]) {
      near(front(x, y).z, -0.215)
      assert.equal(front(x, y).kind, 9.375)
    }
    near(front(x, 15.24).z, 0.18)
  }
  near(front(7.57, 5.71).z, 1.52)
  near(front(7.57, 10.69).z, 1.1)
  near(front(1.64, 5.71).z, 0.676) // centre post stands 30 mm proud
  near(front(1.64, 16.4).z, 0.81)
})
