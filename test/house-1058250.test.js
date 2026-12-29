import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1058250.js'
import spec from '../surveys/1058250.json' with { type: 'json' }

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

test('180 West 135th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('180 West 135th: six glass blocks and two outer wings stand ahead of the upper center', () => {
  for (const x of [17.18, 20.62, 23.88, 27.29, 30.62, 33.95]) {
    const pane = front(x, 12.76)
    near(pane.z, -5.269)
    assert.equal(pane.kind, 9.375)
    assert.equal(front(x, 11.35).kind, 0)
  }
  for (const x of [9.1, 11.25, 13.41, 37.61, 39.72, 41.73]) {
    const pane = front(x, 23.23)
    near(pane.z, -5.401)
    assert.equal(pane.kind, 9.375)
  }
  for (const x of [17, 19.98, 22.74, 25.67, 28.39, 31.26, 34.21]) {
    near(front(x, 22).z, -13.781)
  }
})

test('180 West 135th: tower over east wing only, inset court and low stepped rear', () => {
  for (const [x, d, h] of [[3, 2, 4.16], [11, 5.95, 30.84], [11, 8.1, 36.72], [11, 11.3, 54.62],
    [23, 9, 16.49], [41, 8.1, 36.72], [14, 20, 39.8], [31, 20, 36.72], [14, 25, 13.37],
    [31, 25, 10.26], [38, 25, 13.37], [4, 26, 2.8]]) near(roof(x, d).h, h)
  assert.equal(roof(31, 2), undefined)
})
