import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1000829.js'
import spec from '../surveys/1000829.json' with { type: 'json' }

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
const top = (x, d) => probe([x, 150, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

function pearl(x, h) {
  const span = Math.hypot(5.421, 5.59), a = 5.421 / span, b = 5.59 / span
  return probe([48.518 + a*x + 2*b, h, b*x - 2*a], [-b, 0, a])
}

test('Beaver Street cornice and inset roofs below the high central plant', () => {
  assert.ok(index.length / 3 <= 12000 && position.every(Number.isFinite))
  for (const [x, d, h] of [[22, 0.35, 74.07], [22, 1.5, 77.08], [22, 3.4, 84.38],
    [22, 6.5, 90.4], [18, 14, 98.95], [33, 9, 95.48]]) near(top(x, d).height, h)
  assert.equal(top(52, 1), undefined)
  assert.equal(top(20, -1), undefined)
})

test('one light nearest the corner on Beaver, two over three on Pearl', () => {
  for (const h of [16.03, 37, 61.05]) {
    for (const x of [39.25, 41.3, 45]) assert.equal(front(x, h).kind, 9.375)
    assert.equal(front(40.3, h).kind, 0)
    for (const x of [2.86, 4.92]) assert.equal(pearl(x, h).kind, 9.375)
    assert.equal(pearl(3.89, h).kind, 0)
  }
  for (const x of [2.57, 3.89, 5.21]) assert.equal(pearl(x, 8.5).kind, 9.375)
  near(front(47.05, 12.6).depth, -0.24)
  near(front(44, 14.71).depth, -0.45)
})
