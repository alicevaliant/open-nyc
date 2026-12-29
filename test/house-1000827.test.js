import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1000827.js'
import spec from '../surveys/1000827.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 60, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('55 Wall Street: both colonnades stand clear of the glazed rear wall', () => {
  for (let i = 0; i < 12; i++) {
    const x = 5.9 + (48.3 * i) / 11
    for (const h of [12.5, 25.9]) {
      const shaft = front(x, h)
      assert.ok(shaft.depth > 0.14 && shaft.depth < 0.42)
      assert.equal(shaft.kind, 0)
    }
    const pane = front(x - 2.42, 12.31)
    near(pane.depth, 3.665)
    assert.equal(pane.kind, 9.375)
  }
  near(front(43.5, 20.01).depth, -1.04)
  near(front(30, 37.26).depth, -1.38)
})

test('a low covered court within a stepped roof, not a uniform 49 m solid', () => {
  for (const [x, depth, height] of [[19, 24, 21.3], [27.4, 23.9, 25.04], [31.4, 23.9, 23.44],
    [22, 10, 46.42], [44, 11, 49.8], [24, 38, 48.25], [38, 41, 44.69], [5, 23, 41.6], [20, 2, 37.77]]) {
    const hit = top(x, depth)
    near(hit.height, height)
    assert.equal(hit.kind, 5)
  }
  assert.equal(top(59, 30), undefined)
})

test('the packed study has finite, nondegenerate triangles within the tile budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
