import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047080.js'
import spec from '../surveys/1047080.json' with { type: 'json' }

const m = new Batch()
draw(m, spec)
const { position, detail, index } = m.pack()
const a = spec.ring[0], b = spec.ring[7]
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

test('56 East 93rd Street: finite nondegenerate packed faces', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `face ${i / 3}`)
  }
})

test('Loew: glazed wings and recessed court meet the portico and upper storey', () => {
  for (const [x, y, depth] of [[2.9, 6.12, 0.101], [7.7, 6.33, 2.57], [17, 6.66, 2.424], [12.35, 11.72, 3.232]]) {
    const p = front(x, y)
    assert.equal(p.kind, 9.375)
    near(-p.z, depth)
  }
  near(front(12.73, 8.04).z, -2.771)
  near(front(12.5, 1.7).z, -2.849)
  near(front(11.1, 2.7).z, -1.441)
  near(front(12.6, 4.2).z, -1.336)
  near(front(3, 10.75).z, 0.433)
  assert.equal(roof(12.39, 0.55), undefined)
})

test('Loew: L-shaped upper roof leaves a low deck and separate rear yard', () => {
  for (const [x, d, y] of [[2, 1, 9.65], [4, 7, 19.485], [0.6, 7, 22.395], [23.6, 7, 22.455],
    [9, 10, 20.865], [5, 19, 4.215], [11, 19, 21.275], [14, 20, 24.335], [18, 19, 24.035],
    [12, 28, 4.215], [19, 28, 0.735]]) near(roof(x, d).h, y)
  assert.equal(roof(24.5, 28), undefined)
  assert.equal(roof(12, 30.8), undefined)
})
