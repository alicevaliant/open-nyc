import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1018039.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => select(feature, [ring], spec.bin))
assert.equal(rings.length, 1)
assert.equal(select(feature, rings, spec.bin + 1), undefined)
const batch = new Batch()
select(feature, rings, spec.bin)(batch)
const { position, index, detail } = batch.pack()
const points = []
const [[ox, oz], [bx, bz]] = spec.ring
const w = Math.hypot(bx - ox, bz - oz), u = (bx - ox) / w, v = (bz - oz) / w
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - (ox * TILE) / 4096, z = position[i + 2] - (oz * TILE) / 4096
  points.push(new Vector3(u * x + v * z, position[i + 1] + 0.68, u * z - v * x))
}
function hit(x, y, d, dx = 0, dy = 0, dd = -1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 30, d, 0, -1, 0)?.y

test('1018039: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('East 23rd Street: crest profile, stone ribs and twelve square centres', () => {
  for (const [x, y] of [[0.45, 17.91], [1.2, 17.22], [1.95, 16.42], [2.5, 15.7], [3.3, 15], [6, 14.07]]) {
    near(top(x, -0.15), y)
    near(top(16 - x, -0.15), y)
  }
  for (let i = 0; i < 7; i++) near(hit(4.115 + 1.298 * i, 11.21, 1).d, 0.063)
  for (let i = 0; i < 12; i++) near(hit(0.9 + 1.292 * i, 7.01, 1).d, 0.093)
  near(hit(2.84, 8.66, 1).d, 0.14)
  near(hit(13.18, 8.66, 1).d, 0.14)
})

test('East 23rd Street: paired grilles set into the brick and a wider centre strip', () => {
  for (const x of [2.84, 13.18]) {
    near(hit(x, 9, 1).d, -0.18)
    near(hit(x, 9.4, 1).d, -0.087)
    near(hit(x + 0.042, 9.8, 1).d, -0.033)
    for (const side of [-1, 1]) {
      near(hit(x, 9, -0.14, side, 0, 0).distance, 0.281)
      near(hit(x + side * 0.3, 9, 1).d, 0)
    }
  }
  near(hit(8.21, 12, 1).d, 0.063)
  near(hit(9.51, 12, 1).d, 0)
})

test('East 23rd Street: roof pitches down to rear, canopy stands over a recessed entrance', () => {
  near(top(6, -5), 11.391)
  near(top(6, -25), 10.155)
  near(top(6, -14), 13.14)
  near(top(9, 3), 4.78)
  near(top(9, 5.7), 5.27)
  for (const x of [0.26, 3.2, 6.19]) near(hit(x, 2, 6).d, -0.014)
  near(hit(9, 2, 6).d, -1.11)
  near(hit(9.5, 2, 6).d, -1.088)
  near(hit(9.5, 2, 6).kind, 9.375)
  assert.equal(top(9, 6.01), undefined)
})
