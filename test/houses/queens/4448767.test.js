import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseFeature, assertTriangleAreas, depthHit, outwardPoints } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { studiesFor } from '../../../src/study.js'
import spec from '../../../surveys/4448767.json' with { type: 'json' }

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

test('4448767: no collapsed faces in the packed study', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('school: paired high roofs, lower court, pitched hood and inset classroom lights', () => {
  near(top(6, -20), 22.3)
  near(top(80, -20), 22.27)
  near(top(50, -20), 9.6)
  near(top(24, -5), 16.65)
  near(top(-3, -3) - top(-3, -1), 0.878)
  for (const y of [6, 10.06, 14.12]) {
    const pane = hit(21, y, 1)
    near(pane.kind, 9.375)
    near(pane.d, -0.26)
    near(hit(22.34, y, 1).d, 0)
  }
  near(hit(83.04, 14.54, 13).kind, 9.375)
  near(hit(100.5, 10, 13).kind, 0)
})

test('school: five projecting inserts below the varied top lights and a stepped end relief', () => {
  const wing = outwardPoints(position, spec.ring.slice(4))
  const pier = outwardPoints(position, spec.ring.slice(6))
  const probe = (wall, x, y) => depthHit(wall, index, detail, [x, y, 1], [0, 0, -1])
  const centres = [1.83, 4.5, 7.16, 9.82, 12.48, 15.15, 17.81, 20.47, 23.13]
  for (const [i, x] of centres.entries()) {
    near(probe(wing, x + 0.48, 6.85).d, i < 4 ? -0.26 : 0.43)
    near(probe(wing, x - 0.59, 6.85).kind, 9.375)
    // First mullion on a triple sash, glass on a broad paired light.
    near(probe(wing, x - 0.3, 14.5).kind, i === 4 || i === 7 ? 9.375 : 0)
  }
  // The shortened pitch puts the lowest sill above 5.4 m, with glazing
  // still visible at the heads of the lower two rows.
  near(probe(wing, 23.13, 5.4).d, 0)
  for (const y of [7.98, 11.83]) near(probe(wing, 23.13, y).kind, 9.375)
  near(probe(pier, 3.72, 12).d, 0.36)
  near(probe(pier, 3.72, 10).d, 0)
  near(probe(pier, 5, 8.3).d, 0.38)
})
