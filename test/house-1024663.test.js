import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1024663.js'
import spec from '../surveys/1024663.json' with { type: 'json' }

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

test('42nd Street: three deep glazed strips between outer lights, divided arches and frieze', () => {
  assert.ok(index.length < 36000)
  for (const x of [7.72, 12.38, 17.04]) {
    near(front(x, 10.45).depth, 0.43)
    near(front(x, 12.92).depth, -0.12)
    near(front(x + 0.51, 14.6).depth, 0.32)
    near(front(x, 34.83).depth, 0.13)
    for (const y of [19.17, 34.83, 42.11, 61.22, 64.13]) {
      const pane = front(x - 0.44, y)
      near(pane.depth, 0.41)
      assert.equal(pane.kind, 9.375)
    }
    near(front(x + 0.31, 73.62).depth, 0.31)
  }
  for (const x of [2.68, 22.02]) {
    near(front(x, 23.14).depth, 0.23)
    near(front(x, 41.06).depth, 0)
  }
})

test('42nd Street: shoulder at the measured plane, center stops at 82 m map seam', () => {
  for (const x of [2, 21.6]) {
    near(top(x, 4).height, 80.01)
    near(top(x, 25).height, 80.01)
    near(top(x, 0.1).height, 80.74)
  }
  near(top(12.4, 15).height - 0.68, 82)
  assert.equal(top(21, 31), undefined)
  assert.equal(top(12, -2.2), undefined)
})
