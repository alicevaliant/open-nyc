import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1083301.js'
import spec from '../surveys/1083301.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const [a, b] = spec.ring
const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((x * dx + z * dz) / length, position[i + 1] + 0.9, (z * dx - x * dz) / length))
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

test('1083301: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('John Jay: terrace setback, continuous hip and two short return ridges', () => {
  near(roof(20,4).h,7.25)
  near(roof(28,-2).h,7.25)
  assert.equal(roof(48,-2),undefined)
  near(roof(30,13.137).h,45.821)
  for (const x of [5.87,57.26]) near(roof(x,17.31).h,45.821)
  near(roof(27,22.04).h,7.25)
  near(roof(7.8,14.05).h,47.15)
  assert.equal(roof(7,24.7),undefined)
})

test('John Jay: 22 arched bays, north recesses and platforms, terrace arcade', () => {
  const centers = [3.22,5.68,8.10,10.57,13.01,15.49,19.99,22.44,24.85,27.7,30.18,
    32.46,34.85,37.66,40.11,42.66,46.65,49.08,51.53,53.94,56.43,58.81]
  for (const x of centers) {
    near(front(x,39.78).z,-7.96)
    assert.equal(front(x,39.78).kind,9.375)
    near(front(x,22.1).z,-7.96)
  }
  near(front(30.18,26.41).z,-6.66)
  near(front(30.18,17.45).z,-6.66)
  near(front(30.18,20.27).z,-7.78)
  assert.ok(front(46.66,5.78).z < -0.48)
  assert.ok(front(45.02,5.78).z > -0.23)
})
