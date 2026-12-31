import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/bronx/2002459.js'
import spec from '../../../surveys/2002459.json' with { type: 'json' }

import { studiesFor } from '../../../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('558 Grand Concourse dispatches on exactly one matched part', () => {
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
const top = (x, d) => hit(x, 90, d, 0, -1, 0)?.y

test('The ring includes a low terrace; the central roof steps up twice behind the street wall', () => {
  near(top(35, 1.84), 1.14)
  near(top(35, 5.25), 13.56)
  near(top(35, 15), 17.14)
  near(top(35, 48), 21.38)
  near(top(18, 18), 21.16)
  near(top(7, 18), 13.56)
  assert.equal(top(35, -5), undefined)
})

test('Raised primary frames divide the front glazing; fine rails split the lights into thirds', () => {
  for (const [i, x] of spec.fit.front.entries()) {
    const d = i >= 2 && i <= 4 ? 3.77 : 3.29
    near(hit(x + 0.2, 9.2, 0).d, d)
    near(hit(x + 1.075, 9.2, 0).d, d - 0.12)
    near(hit(x + 0.5375, 9.2, 0).d, d - 0.046)
    near(hit(x + 0.2, 10.21, 0).d, d - 0.135)
    for (const y of [8.94, 9.57, 10.85, 11.48]) near(hit(x + 0.2, y, 0).d, d - 0.035)
  }
})

test('Louvres leave glazed shoulders; only the third north bay has a perforated lower strip', () => {
  for (const i of [1, 2]) {
    const side = (u, y) => hit(1, y, 3.25 - spec.fit.north[i] - u, 1, 0, 0)
    assert.equal(side(1.32, 11.05).kind, 9.375)
    near(side(0.2, 10.42).distance, 4.061)
    near(side(0.2, 10.46).distance, 4.114)
    assert.equal(side(1.32, 9.97).kind, i === 2 ? 0 : 9.375)
  }
})

test('Two broad stone piers divide three open baluster runs before the north flagstaff', () => {
  const front = (x, y) => hit(x, y, -4).d
  for (const x of [9.7, 19]) near(front(x, 1.68), -2.36)
  for (const x of [5.25, 11.26, 20.39]) assert.ok(front(x, 1.68) > 0)
  near(front(4.575, 1.68), -2.26)
  near(front(4.575, 2.05), -2.206)
})

test('Seven tall lights, three deeper entries, five north bays, two louvred heads', () => {
  for (const [i,x] of spec.fit.front.entries()) {
    const a = hit(x + 0.2, 11.05, 0)
    assert.equal(a.kind, 9.375)
    near(a.d, i >= 2 && i <= 4 ? 3.77 : 3.29)
    assert.equal(hit(x + 2.28, 11.05, 0).kind, 0)
  }
  for (const [i,x] of spec.fit.north.entries()) {
    const d = 3.25 - x + 0.2
    assert.equal(hit(1, 8.78, d, 1, 0, 0).kind, 9.375)
    assert.equal(hit(1, 11.05, d, 1, 0, 0).kind, i === 1 || i === 2 ? 0 : 9.375)
  }
  for (let i = 0; i < 8; i++) near(top(35, -0.18 - i * 0.36), 1.14 * (1 - i / 8))
})
