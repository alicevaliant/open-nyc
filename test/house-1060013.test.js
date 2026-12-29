import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1060013.js'
import spec from '../surveys/1060013.json' with { type: 'json' }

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

test('1060013: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Abyssinian: two measured pitches meet above the hall, flanked by tower decks and a rear court', () => {
  for (const [x,d,h] of [[13,3,20.93],[35,3,20.89],[-2,4,14.69],[6,8,12.15],
    [19,11,15.9906],[24,9,19.1361],[28,17,16.898]]) {
    const p=roof(x,d)
    near(p.h,h)
    assert.equal(p.kind,5)
  }
  assert.equal(roof(8,21),undefined)
  assert.equal(roof(22,28),undefined)
  assert.ok(roof(16.91,6.62).h>25)
})

test('Abyssinian: deep twin doors, lancets above each, six lower lights separated by projecting piers', () => {
  for (const x of [13.63,34.774]) {
    near(front(x+.28,3.31).z,-.45)
    for (const y of [6.7,16]) {
      const light=front(x+.28,y)
      near(light.z,-.24)
      assert.equal(light.kind,9.375)
    }
  }
  for (const x of [20.65,24.2,27.75]) for (const s of [-.71,.71]) {
    const light=front(x+s,4.59)
    near(light.z,-.396)
    assert.equal(light.kind,9.375)
  }
  for (const x of [22.425,25.975]) near(front(x,6.44).z,.55)
  for (const x of [2.04,4.97,7.87]) near(front(x+.37,7.18).z,-.19)
})
