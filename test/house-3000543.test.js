import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3000543.js'
import spec from '../surveys/3000543.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 50, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Saint Nicholas Antiochian Orthodox Cathedral: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})


test('Saint Nicholas: projecting vestibule and tower pair precede the sloping nave', () => {
  for (const d of [5.4,16.27,27]) {
    near(roof(6+d*0.032,d).h,19.13)
    near(roof(3.64+d*0.032,d).h,15.355)
    near(roof(8.36+d*0.032,d).h,15.355)
  }
  near(roof(6.33,1.36).h,5.265)
  for (const x of [1.21,11.43]) near(roof(x,1.36).h,12.98)
  near(roof(5.97+0.032*31,31).h,15.69)
  near(roof(-3.41,30.3).h,4.15)
  assert.equal(roof(-2,1),undefined)
})

test('Saint Nicholas: divided rose, four upper lancets, forward lower pair and bowed hood', () => {
  for (const x of [3.32,5.21,7.11,9.08]) {
    const hit=front(x+0.15,6.16)
    near(hit.z,-2.23)
    assert.equal(hit.kind,9.375)
  }
  for (const x of [3.41,9.18]) near(front(x+0.18,2.61).z,0.101)
  near(front(6.04,11.84).z,-2.14)
  near(front(6.04,11.98).z,-2.22)
  assert.equal(front(6.04,11.98).kind,9.375)
  assert.ok(front(6.33,2.61).z>1.1)
  assert.ok(front(6.33,3.51).z<front(6.33,2.61).z)
})
