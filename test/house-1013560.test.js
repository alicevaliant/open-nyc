import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1013560.js'
import spec from '../surveys/1013560.json' with { type: 'json' }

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
const front = (x, h) => probe([x, h, -1], [0, 0, 1])
const top = (x, d) => probe([x, 120, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('311 West 34th: inset portals, blind piers and five paired round-head groups', () => {
  assert.ok(index.length <= 12000 * 3)
  for (const x of [8.15, 12.15, 16.15, 20.15, 24.15]) {
    near(front(x + 0.23, 1.6).depth, 0.55)
    near(front(x, 14.84).depth, 0.23)
    near(front(x, 22.67).depth, -0.7)
    for (const off of [-0.47, 0.47]) assert.equal(front(x + off, 27.12).kind, 9.375)
    near(front(x + 1.72, 25).depth, 0)
  }
  near(top(16, -5.4).height, 4.28)
  assert.equal(top(5, -5.4), undefined)
})

test('311 West 34th: gabled hall, open west notch, flat rear and low shoulders', () => {
  for (const [x, d, h] of [[16, 3.4, 38.89], [18.47, 22, 44.86], [9, 18, 41.39],
    [20, 43, 38.43], [3, 50, 33.66], [12, 57, 33.25]]) {
    const hit = top(x, d)
    assert.equal(hit.kind, 5)
    assert.ok(Math.abs(hit.height - h) < 0.05)
  }
  assert.equal(top(1, 26), undefined)
  assert.equal(top(34, 22), undefined)
})
