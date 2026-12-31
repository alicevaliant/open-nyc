import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4208869.js'
import spec from '../../../surveys/4208869.json' with { type: 'json' }

import { studiesFor } from '../../../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('89-31 161st Street: exact tile part only', () => {
  const tile = loadHouseTile(spec.tile.join('-'))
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
const top = (x, d) => hit(x, 100, d, 0, -1, 0)?.y

test('161st Street: laser roof steps from the two street shoulders down to the rear', () => {
  near(top(2, 1), 25.02)
  near(top(18, 1), 25.02)
  near(top(6.5, 1), 31.51)
  near(top(10.64, 1), 37.17)
  near(top(4, 6), 35.98)
  near(top(11, 17), 46.29)
  near(top(15, 27), 25.02)
  near(top(15, 29), 15.23)
  near(top(15, 31), 6.05)
  assert.equal(top(1, 16), undefined)
})

test('eight regular axes, three raised windows, recessed top pairs and glazed entry', () => {
  for (const x of [2.08, 4.29, 7.58, 9.62, 11.66, 13.7, 16.99, 19.2]) {
    for (const y of [10, 13, 16.25, 19.52, 22.78]) assert.ok(hit(x, y, -2).kind > 9.125)
  }
  for (const x of [8.38, 10.64, 12.9]) assert.ok(hit(x, 29.4, -2).kind > 9.125)
  for (const x of [16.52, 17.58, 18.9, 19.96]) near(hit(x, 32.19, -2).d, 2.465)
  assert.ok(hit(10.17, 1.5, -1).kind > 9.125)
})

test('hooded course: six individual lights and three behind one segmental head', () => {
  for (const x of [2.08, 4.29, 7.58, 9.45, 10.64, 11.83, 13.7, 16.99, 19.2]) {
    const pane = hit(x, 6.8, -1)
    assert.ok(pane.kind > 9.125)
    near(pane.d, 0.219)
  }
  near(hit(9.93, 7, -1).d, -0.13) // stone between the center lights
  near(hit(7.58, 8.5, -1).d, -0.09)
  near(hit(7.58, 9.04, -1).d, -0.22) // key projects past the hood
  near(hit(9.6, 8.5, -1).d, -0.09) // same broad fan as the central light
})

test('sashes have lined recesses; short panels shift between axes on four courses', () => {
  const axes = [2.08, 4.29, 7.58, 9.62, 11.66, 13.7, 16.99, 19.2]
  for (const x of axes) {
    near(hit(x, 10, -1).d, 0.189)
    for (const side of [-1, 1]) near(hit(x, 10, 0.1, side, 0, 0).distance, 0.655)
  }
  for (const [y, mask] of [[12.3, '10011010'], [15.55, '00010111'], [18.8, '01010101'], [22, '11101011']]) {
    axes.forEach((x, i) => near(hit(x, y, -1).d, mask[i] === '1' ? 0.085 : 0))
  }
})
