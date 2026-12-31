import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, inwardPoints, assertTriangleAreas, meshProbe } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3004798.json' with { type: 'json' }

const layers = loadHouseTile('4824-6161')
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3004798)(mesh)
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
const top = (x, depth) => probe([x, 65, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('421 Clinton Street uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Clinton rose and three arches; pointed side lights face Carroll Street', () => {
  near(front(11.45, 15.24).depth, -0.07)
  for (const x of [8.55, 11.52, 14.58]) assert.ok(front(x, 2.34).depth < -2.2)
  for (const d of [12.86, 17.73, 22.63, 27.5]) {
    assert.equal(probe([27, d > 21 ? 7.32 : 4.06, d], [-1, 0, 0]).kind, 9.375)
  }
})

test('Carroll portal steps back through two orders and a cusp beside three paired lights', () => {
  const wall = i => {
    const hit = meshProbe(inwardPoints(position, spec.ring.slice(i)), index, detail)
    return (x, y) => hit([x, y, -3], [0, 0, 1])
  }
  const block = wall(1), aisle = wall(3)
  near(block(3.54, 5.55).z, -0.52)
  near(block(3.54, 5.22).z, -0.407)
  near(block(4.21, 4.22).z, -0.32)
  near(block(4.21, 3.92).z, -0.071)
  for (const x of [2.2, 5.02]) {
    near(block(x, 3.18).z, -0.69)
    near(block(x, 2.1).z, -0.555)
  }
  for (const x of [1.46, 6.18, 11.07]) {
    for (const dx of [-0.58, 0.58]) assert.equal(aisle(x + dx, 4.2).kind, 9.375)
    near(aisle(x, 6.85).z, -0.153)
  }
})

test('Ridges cross above the corner block, aisles, lower link and pitched north annex', () => {
  near(top(11.45, 12.35).y, 20.18)
  near(top(18.83, 26.7).y, 20.15)
  near(top(20, 3.6).y, 11.03)
  near(top(-1.08, 48).y, 12.67)
  assert.ok(top(-4.2, 35.6).y < 5.3)
  assert.ok(top(18.88, 13.41).y < 10.1)
})
