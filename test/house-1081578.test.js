import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1081578.js'
import spec from '../surveys/1081578.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const [a, b] = spec.ring.slice(34)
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
const roof = (x, d) => cast([x, 100, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('1081578: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Central Park West: five conical roof slopes and finials', () => {
  for (const [x,d,r,eave,peak] of spec.fit.wards) {
    const flank = roof(x + (r+0.51)/2, d)
    assert.equal(flank.kind, 5)
    near(flank.h, (peak+eave)/2)
    assert.ok(Math.abs(roof(x,d).h - peak - 1.17) < 0.01)
  }
  near(roof(40.54,44.02).h,21.40)
})

test('Central Park West: stepped west tower, roof gallery, court and arcade', () => {
  near(roof(8,8).h,83.68)
  near(roof(16,8).h,86.1)
  near(roof(29,8).h,75.51)
  near(roof(21,58).h,6.30)
  assert.equal(roof(22,29),undefined)
  const fromPark = (x,h) => cast([x,h,-66],[0,0,1])
  near(fromPark(20.67,3.1).z,-59.55)
  near(fromPark(21.71,3.1).z,-55.24)
  assert.equal(cast([48,8,-35.11],[-1,0,0]).kind,9.375)
  near(fromPark(21.71,5.3).z,-59.54)
})
