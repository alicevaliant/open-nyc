import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4060683.js'
import spec from '../surveys/4060683.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('Maspeth matches just the surveyed outline', () => {
  const url = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(url)))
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
