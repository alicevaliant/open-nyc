import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1048792.js'
import spec from '../surveys/1048792.json' with { type: 'json' }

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

test('225 East 86th: front terrace, shoulder, high roof, rear steps and raised tank', () => {
  assert.ok(index.length / 3 <= 12000 && position.every(Number.isFinite))
  for (const [d, h] of [[1, 18.16], [3.9, 38.8], [8, 44.33], [17, 40.4], [21, 37.45], [27, 4.43]])
    near(top(4, d).height, h)
  near(top(10, 3.95).height, 44.33)
  near(top(17, 8.7).height, 62.8)
  assert.equal(top(10, -0.6), undefined)
})

test('staggered glazed stacks, three upper arch heads and three lower transoms', () => {
  for (const h of [26.6, 32, 37.1]) {
    near(front(7.8, h).depth, 2.13)
    assert.ok(front(17.1, h).depth > 2.7)
  }
  for (const h of [23.4, 28.9, 34.2]) {
    near(front(17.1, h).depth, 2.13)
    assert.ok(front(7.8, h).depth > 2.7)
  }
  for (const x of [7.23, 9.69, 12.15]) assert.equal(front(x + 0.26, 42.25).kind, 9.375)
  for (const x of [3.55, 8.15, 12.75]) {
    assert.equal(front(x + 0.3, 6.16).kind, 9.375)
    assert.equal(front(x + 1.7, 6.16).kind, 0)
  }
})
