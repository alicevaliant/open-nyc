import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4208845.js'
import spec from '../surveys/4208845.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('La Casina: exact tile part only', () => {
  const url = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(url)))
  const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
  const match = studiesFor(spec.tile.join(','))
  const parts = classifyRings(feature.loadGeometry())
  assert.equal(parts.filter((part) => match(feature, part, spec.bin)).length, 1)
  assert.equal(parts.filter((part) => match(feature, part, 0)).length, 0)
})

const { position, index, detail } = packHouse(draw, spec)
const a = spec.ring[0], b = spec.ring[1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / len, position[i + 1] + 0.68, (dz * x - dx * z) / len))
}

test('bounded mesh with no collapsed triangles after packing', () => {
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 50, d, 0, -1, 0)?.y

test('La Casina retains the clipped hip, high patch and offset rear notch', () => {
  near(top(6, 8), 6.81)
  near(top(7.99, 8.87), 8.33)
  near(top(8, 13.52), 5.581)
  near(top(4, 21), 4.092)
  assert.equal(top(11, 21), undefined)
})

test('projecting steel nose, six steel ribbons and inset double door above the ramp', () => {
  near(hit(7.82, 5.35, -3).d, -1.775)
  for (let i = 0; i < 6; i++) {
    near(hit(5.8, 3.18 + i * 0.598, -2).d, -0.947)
    near(hit(5.8, 3.45 + i * 0.598, -2).d, -0.89)
  }
  for (const x of [7.24, 7.91]) {
    const pane = hit(x, 1.49, -0.6)
    near(pane.d, 0.857)
    assert.ok(pane.kind > 9.125)
  }
  near(top(12, -0.8), 0.068)
  assert.equal(top(7.8, -2.2), undefined)
})
