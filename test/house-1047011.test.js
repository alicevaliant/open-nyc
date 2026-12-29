import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047011.js'
import spec from '../surveys/1047011.json' with { type: 'json' }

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

test('James A. Burden House: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length < 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('East 91st: three arched recesses over small windows and two grilles beside a carriage door', () => {
  for (const x of [4.1, 9.2, 14.15]) {
    const glass = front(x + 0.26, 11.15)
    near(glass.z, -0.82)
    assert.equal(glass.kind, 9.375)
    near(front(x + 0.18, 6.52).z, -0.57)
    near(front(x, 8.28).z, 1.36)
    near(front(x + 0.32, 15.4).z, 0)
  }
  for (const x of [4.1, 9.2]) near(front(x, 2.72).z, -0.23)
  near(front(14.85, 2.72).z, -0.842)
  near(front(6.66, 20.22).z, 1.14)
})

test('Burden roof: front strip, high center, rear step, lower link and gaps', () => {
  for (const [x, d, h] of [[8, 3, 20.84], [9, 12, 24.79], [9, 28, 25.18], [2, 17, 15.79], [-2, 13, 19.23], [16.8, 5.6, 26.18]]) {
    near(roof(x, d).h, h)
  }
  for (const [x, d] of [[-2, 8], [1.1, 23], [18.65, 26]]) assert.equal(roof(x, d), undefined)
})
