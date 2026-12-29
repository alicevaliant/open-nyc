import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1083731.js'
import spec from '../surveys/1083731.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const [a, b] = [spec.ring[0], spec.ring[5]]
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

test('Holy Cross Church: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Holy Cross: recessed blue lights, centre doors and metal louvers between paired towers', () => {
  for (const x of [12.05, 13.24, 14.42]) {
    const light = front(x, 11.1)
    assert.equal(light.kind, 9.375)
    assert.ok(light.z < -3.2 && light.z > -3.3)
  }
  assert.ok(front(13.45, 2.65).z < -2.95)
  assert.ok(front(2.81, 17.53).z > -0.16)
  assert.ok(front(2.81, 17.62).z < -0.36)
  assert.ok(front(18, 13).z > -2.7)
})

test('Holy Cross: steps to raised doors, three ridge directions and lantern above the crossing', () => {
  near(roof(12, 1.72).h, 1.85)
  near(roof(12, -0.55).h, 1.85 * 5 / 11)
  near(roof(13.21, 9).h, 22.916)
  near(roof(4, 21.44).h, 20.775)
  near(roof(12.976, 30).h, 20.943)
  near(roof(13.16, 21.46).h, 40.97)
  near(roof(3.01, 2.77).h, 27.51)
  near(roof(23.57, 3.45).h, 27.08)
})
