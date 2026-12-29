import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { wallPlan, wallStyle } from '../src/facades.js'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1083247.js'
import spec from '../surveys/1083247.json' with { type: 'json' }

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

test('117 East 14th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length < 36001)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})


test('117 East 14th: eighteen inset lights above nine broad pediment bays', () => {
  for (let i = 0; i < 18; i++) {
    const x = 2.46 + i * 3.693
    for (const y of [23.3, 25.9]) {
      const hit = front(x, y)
      near(hit.kind, 9.375)
      near(hit.z, -0.27)
    }
    if (i % 2 === 0) {
      const mid = x + 3.693 / 2
      near(front(mid, 18.4).z, -0.21)
      near(front(mid, 19.9).z, 0.026)
      near(front(mid, 21).z, 0)
    }
  }
})

test('117 East 14th: west terrace below map support; central court remains open', () => {
  near(roof(9, 6).h, 27.595)
  near(roof(46, 8).h, 27.595)
  near(roof(25, 16).h, 29.68)
  near(roof(67, 7).h, 29.68)
  assert.equal(roof(60, 45), undefined)
  const shop = front(5, 2)
  near(shop.z, 0)
  assert.equal(shop.kind, wallPlan(67.693, 29, 1, 20, 27, 1988, undefined, 'mixed').code)
  assert.equal(wallStyle(front(5, 4.7).kind).style, 'blank')
})
