import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1047486.js'
import spec from '../surveys/1047486.json' with { type: 'json' }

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
const front = (x, h) => probe([x, h, -7], [0, 0, 1])
const top = (x, d) => probe([x, 80, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('All Souls: laser ridge, cross roof, annex, setback and narrowing spire', () => {
  near(top(9.39, 22).height, 17.82)
  near(top(4.39, 22).height, 15.43)
  near(top(2.2, 4.53).height, 16.13)
  near(top(2.2, 2.53).height, 14.99)
  near(top(26.23, 25).height, 14.17)
  near(top(23.2, 33).height, 20.46)
  assert.equal(top(23, 14), undefined)
  near(top(10.415, 4.53).height, 53.25)
  near(Math.max(...points.map(p => p.y)), 64.7)
})

test('All Souls: recessed door, pilaster, fanlights and round window', () => {
  near(front(9.32, 9.8).depth, 0.9)
  near(front(9.32, 11.2).depth, 0)
  near(front(9.72, 2.1).depth, 0.44)
  near(front(4.81, 3.8).depth, -0.28)
  assert.equal(front(9.51, 22.34).kind, 9.375)
  assert.equal(front(9.64, 30.13).kind, 9.375)
  for (const d of [5.34, 12.54]) {
    const hit = probe([25, 7.61, d], [-1, 0, 0])
    assert.equal(hit.kind, 9.375)
  }
})

test('BIN 1047486: finite, non-degenerate packed mesh within the study budget', () => {
  assert.ok(index.length <= 12000 * 3)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
