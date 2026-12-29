import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1043990.js'
import spec from '../surveys/1043990.json' with { type: 'json' }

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
const front = (x, h) => probe([x, h, -4], [0, 0, 1])
const top = (x, d) => probe([x, 90, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('packed building stays within the individual triangle allowance', () => {
  assert.ok(index.length / 3 < 12000)
  assert.ok(position.every(Number.isFinite))
})

test('215 East 73rd: stepped roof over a double-notched apartment plan', () => {
  near(top(14, 1).height, 28)
  near(top(14, 5).height, 31.55)
  near(top(14, 14).height, 34.7)
  assert.equal(top(4, 12), undefined)
  assert.equal(top(26, 12), undefined)
})

test('215 East 73rd: two lights above a barrel canopy, paired lanterns and iron rail', () => {
  const c = span * TILE / 8192
  for (const s of [-1, 1]) {
    near(front(c + s * 1.82, 3.1).depth, -0.5)
    near(front(c + s * 0.63, 4.3).depth, -0.18)
  }
  near(front(c, 7.35).depth, -0.36)
  near(front(c, 3.15).depth, -3)
  near(top(c, -2.4).height, 3.41)
})
