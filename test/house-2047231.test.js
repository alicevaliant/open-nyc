import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-2047231.js'
import spec from '../surveys/2047231.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const [a, b] = [spec.ring[0], spec.ring[9]]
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
const front = (x, h) => cast([x, h, 6], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('2047231: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('St Theresa: pitched nave descends toward the rising rear deck, with low side roofs', () => {
  for (const [x,d,h] of [[9,8,10.70813],[10,21,9.09297],[10,35,9.85566],
    [1,31,6.94695],[20,35,6.78297],[-9,22,4.14]]) {
    const hit=roof(x,d)
    near(hit.h,h)
    assert.equal(hit.kind,5)
  }
  assert.equal(roof(-8,30),undefined)
  assert.equal(roof(22,42),undefined)
})

test('St Theresa: separated tower blades frame the bell, statue and pierced screen', () => {
  for (const x of [10.57,12.25]) near(roof(x,-1.91).h,28.13)
  for (const x of [9.04,13.78]) near(roof(x,.8).h,17.2)
  assert.ok(front(11.5,16.2).z>1.52)
  assert.ok(front(11.41,6.04).z>2.25)
  assert.equal(front(11.47,12.42),undefined)
  assert.equal(front(11.64,9).kind,9.375)
})

test('St Theresa: two recessed double doors, raised walks and exposed corner ribbons of glass', () => {
  for (const x of [6.01,16.45]) {
    near(front(x+.22,3.64).z,-2.32)
    near(front(x+.23,6.99).z,-2.38)
    near(roof(x,-1.45).h,.84)
    for (let j=0;j<5;j++) near(roof(x,-3.6-j*.295).h,.14*(5-j))
  }
  for (const x of [-.68,23.64]) assert.equal(front(x+.14,7.15).kind,9.375)
})
