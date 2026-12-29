import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-3000261.js'
import spec from '../surveys/3000261.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 50, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('Pearl Street: full front roof, stepped parapet, raised rear and low strip', () => {
  for (const [x, d, y] of [[5, 3.8, 28.96], [10, 18.5, 37.37], [5, 30, 6.25], [23, 30, 7.56],
    [2, 0.29, 29.7], [15.56, 0.29, 31.15], [16, 12, 43.39]]) near(top(x, d).height, y)
  assert.equal(top(25, 31.7), undefined)
  near(top(4, 31.7).height, 6.25)
})

test('Three steps rise to three recessed doors, with divided transoms and stone jambs', () => {
  for (const [i, d] of [0.12, 0.41, 0.72].entries()) {
    near(probe([15.52, 1.1, d], [0, -1, 0]).height, (i + 1) * 0.145)
  }
  for (const x of [14.48, 15.52, 16.56]) {
    near(front(x, 1.8).depth, 0.906)
    assert.equal(front(x, 1.8).kind, 9.375)
    near(front(x, 3.2).depth, 0.906)
  }
  for (const x of [13.18, 17.86]) near(front(x, 1.64).depth, 0)
  for (const x of [13.87, 15.72, 17.57]) {
    near(front(x, 8.12).depth, 0.16)
    assert.equal(front(x, 8.12).kind, 9.375)
  }
})

test('packed study is finite and fits the illustrated budget without collapsed triangles', () => {
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9)
  }
})
