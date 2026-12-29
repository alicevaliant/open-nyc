import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1001885.js'
import spec from '../surveys/1001885.json' with { type: 'json' }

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

test('85 Leonard Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('85 Leonard: lower street deck, set-back stage and sharp rear drop', () => {
  for (const [x, d, h] of [[3, 0.1, 24.42], [3, 0.46, 24.2], [3, 2, 23.335], [3, 10, 26.81],
    [0.4, 19, 23.335], [3, 29, 26.81], [3, 30.3, 23.335], [3, 33, 3.81]]) near(roof(x, d).h, h)
  assert.equal(roof(3, 37), undefined)
})

test('85 Leonard: lower and upper paired sashes, projecting shelves and keystones', () => {
  for (const x of [1.409, 3.649, 5.889]) {
    for (const y of [7.3, 11.76, 13.73, 16.1, 19.36, 20.71]) {
      for (const offset of [-0.44, 0.44]) {
        const light = front(x + offset, y)
        assert.equal(light.kind, 9.375)
        near(light.z, -0.29)
      }
    }
    for (const [y, z] of [[6.32, 0.65], [14.63, 0.46], [15.4, 0.73], [21.6, 0.43], [24.39, 1.04]]) {
      near(front(x, y).z, z)
    }
  }
  for (const x of [0.289, 2.529, 4.769, 7.009]) {
    assert.ok(front(x, 12.4).z > 0.25)
    assert.ok(front(x, 19.8).z > 0.22)
  }
})
