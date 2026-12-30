import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4168433.js'
import spec from '../surveys/4168433.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('Van Wyck House retains its ten corners and only the assigned tile part', () => {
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
  assert.ok(index.length < 6500 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 50, d, 0, -1, 0)?.y

test('crossed ridges, low porch kick, two stacks and low return', () => {
  near(top(3.1, 3), 7.15)
  near(top(9.4, 9.08), 8.742)
  near(top(9.4, 4.57), 5.39)
  near(top(8.8, 0.28), 2.652)
  near(top(2.935, 0.795), 8.894)
  near(top(5.936, 9.034), 10.224)
  near(top(16.78, 9.4), 3.019)
  assert.equal(top(16.78, 5.47), undefined)
})

test('sash depths follow the setback, with clear space behind the porch beam', () => {
  const attic = hit(1.21, 4.73, -1)
  near(attic.d, 0.126)
  assert.equal(attic.kind, 9.375)
  near(hit(4.266, 1.931, -0.48).d, 0.126)
  near(hit(3.82, 2.027, -0.48).d, -0.076)
  for (const x of [7.89, 11.059, 13.055]) near(hit(x, 1.612, -0.9).d, 1.556)
  near(hit(9.257, 1.42, -0.9).d, 1.533)
  near(hit(10.263, 1.734, -0.9).d, -0.14)
  near(hit(10.52, 0.61, -0.9).d, 1.36)
  near(top(9.59, -2.55), -0.018)
})
