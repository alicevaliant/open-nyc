import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3000259.js'
import spec from '../surveys/3000259.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 170, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('340 Jay: lower court, raised roof plant and projecting room stop at the mapped tower', () => {
  assert.ok(index.length <= 36000)
  near(top(24, 10).height, 26.85)
  near(top(10, 22).height, 32.46)
  near(top(30, 34).height, 13.16)
  near(top(66, 2.6).height, 9.91)
  assert.equal(top(60, 38), undefined)
})

test('Adams: three ribbon banks, post line and lobby behind the clear drive', () => {
  for (const x of [46.37, 55.32, 64.44]) assert.equal(front(x, 7.8).kind, 9.375)
  near(front(65.25, 2.24).depth, 4.09)
  near(front(62.8, 2.24).depth, 7.97)
  near(probe([62.8, 1, 2.4], [0, 1, 0]).height, 4.3)
  assert.equal(front(69.5, 15.5).kind, 9.375)
})
