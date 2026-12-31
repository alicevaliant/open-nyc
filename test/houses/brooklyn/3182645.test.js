import test from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, assertTriangleAreas } from '../../../support/house-mesh.js'
import { classifyRings } from '@mapbox/vector-tile'
import { Ray, Vector3 } from 'three'
import { Batch, features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/3182645.json' with { type: 'json' }

const layers = loadHouseTile('4826-6166')
const feature = [...features(layers.building)].find((f) => f.id === spec.feature)
const select = studiesFor(spec.tile.join(','))
const rings = classifyRings(feature.loadGeometry()).find((part) => select(feature, part, spec.bin))
const mesh = new Batch()
select(feature, rings, 3182645)(mesh)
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

test('Wyckoff-Bennett Homestead uses the exact map shell and keeps finite, nondegenerate triangles', () => {
  assert.equal(select(feature, rings, 0), undefined)
  const moved = rings[0].map(({ x, y }) => ({ x: x + 1, y }))
  assert.equal(select(feature, [moved], spec.bin), undefined)
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('four divided windows flank the entrance behind six veranda posts', () => {
  for (const x of [7.1, 9.12, 14.77, 16.88]) {
    const hit = front(x, 2.03)
    near(hit.depth, 1.636)
    assert.equal(hit.kind, 9.375)
  }
  for (const x of [5.32, 7.86, 10.5, 13.26, 16.02, 18.62]) {
    assert.ok(front(x, 2.03).depth < -0.08)
  }
  near(front(11.58, 2.1).depth, 1.593)
  near(front(11.88, 0.28).depth, -0.944)
})

test('the glazed return and paired panels are behind the first post, not on the wing front', () => {
  // Trace the left edge of the 2007 photograph through the approximate photo registration.
  const pixel = (u, v) => probe([11.81, 2, -15.731], [(u - 465.74) / 1100, (438.3 - v) / 1100, 1])
  for (const u of [27, 38]) {
    const glass = pixel(u, 420)
    assert.equal(glass.kind, 9.375)
    near(glass.x, 5.34)
  }
  near(pixel(38, 470).x, 5.39)
  for (const u of [63, 88]) near(pixel(u, 420).depth, 1.506)
  near(front(4.96, 2.03).depth, 0.03)
})

test('twelve-over-twelve sashes step in above the meeting rail, with three inset fields on the end shutter', () => {
  for (const x of [7.05, 9.07, 14.72, 16.83]) {
    for (const offset of [-0.29, -0.097, 0.097, 0.29]) {
      near(front(x + offset, 2.08).depth, 1.636)
      near(front(x + offset, 2.47).depth, 1.578)
      near(front(x + offset, 2.86).depth, 1.67)
    }
    for (const dx of [-0.193, 0, 0.193]) {
      near(front(x + dx, 2.08).depth, 1.611)
      near(front(x + dx, 2.86).depth, 1.645)
    }
    for (const y of [1.95, 2.21, 2.73, 2.99]) assert.notEqual(front(x + 0.09, y).kind, 9.375)
  }
  for (const y of [1.92, 2.47, 2.96]) near(front(17.53, y).depth, 1.506)
  for (const y of [2.25, 2.76]) near(front(17.53, y).depth, 1.464)
})

test('single, paired and single dormers interrupt the roof below the ridge and two stacks', () => {
  for (const x of [7.11, 11.47, 12.29, 16.82]) assert.equal(front(x, 5.1).kind, 9.375)
  for (const [x, y] of [[7.11, 6.69], [11.88, 7.09], [16.82, 6.78]]) near(top(x, 2.7).y, y)
  near(top(11, 5.92).y, 8.003)
  near(top(6, 5.6).y, 9.11)
  near(top(17.97, 6.1).y, 9.24)
  near(top(10, 8.2).y, 7.98 - 4.08 * (8.2 - 5.92) / 6.58)
  near(top(2, 4.26).y, 6.02)
})
