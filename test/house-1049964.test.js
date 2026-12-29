import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1049964.js'
import spec from '../surveys/1049964.json' with { type: 'json' }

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
const front = (x, h) => probe([x, h, -3], [0, 0, 1])
const top = (x, d) => probe([x, 40, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('East 84th: steep skew roof with a distinct eastern spire', () => {
  near(top(3, 12).height, 17.52 - 1.4 * (5.89 + 0.16 * 12 / 29.9 - 3))
  near(top(9, 20).height, 17.52 - 1.4 * (9 - 5.89 - 0.16 * 20 / 29.9))
  assert.ok(top(9.88, 0.58).height > 22)
  near(top(1.6, 0.52).height, 12.427)
  assert.equal(top(0, 12), undefined)
})

test('the rose, projecting door leaf and eastern light lie on different planes', () => {
  near(front(6.17, 9.96).depth, 0.124)
  const rose = front(6.17, 9.89)
  near(rose.depth, 0.23)
  assert.equal(rose.kind, 9.375)
  near(front(5.3, 2.1).depth, -0.514)
  near(front(9.67, 7.24).depth, -0.66)
  assert.equal(top(6, -1.5), undefined)
})

test('finite nondegenerate packed mesh within the individual study budget', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
