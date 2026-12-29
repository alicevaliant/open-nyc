import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1048902.js'
import spec from '../surveys/1048902.json' with { type: 'json' }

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
const front = (x, h) => cast([x, h, 6], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('232 East 90th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('232 East 90th: gable steps above the two measured nave planes', () => {
  near(roof(6.12, 0.55).h, 27.8)
  for (const [x, h] of [[1.23, 22.72], [3.12, 24.02], [5.54, 25.62], [8.52, 24.02], [11.32, 22.72]]) {
    near(roof(x, 1).h, h)
    for (const d of [5, 18, 29]) near(roof(x, d).h, 22.733 - 0.4482 * Math.abs(x - 6.12))
  }
})

test('232 East 90th: five recessed lights and three porch openings', () => {
  for (let i = -2; i <= 2; i++) {
    const light = front(6.26 + i * 1.26, 12.51)
    near(light.z, -0.49)
    assert.equal(light.kind, 9.375)
  }
  for (const x of [4.05, 6.12, 8.19]) {
    near(front(x, 2.46).z, 0.13)
    near(front(x, 3.28).z, 0.56)
  }
  near(front(6.26, 19.65).z, 0.22)
})
