import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4060683.js'
import spec from '../../../surveys/4060683.json' with { type: 'json' }

import { studiesFor } from '../../../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('Maspeth matches just the surveyed outline', () => {
  const tile = loadHouseTile(spec.tile.join('-'))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const match = studiesFor(spec.tile.join(','))
  const parts = classifyRings(feature.loadGeometry())
  assert.equal(parts.filter((part) => match(feature, part, spec.bin)).length, 1)
  assert.equal(parts.filter((part) => match(feature, part, 0)).length, 0)
})

const { position, index, detail } = packHouse(draw, spec)
const [a, b] = spec.ring, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / len, position[i + 1] + 0.68, (dz * x - dx * z) / len))
}

test('bounded mesh with no collapsed triangles after packing', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 50, d, 0, -1, 0)?.y

test('Maspeth: matched aisle roofs, offset ridge, two outlying crosses', () => {
  for (const x of [2.1, 19.1]) near(top(x, 15), 4.42)
  near(top(10.67, 19), 13.57, 0.04)
  near(top(6, 14), 6.93, 0.08)
  near(top(15.22, 14), 6.95, 0.09)
  near(top(1.21, 5.39), 19.09)
  near(top(10.46, -0.22), 15.04)
  assert.equal(top(-1.1, 10), undefined)
})

test('Perry Avenue stepped approach, paired doors, canopy folds and glazing', () => {
  near(top(10.2, -9.1), 0.009)
  for (let i = 0; i < 7; i++) near(top(8, -1.8 - 0.313 * i), 1.15 * (1 - i / 7))
  for (const x of [8.32, 9.32, 10.82, 11.82]) near(hit(x, 2.14, -2).d, -0.236)
  near(top(9.17, -1.37), 4.87)
  near(top(10.46, -1.37), 4.63)
  assert.equal(hit(8.57, 6.3, -2).kind, 9.375)
})

test('Perry portal: projecting piers, inset leaves and a narrower head below the folds', () => {
  for (const x of [7.9, 10.46, 13.1]) near(hit(x, 2.14, -0.5).d, -0.39)
  for (const x of [8.23, 10.73]) near(hit(x, 2.14, -0.5).d, -0.283)
  for (const x of [7.52, 13.42]) assert.equal(hit(x, 4, -0.5).kind, 9.375)
  near(hit(8, 4, -0.5).d, -0.16)
  near(hit(9.17, 3, -1, 0, 1, 0).y, 4.57)
})

test('Perry gable: paired rails cross the upper glass; rafters return to the posts', () => {
  for (const y of [5.18, 5.51, 6.18, 6.51]) near(hit(9.5, y, -1).d, -0.053)
  assert.equal(hit(9.5, 5.85, -1).kind, 9.375)
  for (const sign of [-1, 1]) {
    const x = 10.46 + sign * 3.22
    near(hit(x, 8.52, -2).d, -1.285)
    near(hit(x - sign * 0.3, 8.5, -0.7, sign, 0, 0).distance, 0.216)
    near(hit(x, 8, -0.7, 0, 1, 0).y, 8.39)
  }
})
