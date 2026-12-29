import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1076316.js'
import spec from '../surveys/1076316.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const a = spec.ring[0], b = spec.ring[1]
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
const roof = (x, d) => cast([x, 80, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('321 East 73rd Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('East 73rd: broad deck, central box, measured cross-slope at right and notch behind', () => {
  for (const [x, d, y] of [[5, 7, 24.23], [12, 8, 26.86], [17, 10, 27.6421],
    [19, 12, 28.7956], [18, 20, 27.425], [19, 25, 24.23]]) near(roof(x, d).h, y)
  assert.equal(roof(21.8, 26), undefined)
})

test('East 73rd: six arched pairs, lower orders, and portico over two doors to the right', () => {
  for (const x of [2.33, 5.69, 9.03, 12.37, 15.75, 19.04]) {
    const pane = front(x + 0.34, 20.51)
    assert.equal(pane.kind, 9.375)
    near(pane.z, -0.32)
    near(front(x + 0.34, 15.89).z, -0.22)
  }
  for (const x of [2.47, 5.8, 9.07, 12.38, 15.73, 18.99]) {
    near(front(x - 0.38, 10.98).z, -0.34)
    near(front(x + 0.38, 6.82).z, -0.3)
  }
  for (const x of [12.58, 16.24]) near(front(x, 2.5).z, -0.47)
  near(front(14.55, 5.7).z, 1.75)
  near(front(5.7, 5.7).z, -0.3)
  near(front(8, 25.1).z, 1.43)
})
