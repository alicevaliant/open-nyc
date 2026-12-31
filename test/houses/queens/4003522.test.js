import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4003522.js'
import spec from '../../../surveys/4003522.json' with { type: 'json' }

import { studiesFor } from '../../../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('Thomson Avenue matches just the surveyed six-sided factory', () => {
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
  assert.ok(index.length < 7000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected, epsilon = 0.005) {
  assert.ok(Math.abs(value - expected) < epsilon, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 50, d, 0, -1, 0)?.y

test('loading dock, shutter, high ribbons, outward piers and low ironwork', () => {
  near(hit(4, 3.2, -2).d, 4.9)
  near(hit(13, 3.2, -2).d, 0.251)
  near(hit(9.15, 8.63, -2).d, -0.022)
  for (let i = 0; i < 6; i++) {
    const x = (i + 0.5) * len * TILE / 4096 / 6
    const p = hit(x, 9.8, -1)
    near(p.d, 0.351)
    assert.equal(p.kind, 9.375)
    if (i >= 2) near(hit(x, 5.22, -1).d, 0.351)
  }
  near(hit(20.51, 0.94, -2).d, -1.04)
  near(hit(24.02, 0.48, -2).d, -1.04)
})

test('the four middle ribbons have pale splayed ends below square-ended upper lights', () => {
  for (let i = 3; i <= 6; i++) {
    const jamb = i * len * TILE / 4096 / 6 - 0.267
    near(hit(jamb - 0.12, 5.5, -1).d, 0.182)
    near(hit(jamb - 0.9, 5.5, -1).d, 0.309)
    near(hit(jamb - 1.21, 5.5, -1).d, 0.211)
    // Five projecting divisions split the middle band into six lights.
    for (let j = 1; j < 6; j++) near(hit(jamb - 1.16 - j * 1.243, 5.5, -1).d, 0.23)
    near(hit(jamb - 1.7, 5.5, -1).d, 0.351)
    near(hit(jamb - 0.6, 9.9, -1).d, 0.351)
    if (i < 6) near(hit(jamb - 0.9, 2, -0.4).d, 0.309)
  }
})

test('raised shutter clears the lit crossbeams, the other shutter has a lighter belt', () => {
  near(hit(2, 4.5, -1).d, 1.21)
  near(hit(4, 4.5, -1).d, 4.9)
  near(hit(4, 4.6, -1).d, 1.13)
  near(hit(13, 2.1, -1).d, 0.218)
  near(hit(9.15, 4.6, -1).d, -0.156)
})

test('depressed west roof and high east core in the correct half of the notched plan', () => {
  near(top(5.5, 0.16), 15.02)
  near(top(4, 10), 13.046)
  near(top(4, 30), 10.046)
  near(top(4, 35), 13.86)
  near(top(24, 26), 17.23)
  near(top(52, 4), 17.08)
  near(top(52, 18), 22.87)
  near(top(25, 65), 16.81)
  assert.equal(top(35, 63), undefined)
  assert.equal(top(5, 66), undefined)
})
