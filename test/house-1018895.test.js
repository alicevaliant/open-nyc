import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1018895.js'
import spec from '../surveys/1018895.json' with { type: 'json' }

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

test('123 East 35th: two roof pitches step down to the narrow rear tongue', () => {
  near(top(5.11, 4.2).height, 20.51 - 0.074 * 4.2)
  near(top(5.11, 18).height, 23.6 - 0.068 * 18)
  near(top(2, 26).height, 16.8)
  assert.equal(top(6, 26), undefined)
  assert.equal(top(8, 12), undefined)
})

test('arched fanlights, stepped right entry, fluted order, balcony and dormers', () => {
  for (const x of [2.02, 4.94]) assert.equal(front(x + 0.09, 3.52).kind, 9.375)
  near(front(7.48, 2.1).depth, -0.119)
  near(front(7.48, 0.51).depth, -1.04)
  near(front(3.48, 8).depth, -0.43)
  near(front(4.36, 14.35).depth, -0.97)
  for (const x of [2.02, 4.94, 7.82]) {
    for (const y of [7.12, 11.01, 18.08]) assert.equal(front(x + 0.14, y).kind, 9.375)
    near(front(x + 0.14, 19.13).depth, -0.55)
  }
})
