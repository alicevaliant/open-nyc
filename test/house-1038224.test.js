import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1038224.js'
import spec from '../surveys/1038224.json' with { type: 'json' }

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

test('1038224: packed survey stays finite and within street mesh budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('219 East 49th: two open loggias alternate with five-light ribbons', () => {
  for (const h of [4.84, 11.16]) {
    near(front(2.72, h).z, -1.27)
    near(front(0.24, h + 0.025).z, 0)
  }
  for (const h of [7.87, 14.07]) {
    for (const x of [1.72, 2.26, 2.8, 3.34, 3.88]) {
      const pane = front(x, h)
      near(pane.z, -0.17)
      assert.equal(pane.kind, 9.375)
    }
    near(front(0.812, h + 0.034).z, -0.07)
  }
  near(front(2.31, 4.31).z, 0.003)
  near(front(1.3, 0.415).z, 0.6)
  assert.ok(front(3.97, 0.415).z < 0.45)
  near(front(4.76, 1.04).z, -0.357)
  assert.equal(front(5.31, 2.09).kind, 9)
})

test('219 East 49th: the recorded overall height belongs at the rear', () => {
  near(roof(1, 0.1).h, 16.37)
  near(roof(1, 1.8).h, 16.965)
  near(roof(5, 1.8).h, 16.985)
  near(roof(3, 1.8).h, 15.945)
  near(roof(3, 13).h, 15.771)
  near(roof(3, 14).h, 18.6)
  near(roof(5.92, 19).h, 18.6)
  assert.equal(roof(0.16, 19), undefined)
  assert.equal(roof(3, 19.3), undefined)
  assert.equal(roof(2, -0.75), undefined)
})
