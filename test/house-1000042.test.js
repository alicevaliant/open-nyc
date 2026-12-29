import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1000042.js'
import spec from '../surveys/1000042.json' with { type: 'json' }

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

test('1 Bowling Green: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Custom House: stepped north profile without filling the court or burying map rooftop equipment', () => {
  for (const [x, d, h] of [[12, 3.7, 32.435], [20, 10.4, 38.025], [28, 18.54, 29.68],
    [44.03, 21.28, 29.68], [52.23, 46.76, 29.68]]) near(roof(x, d).h, h)
  assert.equal(roof(31, 50), undefined)
  assert.equal(roof(26, 82), undefined)
  assert.equal(roof(7, 10).kind, 5)
})

test('Custom House: north columns, raised arched entry and three ranks of lights', () => {
  near(front(10.06, 7.5).z, 0.94)
  near(front(10.06, 20.94).z, 0.83)
  near(front(29.21, 14.8).z, -2.83)
  near(front(29.21, 16.09).z, -0.92)
  near(front(28.54, 5.01).z, -2.83)
  for (const x of [7.2, 12.87, 18.46, 39.48, 45.07, 50.74]) {
    for (const h of [8.93, 14.96, 19.55]) {
      const hit = front(x - 0.41, h)
      near(hit.z, -0.851)
      assert.equal(hit.kind, 9.375)
    }
  }
  near(roof(28.55, -6.51).h, 0.29)
  near(roof(28.55, -3.45).h, 1.16)
  near(cast([28.55, 4, 0.29], [0, -1, 0]).h, 2.217)
})

test('Custom House: the west giant order follows the angled middle return', () => {
  const direction = [-0.9912, 0, -0.1325]
  const hit = cast([69.6, 8.8, -45.41], direction)
  assert.equal(hit.kind, 9.375)
  assert.equal(cast([69.59, 8.8, -42.49], direction).kind, 0)
})
