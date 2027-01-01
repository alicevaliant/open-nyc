import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { indexSurface } from '../../../src/surfaces.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/1024820.json' with { type: 'json' }

const feature = loadHouseFeature(spec)
const select = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter((ring) => select(feature, [ring], spec.bin))
assert.equal(rings.length, 1)
assert.equal(select(feature, rings, spec.bin + 1), undefined)
const batch = new Batch()
select(feature, rings, spec.bin)(batch)
const { position, index, detail, overhangs } = batch.pack()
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

test('1024820: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('1024820: auditorium slopes up to a table below the stage and its raised housing', () => {
  near(top(10, -8), 16.98, 0.03)
  near(top(10, -15), 18.9)
  near(top(10, -24), 16.54, 0.03)
  near(top(10, -29), 6.6)
  near(top(28, -12), 22.32)
  near(top(32, -15), 25.85)
  near(top(25, -2), 23.2)
})

test('1024820: three round heads, bronze door banks, and a suspended canopy', () => {
  for (const x of [8.69, 12.21, 15.7]) {
    near(hit(x + 0.17, 9.36, 7).kind, 9.375)
    near(hit(x + 0.83, 9.63, 7).d, 0)
    near(hit(x + 0.19, 14.68, 7).kind, 9.375)
  }
  for (const x of [6.59, 13.32]) near(hit(x, 1.41, 7).kind, 9.25)
  near(top(9, 2), 4.12)
  near(top(9, 4.01), 5.2)
  assert.equal(top(9, 4.4), undefined)
})

test('1024820: lined round heads return to recessed glass between the two deeper niches', () => {
  for (const x of [8.69, 12.21, 15.7]) {
    near(hit(x + 0.17, 6.25, 7).d, -0.18)
    near(hit(x + 0.17, 9.36, 7).d, -0.18)
    // Shoot through the opening, parallel to the facade, at two reveal depths.
    const reach = Math.sqrt(0.91 ** 2 - (9.59 - 8.83) ** 2)
    for (const d of [-0.1, 0.1]) near(hit(x, 9.59, d, 1, 0, 0).distance, reach, 0.01)
  }
  for (const x of [3.04, 21.35]) {
    near(hit(x + 0.16, 8, 7).d, -0.31)
    near(hit(x, 7.28, 7).d, 0.446)
    for (const side of [-1, 1]) {
      const axis = x + side * 2.53
      near(hit(axis, 9, 7).d, 0.118)
      near(hit(axis + 0.06, 9, 7).d, 0.15)
    }
  }
})

test('1024820: the suspended canopy clears the walk but still has a roof; the doors stay solid', () => {
  const surface = indexSurface(position, index, Infinity, overhangs)
  const height = (x, d, previous) => surface(ox * TILE / 4096 + u * x - v * d,
    oz * TILE / 4096 + v * x + u * d, -0.68, previous)
  for (const x of [9, 12.21, 15.7]) for (const d of [0.6, 1.5, 3.85, 4.01]) {
    near(height(x, d, -0.68), -0.68)
    near(height(x, d), (d < 4 ? 4.12 : 5.2) - 0.68)
  }
  assert.ok(height(6.59, 0.08, -0.68) > 2)
})
