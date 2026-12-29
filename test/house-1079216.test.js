import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1079216.js'
import spec from '../surveys/1079216.json' with { type: 'json' }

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

test('49 Chambers: H-plan deck, twin high boxes and open notches', () => {
  near(top(19.8, 21.8).height, 63.4)
  near(top(3.6, 13.4).height, 71.2)
  near(top(34.7, 10.9).height, 71.2)
  near(top(32.1, 3.5).height, 63.4)
  assert.equal(top(19, 9), undefined)
  assert.equal(top(19, 37), undefined)
  assert.ok(front(20.5, 6).depth > 14)
  // No projecting masonry in front of the existing shops.
  for (const x of [1, 4, 6, 12]) near(front(x, 3.71).depth, 0)
})

test('49 Chambers: paired lights over the column screen, deep cornice and circular crest', () => {
  for (const x of [3.66, 8.29, 12.41]) {
    for (const h of [6.28, 17.36, 48.83]) assert.equal(front(x, h).kind, 9.375)
    near(front(x, 12.16).depth, -0.99)
  }
  near(front(8.03, 59.56).depth, -0.93)
  near(front(8.03, 56.51).depth, -1.47)
  assert.ok(front(6, 6.41).depth < -0.7)
  for (const x of [29.97, 32.91, 35.39]) assert.equal(front(x, 48.81).kind, 9.375)
})
