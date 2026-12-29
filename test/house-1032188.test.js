import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1032188.js'
import spec from '../surveys/1032188.json' with { type: 'json' }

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

test('West-Park Presbyterian Church: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})


test('West-Park: bell tower, sanctuary, cross gable, corner turret and chapel', () => {
  for (const [x,d,h] of [[2.55,2.66,35.93],[8,11.4,21.33],[1.5,19.6,16.45],
    [14.9,2,16.59],[26.19,1.99,20.83],[32.54,15,19.92],[26.9,10.3,23.56]]) {
    near(roof(x,d).h,h)
  }
  assert.equal(roof(21,24.7),undefined)
})

test('West-Park: round 86th Street light, twin side pairs and Amsterdam triplet', () => {
  for (const x of [6.87,8.03,21.84,23]) assert.equal(front(x,6.36).kind,9.375)
  assert.equal(front(15.43,7).kind,9.375)
  assert.notEqual(front(16.84,9.3).kind,9.375)
  for (const d of [8.21,11.05,14.18]) assert.equal(cast([-2,8.62,-d-0.25],[1,0,0]).kind,9.375)
  near(front(2.6,11.4).z,0.293)
})
