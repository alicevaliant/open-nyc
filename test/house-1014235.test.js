import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1014235.js'
import spec from '../surveys/1014235.json' with { type: 'json' }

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
const roof = (x, d) => cast([x, 75, -d], [0, -1, 0])
const front = (x, h) => cast([x, h, 2], [0, 0, -1])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} should be near ${b}`)

test('221 West 26th Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('221 West 26th: lower front strip, deck and taller clusters retain both ends of the skew roof', () => {
  for (const [x, d, h] of [[10, 1, 15.815], [8, 5, 17.215], [27, 7, 20.215],
    [33, 14, 20.235], [32, 22, 19.91], [53, 7, 20.655], [57, 22, 20.575],
    [-0.08, 26, 17.215], [60.9, 28, 17.215]]) {
    near(roof(x, d).h, h)
    assert.equal(roof(x, d).kind, 5)
  }
  assert.equal(roof(61.16, 28), undefined)
  assert.equal(roof(30, 30.2), undefined)
})

test('221 West 26th: piers, ribbed fields, lights, recessed doors, rolling grille and stepped canopy', () => {
  for (const x of [11, 25, 36, 57]) {
    const { z } = front(x, 11)
    assert.ok(z >= 0.14 && z < 0.2)
  }
  for (const x of [18, 32, 48]) near(front(x, 11).z, 0)
  for (const x of [13.97, 21.67, 23.75]) near(front(x, 2).z, -0.19)
  for (const x of [17, 48, 57.61, 59.7]) {
    near(front(x, 1.8).z, -0.43)
    assert.equal(front(x, 1.8).kind, 9.375)
  }
  near(front(32, 0.19).z, -0.145)
  near(front(32, 0.24).z, -0.19)
  near(front(54, 3.81).z, 1.72)
  near(front(30, 4.03).z, 1.09)
  near(front(40.04, 4.9).z, 0.615)
})
