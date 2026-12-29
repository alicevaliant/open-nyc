import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1034835.js'
import spec from '../surveys/1034835.json' with { type: 'json' }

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

test('12 West 56th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('12 West 56th: rising and falling planes, rear deck and lower west inset', () => {
  for (const [x, d, h] of [[1.65, 2, 5.565], [1.65, 8, 9.22], [8, 2, 18.405 + (22.915 - 18.405) * 2 / 4.57],
    [8, 4.83, 22.915], [9, 6, 22.915 - (22.915 - 20.785) * 0.95 / 1.79],
    [10, 12, 20.785], [14, 11, 14.81], [2, 22, 20.665]]) {
    near(roof(x, d).h, h)
    assert.equal(roof(x, d).kind, 5)
  }
})

test('12 West 56th: arched entry at left and three separate ranks under the overhang', () => {
  near(front(2.05, 3.31).z, -0.38)
  assert.equal(front(2.61, 3.55).kind, 0)
  near(front(8.275, 2.01).z, -0.237)
  for (const x of [5.25, 9.075, 12.95]) {
    near(front(x + 0.28, 6.75).z, -0.244)
    for (const y of [11.4, 14.75]) near(front(x + 0.28, y).z, -0.193)
    assert.equal(front(x, 8.86).kind, 0)
    near(front(x, 17.57).z, 1.18)
  }
})
