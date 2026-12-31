import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3002009.json' with { type: 'json' }

const layers = loadHouseTile('4824-6161')
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3002009)(mesh)
const { position, index, detail } = mesh.pack()
const points = inwardPoints(position, spec.ring)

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
const top = (x, depth) => probe([x, 100, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('185 Montague Street uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Montague: seven stepped screens above the glazed bay and the deep right portal', () => {
  for (const x of [1.39, 3.44, 5.51, 7.61, 9.71, 11.79, 13.84]) {
    near(front(x, 9.91).depth, -0.229)
    assert.equal(front(x, 11.1).kind, 9.375)
  }
  for (const x of [1.39, 9.71]) {
    assert.ok(front(x, 3.08).depth < -0.2)
    near(front(x, 2.33).depth, -0.122)
  }
  near(front(4.46, 8.54).depth, -0.338)
  near(front(5.11, 6.31).depth, 0.376)
  near(front(12.3, 1.1).depth, 0.561)
  near(front(11.52, 4.22).depth, 0.015)
  near(front(12.81, 5.7).depth, -0.19)
})

test('Montague: six mirrored diagonal crests, upright fans and two faceted star feet', () => {
  for (const [x, side] of [[1.39, 1], [3.44, -1], [7.61, 1], [9.71, -1], [11.79, 1], [13.84, -1]]) {
    near(front(x - side * 0.09, 8.64).depth, -0.227)
    near(front(x + side * 0.09, 8.64).depth, -0.088)
    assert.ok(front(x + side * 0.20, 7.72).depth < -0.22)
  }
  // The upright fan above the central opening repeats below the two long scrolls.
  for (const [x, y] of [[5.49, 9.42], [1.37, 5.9], [9.73, 5.9]]) {
    assert.ok(front(x, y).depth < -0.25)
  }
  for (const x of [1.434, 9.666]) {
    const ridge = front(x + 0.15, 3.19).depth
    const valley = front(x + 0.14, 3.248).depth
    assert.ok(ridge < -0.25 && valley - ridge > 0.03)
  }
})

test('Montague: notched footprint, three rear steps and upper setbacks', () => {
  assert.equal(top(0.8, 12.3), undefined)
  near(top(7, 24).y, 24.645)
  near(top(7, 22.7).y, 31.7)
  near(top(7, 21.7).y, 38.41)
  near(top(7, 18).y, 45.75)
  near(top(7, 12.1).y, 49.16)
  near(top(14, 12.1).y, 52.58)
  near(top(14, 9.1).y, 55.745)
  near(top(7, 4.3).y, 60.445)
  near(top(10.61, 4.3).y, 62.425)
})
