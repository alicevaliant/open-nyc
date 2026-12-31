import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3170991.json' with { type: 'json' }

const layers = loadHouseTile('4825-6165')
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3170991)(mesh)
const { position, index, detail } = mesh.pack()
const points = []
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (x0 * TILE) / 4096
  const z = position[i + 2] - (z0 * TILE) / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 0.73, x * v - z * u))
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

test('Young Israel of Flatbush uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Avenue I steps from the main deck to the end block and two distinct corner crowns', () => {
  near(top(12, 7).y, 16.94)
  assert.equal(top(12, 7).kind, 5)
  near(top(8, 0.11).y, 18.838)
  near(top(26.7, 2).y, 19.7)
  near(top(1.19, 1.29).y, 24.84)
  near(top(1.35, 13.33).y, 22.38)
  for (const x of [1, 14, 26.5]) assert.equal(top(x, -1.7), undefined)
})

test('arched fields have two, five and two glazed lights and distinct north and east roundels', () => {
  for (const x of [5.9, 7.8, 11.36, 12.78, 14.2, 15.62, 17.04, 20.49, 22.91]) {
    assert.equal(front(x, 5.31).kind, 9.375)
    near(front(x, 5.31).depth, -0.121)
  }
  assert.equal(front(14.05, 13.24).kind, 9.25)
  const side = probe([-5, 13.51, 7.58], [1, 0, 0])
  assert.equal(side.kind, 9.25)
  near(top(28, -1.1).y, 3.52)
})

test('the northeast lancet sits behind red cheeks and a projecting corbel belt', () => {
  assert.equal(front(1.53, 5.42).kind, 9.375)
  near(front(1.53, 5.42).depth, -0.054)
  for (const x of [1.06, 2]) near(front(x, 5.42).depth, -0.25)
  near(front(1.53, 5.84).depth, -0.104)
  near(front(0.26, 12.3).depth, -0.172)
  near(front(0.51, 12.3).depth, -0.075)
})

test('the octagonal crown has paired recesses with arched heads on the north facet', () => {
  const pier = front(1.19, 22.3).depth
  for (const x of [0.895, 1.485]) {
    near(front(x, 22.3).depth - pier, 0.102)
    near(front(x, 22.72).depth - pier, 0.102)
    near(front(x + 0.17, 22.72).depth, pier)
    near(front(x, 22.87).depth, pier)
  }
})
