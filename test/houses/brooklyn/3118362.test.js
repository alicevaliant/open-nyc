import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3118362.json' with { type: 'json' }

const layers = loadHouseTile('4825-6164')
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3118362)(mesh)
const { position, index, detail } = mesh.pack()
const points = []
const [[x0, z0], [x1, z1]] = spec.ring
const span = Math.hypot(x1 - x0, z1 - z0)
const u = (x1 - x0) / span, v = (z1 - z0) / span
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (x0 * TILE) / 4096
  const z = position[i + 2] - (z0 * TILE) / 4096
  points.push(new Vector3(x * u + z * v, position[i + 1] + 2, x * v - z * u))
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
    hit = { x: p.x, y: p.y, depth: p.z, kind: detail[a * 3 + 2] }
    nearest = distance
  }
  return hit
}
const front = (x, y) => probe([x, y, -5], [0, 0, 1])
const top = (x, depth) => probe([x, 35, depth], [0, -1, 0])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.002, `${actual} vs ${expected}`)

test('Cortelyou Library uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Cortelyou deck fills both wings but leaves the entrance approach clear', () => {
  for (const [x, d] of [[-8, 11], [4, 15], [-4, -2], [1, 1], [-9, 24]]) {
    near(top(x, d).y, 3.96)
    assert.equal(top(x, d).kind, 5)
  }
  near(top(4, 0.1).y, 4.393)
  for (const x of [0.2, 2, 4, 6, 7.7]) assert.equal(top(x, -0.2), undefined)
})

test('1305 has a recessed pair of half lights, glass sides, separate pulls and a panelled head', () => {
  for (const x of [2.2, 3.1]) {
    near(front(x, 1.52).depth, 0.561)
    assert.equal(front(x, 1.52).kind, 9.375)
    near(front(x, 0.91).depth, 0.582)
  }
  for (const x of [1.4, 4.1]) near(front(x, 0.53).depth, 0.594)
  for (const x of [2.61, 2.77]) near(front(x, 1).depth, 0.427)
  near(front(2.47, 2.52).depth, 0.226)
  near(front(5.93, 1.55).depth, -0.026)
})

test('Six Cortelyou head panels rake into the recess and return into five dark joints', () => {
  for (const x of [1.25, 1.8, 2.34, 2.9, 3.5, 4.08]) {
    near(front(x, 2.7).depth, 0.14)
    near(front(x, 2.3).depth, 0.332)
  }
  for (const x of [1.5, 2.05, 2.63, 3.2, 3.76]) near(front(x, 2.5).depth, 0.261)
})

test('Running bond wraps into the jambs with staggered joints', () => {
  for (const side of [-1, 1]) {
    const wall = side === -1 ? 1 : 4.35
    const at = (y) => probe([2, y, 0.214], [side, 0, 0]).x
    near(at(0.83), wall)
    near(at(0.91), wall - side * 0.005)
  }
})

test('Cortelyou leaves have recessed lower panels and lights behind solid rails and outer stiles', () => {
  for (const x of [2.2, 3.1]) {
    near(front(x, 0.1).depth, 0.536)
    near(front(x, 1.12).depth, 0.536)
    near(front(x, 2.1).depth, 0.536)
  }
  for (const x of [1.98, 3.5]) near(front(x, 1.5).depth, 0.536)
  for (const x of [1.4, 4.1]) near(front(x, 0.14).depth, 0.55)
})
