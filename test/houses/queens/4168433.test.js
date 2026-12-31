import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4168433.js'
import spec from '../../../surveys/4168433.json' with { type: 'json' }

import { studiesFor } from '../../../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('Van Wyck House retains its ten corners and only the assigned tile part', () => {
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

test('both shuttered sashes by the porch step forward below the meeting rail', () => {
  for (const [l, r] of [[10.944, 11.688], [12.926, 13.637]]) {
    const x = (l + r) / 2
    // Start behind the shrubs. Mid-rail, two vertical bars and one crossbar per sash.
    near(hit(x, 1.77, 1).d, 1.483)
    near(hit(x, 1.73, 1).d, 1.442)
    for (const [y, front] of [[2.1, 1.483], [1.404, 1.442]]) {
      near(hit(x, y, 1).d, front + 0.017)
      for (const i of [1, 2]) near(hit(l + (r - l) * i / 3, y + 0.09, 1).d, front + 0.026)
      assert.ok(hit(x, y + 0.09, 1).d > front + 0.03)
    }
  }
})

test('porch downpipe continues below the landing and the door glass sits behind its stiles', () => {
  near(hit(7.341, 2.94, -0.5).d, -0.153)
  for (const y of [0.8, 0.35, 0.17]) near(hit(7.341, y, -0.5).d, -0.143)
  near(hit(7.341, 0.07, -0.5).d, -0.158)
  near(hit(8.911, 1.42, 0.2).d, 1.479)
  const pane = hit(9.344, 1.42, 0.2)
  assert.equal(pane.kind, 9.375)
  near(pane.d, 1.533)
})

test('the near brick stack returns to a screened vent under a wider cap', () => {
  assert.equal(hit(2.935, 8, 0).kind, 0.125)
  assert.equal(hit(4, 8, 0.8, -1, 0, 0).kind, 0.125)
  near(hit(2.935, 8.77, 0).d, 0.582)
  near(hit(2.935, 8.84, 0).d, 0.531)
})
