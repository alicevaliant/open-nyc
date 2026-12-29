import test from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch } from '../src/tiles.js'
import { draw } from '../src/house-1011698.js'
import spec from '../surveys/1011698.json' with { type: 'json' }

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
const front = (x, h) => probe([x, h, -5], [0, 0, 1])
const top = (x, d) => probe([x, 150, d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} should be near ${b}`)

test('West 14th: two flat tower decks and steep pitched nave, not the map slab', () => {
  assert.ok(index.length <= 36000 && position.every(Number.isFinite))
  for (const [x, y] of [[3, 27.56], [19.7, 27.49]]) {
    near(top(x, 2.5).height, y)
    assert.equal(top(x, 2.5).kind, 5)
  }
  for (const x of [4.2, 10, 15.8, 18.3]) {
    near(top(x, 25).height, 25.17 - Math.abs(x - span * TILE / 8192))
  }
  assert.equal(top(0.45, 9), undefined)
  assert.equal(top(11, 39), undefined)
})

test('West 14th: raised triple portal, side entries, ten arcade lights and blue wheel', () => {
  for (const x of [8.17, 11.34, 14.51]) {
    near(front(x + 0.32, 3.24).depth, -0.31)
    near(front(x + 0.15, 6).depth, -0.24)
  }
  near(top(11.34, -2.4).height, 5 / 6)
  for (const x of [2.93, 19.75]) near(front(x + 0.4, 1.15).depth, -0.11)
  for (const x of [2.13, 3.74, 7.31, 8.92, 10.54, 12.15, 13.76, 15.37, 18.95, 20.56])
    assert.equal(front(x, 10.3).kind, 9.375)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    near(front(11.34 + 1.52 * Math.sin(a), 15.45 + 1.52 * Math.cos(a)).depth, -0.37)
  }
})
