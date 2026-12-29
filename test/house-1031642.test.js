import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1031642.js'
import spec from '../surveys/1031642.json' with { type: 'json' }

const mesh = new Batch()
draw(mesh, spec)
const { position, index, detail } = mesh.pack()
// Recover the study frame from packed city vertices. Positive z is into the lot.
const [[a, b], [c, d]] = [spec.ring[0], spec.ring[1]], span = Math.hypot(c - a, d - b)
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

test('finite, nondegenerate mesh within detail budget', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})

test('West 93rd: eight recessed tiers, pediment, paired fourth-floor balconies', () => {
  for (const h of [1.86, 5.57, 9.3, 12.83, 16.17, 18.59, 21.57, 25.56]) {
    const pane = front(5.6, h)
    near(pane.depth, 0.23)
    assert.equal(pane.kind, 9.375)
  }
  near(front(11.35, 4.78).depth, -1.26)
  for (const x of [6.6, 15.94]) near(front(x, 11.57).depth, -1.02)
  near(front(11.35, 11.57).depth, 0)
  near(front(11.05, 2.36).depth, 0.46)
})

test('both courts open; rear bar, bulkhead and conical rooftop cap', () => {
  for (const x of [3, 19]) {
    assert.equal(top(x, 12), undefined)
    near(top(x, 21).height, 27.575)
  }
  near(top(14, 13).height, 27.575)
  near(top(8, 18).height, 30.6)
  near(top(9.63, 23.78).height, 36.285 - 0.726 * 0.8)
})
