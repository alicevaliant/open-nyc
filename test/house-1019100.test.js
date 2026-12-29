import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1019100.js'
import spec from '../surveys/1019100.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 90, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('packed building stays within the individual triangle allowance', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
})

test('152 East 38th: roof falls towards the retained rear part', () => {
  for (const d of [1.1, 5, 10.2]) near(top(3.1, d).height, 10.075 - 0.054 * d)
  near(top(3.1, 0.14).height, 10.58)
  assert.equal(top(3.1, 11.3), undefined)
})

test('Three shuttered heads below a dotted frieze', () => {
  const center = span * TILE / 8192
  for (const x of [center - 1.89, center, center + 1.89]) {
    assert.equal(front(x + 0.06, 9.05).kind, 9.375)
    near(front(x, 9.39).depth, -0.086)
    near(front(x - 0.7, 9.16).depth, -0.073)
  }
  for (let i = -3; i <= 3; i++) near(front(center + 0.94*i + 0.02, 9.85).depth, -0.098)
  near(front(center + 0.5, 9.85).depth, -0.055)
})
