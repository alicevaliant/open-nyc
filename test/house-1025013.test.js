import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1025013.js'
import spec from '../surveys/1025013.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const [[a, b], [c, d]] = spec.ring, span = Math.hypot(c - a, d - b)
const u = (c - a) / span, v = (d - b) / span, points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (a * TILE) / 4096, z = position[i + 2] - (b * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, v * x - u * z))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let hit, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d < distance) {
      hit = { depth: p.z, height: p.y, kind: detail[a * 3 + 2] }
      distance = d
    }
  }
  return hit
}
const front = (x, h) => probe([x, h, -5], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('St. Luke’s: asymmetric roof, rear drop and tower', () => {
  for (const [x, d, y] of [
    [2, 10, 12.84], [10, 10, 12.65], [5.9, 10, 16.3195], [5, 26, 9.2],
    [18, 13, 17.13], [12.7, 24, 7.3], [-1, 21, 7.4],
  ]) {
    near(top(x, d).height, y)
    assert.equal(top(x, d).kind, 5)
  }
  assert.equal(top(16, 22), undefined)
  assert.equal(top(-3, 11), undefined)
  assert.ok(index.length / 3 <= 12000)
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})

test('St. Luke’s: recessed lights, stairs, crossing and open bell arches', () => {
  near(front(6.09, 8.7).depth, 0.29)
  near(front(2.91, 7.14).depth, -1.53)
  near(front(-2.54, 5.31).depth, -3.092)
  near(top(6.19, -2.72).height, 0.16)
  near(top(-1.67, -0.77).height, 22.67)
  near(top(13.94, -0.5).height, 23.35)
  assert.equal(front(13.94, 20.51), undefined)
  near(front(14.42, 4.12).depth, -2.67)
  near(front(19.62, 7).depth, -2.769)
})
