import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-2097352.js'
import spec from '../surveys/2097352.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / length, position[i + 1] + 2, (z * dx - x * dz) / length))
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

test('2097352: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('St Raymond: pitched nave crossed by the higher transept plane at the outer arm', () => {
  near(roof(8,12).h, 18.198)
  near(roof(14,12).h, 18.21)
  near(roof(4,23).h, 18.853)
  near(roof(18,28).h, 18.436)
  near(roof(19,11).h, 9.884)
  near(roof(11,43).h, 5.218)
  assert.ok(roof(11,38).h > 17 && roof(11,38).h < 19)
  assert.equal(roof(24,14), undefined)
  for (const x of [3.46,18.94]) near(roof(x,2.22).h,30.13)
})

test('St Raymond: rose behind its archivolt, paired tower lights and three doorways', () => {
  for (const x of [3.46,18.94]) {
    assert.equal(front(x+0.37,13.69).kind,9.375)
    near(front(x-0.41,9.66).z,-0.22)
    near(front(x,9.66).z,-0.26)
  }
  near(front(11.11,12.8).z,-0.74)
  for (let i = 0; i < 12; i++) {
    const angle = Math.PI*i/6
    const rose = front(11.11+2.28*Math.sin(angle),12.8+2.28*Math.cos(angle))
    assert.equal(rose.kind,9.375)
    near(rose.z,-0.81)
  }
  for (const x of [8.22,11.11,14]) near(front(x+0.42,3.17).z,-0.29)
  near(roof(11,-0.67).h,1.5)
  near(roof(11,-2.01).h,1.35)
  assert.equal(roof(11,-5),undefined)
})
