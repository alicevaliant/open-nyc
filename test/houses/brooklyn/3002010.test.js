import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, meshProbe, inwardPoints, assertTriangleAreas } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3002010.json' with { type: 'json' }

const layers = loadHouseTile('4824-6161')
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3002010)(mesh)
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
const top = (x, depth) => probe([x, 35, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('134 Pierrepont Street uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Pierrepont tiers: deeply shaded portal, corner grille, and three lights between columns', () => {
  near(front(17.1, 3.74).depth, -0.141)
  near(front(21.8, 3.3).depth, -0.079)
  for (const x of [14.6, 17.8, 21]) {
    near(front(x, 16.4).depth, -0.106)
    assert.equal(front(x, 16.4).kind, 9.375)
  }
  for (const x of [15.935, 19.165]) assert.ok(front(x, 16.4).depth < -0.72)
  for (const d of [10.7, 16.7]) {
    assert.equal(probe([29, 5.2, d], [-1, 0, 0]).kind, 9.375)
  }
})

test('Pierrepont pilasters frame the tall lights; Clinton has a hood between two lights', () => {
  for (const x of [10.52, 12.54, 22.41, 24.49]) {
    near(front(x, 17.6).depth, -0.265)
    near(front(x, 20.9).depth, -0.417)
  }
  near(front(25.1, 17.6).depth, -0.265)
  for (const x of [14.6, 17.8, 21]) {
    assert.equal(front(x, 19.22).kind, 9.375)
    near(front(x, 19.72).depth, -0.234)
  }
  const side = meshProbe(inwardPoints(position, spec.ring.slice(1)), index, detail)
  const clinton = (x, y) => side([x, y, -2], [0, 0, 1])
  for (const y of [15.61, 19.35]) assert.equal(clinton(4.35, y).kind, 9.375)
  near(clinton(3.75, 15.61).z, -0.269)
  near(clinton(3.85, 16.83).z, -0.421)
  near(clinton(3.85, 17.23).z, -0.238)
  near(clinton(3.85, 17.43).z, -0.44)
})

test('Clinton hip has a long skewed ridge; the lower wing follows the footprint jogs', () => {
  near(top(17.624, 29.05).y, 26.89)
  near(top(17.624, 3.885).y, 25.12)
  near(top(17.624, 54.215).y, 25.12)
  near(top(13.82, 29.05).y, 24.993)
  near(top(5.2, 12).y, 21.1)
  near(top(9.5, 18).y, 28.38)
  assert.equal(top(2.5, 12), undefined)
  assert.equal(top(8, 33), undefined)
})
