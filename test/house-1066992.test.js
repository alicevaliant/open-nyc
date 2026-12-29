import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1066992.js'
import spec from '../surveys/1066992.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 80, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 3], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('59 West 12th Street: sound packed mesh and bounded trim', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 3 * 12000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `degenerate face ${i / 3}`)
  }
})

test('59 West 12th: recessed triples, narrow lights and projecting stone belt', () => {
  for (const x of [8.45, 12.35, 16, 20.58, 25.45, 30.36]) {
    const glass = front(x, 5.8)
    assert.equal(glass.kind, 9.375)
    near(glass.z, -0.18)
  }
  near(front(25.45 + 0.65, 5.8).z, 0.045)
  near(front(25.45, 4.25).z, 0.26)
  near(front(13.1, 5.8).z, 0)
})

test('59 West 12th: low ledge, two street terraces and asymmetric crown', () => {
  near(roof(5, 0.6).h, 27.64)
  near(roof(18, 0.6).h, 33.35)
  near(roof(18, 2.3).h, 39.75)
  near(roof(20, 8).h, 60.8)
  near(roof(26, 8).h, 55.26)
  near(roof(30, 6).h, 46.19)
  assert.equal(roof(3, 12), undefined)
})
