import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4004505.js'
import spec from '../../../surveys/4004505.json' with { type: 'json' }

import { studiesFor } from '../../../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('29th Street matches just the six-sided firehouse', () => {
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

test('29th Street: five high sash openings, one inset door with four separate lights', () => {
  for (let i = 0; i < 5; i++) {
    const x = 2.44 + 1.405 * i, glass = hit(x, 7.22, -1)
    assert.ok(glass.kind > 9.125)
    near(glass.d, 0.215)
    near(hit(x, 5.42, -1).d, -0.085)
    near(hit(x - 0.53, 7.22, -1).d, 0, 0.01) // Include the 8 mm mortar relief.
  }
  near(hit(8.01, 5.81, -1).d, -0.236)
  for (const x of [3.2, 4.18, 6.13, 7.11]) assert.equal(hit(x, 1.5, -1).kind, 9.25)
  near(hit(5.28, 1.5, -1).d, 0.395)
  near(hit(2.4, 2.5, -1).d, -0.368)
})

test('29th Street: door lights behind raised lips and red header stepped under lintel', () => {
  for (const x of [3.2, 4.21, 6.22, 7.22]) {
    near(hit(x, 1.55, -1).d, 0.46)
    near(hit(x + 0.26, 1.55, -1).d, 0.357)
    near(hit(x + 0.31, 1.55, -1).d, 0.395)
  }
  near(hit(5.28, 3.3, -1).d, 0.395)
  near(hit(5.28, 3.47, -1).d, 0.28)
  near(hit(5.28, 3.57, -1).d, -0.12)
  for (const x of [2.39, 8.17]) {
    near(hit(x + 0.12, 4.2, -1).d, -0.171)
    near(hit(x + 0.12, 4.3, -1).d, -0.223)
  }
})

test('29th Street: five lower sashes set behind their meeting rails and upper glazing', () => {
  for (let i = 0; i < 5; i++) {
    const x = 2.44 + 1.405 * i
    const lower = hit(x, 6.16, -1)
    assert.ok(lower.kind > 9.125)
    near(lower.d, 0.268)
    near(hit(x, 6.56, -1).d, 0.154)
    near(hit(x, 6.78, -1).d, 0.215)
  }
})

test('stepped stone crown, twin falls, high return group and right-hand setback', () => {
  near(top(0.6, 0.18), 9.97)
  near(top(4.3, 0.18), 9.47)
  near(top(5, 3), 8.797)
  near(top(5, 13.5), 9.447)
  near(top(5, 23.5), 8.887)
  near(top(1, 15), 11.32)
  assert.ok(top(10.3, 6) > 8.9)
  assert.equal(top(10.3, 10), undefined)
})
