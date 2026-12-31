import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas, depthHit, inwardPoints } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4031256.js'
import spec from '../../../surveys/4031256.json' with { type: 'json' }

import { studiesFor } from '../../../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('Woodside matches just the surveyed outline', () => {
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

test('Woodside nave slopes up to the drum; distinct ridge and cross gable over the wing', () => {
  near(top(23, 13.25), 10.79)
  near(top(23, 8.39), 7.94)
  near(top(7.65, 9.2), 10.84)
  near(top(17.4, 3.13), 8.93)
  near(top(27.2, 13.25), 16.55)
  near(top(27.34, 13.25), 15.77, 0.03)
  assert.equal(top(22, 4.8), undefined)
})

test('seven upper sashes and three arched fanlights face the avenue', () => {
  for (const x of [2.16, 4.87, 7.15, 8.58, 10.02, 12.6, 16.62]) {
    assert.equal(hit(x, 5.3, -1).kind, 9.25)
  }
  for (const x of [20.07, 23.12, 26.12]) {
    assert.equal(hit(x, 5.48, 6).kind, 9.375)
  }
})

function wallProbe(edge) {
  const wall = inwardPoints(position, spec.ring.slice(edge, edge + 2))
  return (x, y) => depthHit(wall, index, detail, [x, y, -1], [0, 0, 1])
}

test('nave has stepped five-light sashes behind a projecting frame and ringed fanlights', () => {
  const nave = wallProbe(2)
  for (const x of [1.42, 4.41, 7.36]) {
    near(nave(x, 2.45).d, 0.14)
    near(nave(x, 3.01).d, 0.008)
    near(nave(x, 3.23).d, 0.09)
    near(nave(x + 0.72, 3.23).d, -0.1)
    // A ray halfway between two spokes meets both concentric bars, not the glass.
    const arc = r => nave(x + r * Math.cos(Math.PI / 4), 5.04 + r * Math.sin(Math.PI / 4))
    near(arc(0.155).d, 0.05)
    near(arc(0.395).d, 0.05)
    assert.equal(arc(0.28).kind, 9.375)
    near(nave(x, 5.54).d, 0.058)
  }
  // Right-hand bay: both grids are unobstructed by the two cooling units.
  for (const [bottom, pitch] of [[1.27, 0.338], [3.06, 0.34]]) {
    for (let i = 0; i < 5; i++) {
      assert.equal(nave(7.36 + (i - 2) * 0.266, bottom + 0.17).kind, 9.375)
      assert.equal(nave(7.36, bottom + (i + 0.5) * pitch).kind, 9.375)
      if (i === 0) continue
      assert.equal(nave(7.36 + (i - 2.5) * 0.266, bottom + 0.17).kind, 0)
      assert.equal(nave(7.36, bottom + i * pitch).kind, 0)
    }
  }
})

test('wing distinguishes the four-light upper return sash and wider central attic light', () => {
  const end = wallProbe(1)
  for (const x of [3.07, 3.33, 3.59, 3.85]) {
    near(end(x, 5.9).d, 0.09)
    near(end(x, 5.1).d, 0.14)
  }
  for (const x of [3.2, 3.46, 3.72]) assert.equal(end(x, 5.9).kind, 0)
  for (const x of [8.18, 8.98]) near(hit(x, 8.3, -1).d, -0.1)
  for (const x of [7.93, 8.3, 8.86, 9.21]) assert.equal(hit(x, 8.3, -1).kind, 9.25)
})
