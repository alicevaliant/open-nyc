import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-3029748.js'
import spec from '../surveys/3029748.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('Bedford gate matches one armory polygon', () => {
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
  assert.ok(index.length <= 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 80, d, 0, -1, 0)?.y

test('Bedford arch clears the screen and stair; triplet glazing stands above its projecting parapet', () => {
  const u = Math.cos(0.385), v = Math.sin(0.385)
  function depth(x, y) {
    const p = hit(3.85 + u * x + 8 * v, y, -1 + v * x - 8 * u, -v, 0, u)
    return [p.distance - 8, p.kind]
  }
  near(depth(0.37, 0.1)[0], -3.3)
  near(depth(0.37, 4.01)[0], -1.19)
  near(depth(0.37, 8.1)[0], 1.22)
  near(depth(0, 10.82)[0], -2.67)
  for (const x of [-2.23, 0.34, 2.59]) assert.equal(depth(x, 16.6)[1], 9.375)
  near(top(3.85, -1), 29.5)
})

test('tall south tower, open pavement, broad lantern and stepped rear hip', () => {
  near(top(-21.66, -6.58), 39.91)
  near(top(-21.66, -11.86), 41.85)
  assert.equal(top(-9, -11), undefined)
  near(top(2.45, 75), 32.03)
  near(top(-10, 75), 25.35, 0.08)
  near(top(2.45, 120), 24.32, 0.03)
})
