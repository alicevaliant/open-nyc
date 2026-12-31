import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3064901.json' with { type: 'json' }

const layers = loadHouseTile('4826-6159')
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3064901)(mesh)
const { position, index, detail } = mesh.pack()
const points = []
const [[x0, z0], , , [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (x0 * TILE) / 4096
  const z = position[i + 2] - (z0 * TILE) / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 0.725, x * v - z * u))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const distance = ray.origin.distanceTo(p)
    if (distance >= nearest) continue
    hit = { y: p.y, depth: p.z, kind: detail[a * 3 + 2] }
    nearest = distance
  }
  return hit
}
const front = (x, y) => probe([x, y, -5], [0, 0, 1])
const top = (x, depth) => probe([x, 35, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('Greenpoint Reformed Church uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Milton roof drains inward, with separate rear deck and high returns on the sides', () => {
  near(top(7.3, 7.05).y, 8.635)
  assert.equal(top(7.3, 7.05).kind, 5)
  assert.ok(top(7.25, 1).y > 9.02)
  near(top(6, 17).y, 9.02)
  assert.equal(top(2.8, 16), undefined)
  near(top(0.5, 3.36).y, 10.35)
  near(top(14.32, 11.39).y, 10.3)
})

test('projected central bay and paired lights flank a stepped, pedimented entrance', () => {
  for (const x of [2.44, 7.31, 11.8]) {
    for (const a of [x - 0.44, x + 0.44]) {
      assert.equal(front(a, 6).kind, 9.375)
      near(front(a, 6).depth, x === 7.31 ? -0.38 : 0.11)
      if (x !== 7.31) assert.equal(front(a, 2).kind, 9.375)
    }
  }
  near(top(7.23, -2.16).y, 5.12)
  near(top(7.23, -2.57).y, 0.64)
  near(top(7.23, -3.48).y, 0.16)
  assert.equal(top(7.23, -3.8), undefined)
})

test('Milton porch has turned front shafts and two dentil rows around the recessed field', () => {
  for (const x of [5.36, 9.1]) {
    // At mid-height the surface falls away to either side, not a square post.
    const axis = front(x, 2.39).depth
    near(axis, -2.168)
    for (const dx of [-0.12, 0.12]) assert.ok(front(x + dx, 2.39).depth > axis + 0.04)
    assert.ok(front(x, 1.1).depth < axis && axis < front(x, 3.7).depth)
    near(front(x, 3.76).depth, -2.18)
    near(front(x, 4).depth, -2.3)
  }
  near(front(7.23, 4.32).depth, -2.42) // horizontal tooth
  near(front(7.365, 4.32).depth, -2.31) // gap
  near(front(7.23, 4.7).depth, -2.26) // field
  near(front(7.365, 4.89).depth, -2.41) // sloping tooth
  near(front(7.23, 5.02).depth, -2.52) // rake
})

test('broad upper mullions leave two clear lights; only the middle lintel carries pilasters', () => {
  for (const x of [2.44, 7.31, 11.8]) {
    for (const sign of [-1, 1]) {
      assert.equal(front(x + sign * 0.12, 6).kind, 0)
      for (const dx of [0.18, 0.78]) assert.equal(front(x + sign * dx, 6).kind, 9.375)
    }
    if (x !== 7.31) {
      assert.equal(front(x + 0.12, 2).kind, 9.375)
      near(front(x, 7.97).depth, 0)
    }
  }
  for (const x of [6.315, 8.305]) {
    near(front(x, 7.47).depth, -0.72)
    near(front(x, 7.7).depth, -0.66)
  }
  near(front(7.31, 7.7).depth, -0.62)
  near(front(7.31, 7.97).depth, -0.7)
})
