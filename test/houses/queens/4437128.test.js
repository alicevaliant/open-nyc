import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadHouseTile, packHouse, assertTriangleAreas, depthHit } from '../../../support/house-mesh.js'
import { Vector3 } from 'three'
import { features } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { draw } from '../../../src/houses/queens/4437128.js'
import spec from '../../../surveys/4437128.json' with { type: 'json' }

import { studiesFor } from '../../../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('P.S. 212Q matches only the 82nd Street school shell', () => {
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

test('Four pediments, paired lamp piers and the recessed school doorway', () => {
  for (const x of [11.55, 20.13, 35.94, 44.56]) {
    near(top(x, 0.16), 20.45)
    for (const dx of [-1.51, 0, 1.51]) {
      const glass = hit(x + dx + 0.13, 11.36, -2)
      near(glass.d, 0.136)
      assert.equal(glass.kind, 9.375)
    }
  }
  near(hit(28.23, 11.64, -2).d, 0.09)
  near(hit(27.12, 1.76, -2).d, 0.611)
  near(hit(27.98, 5.26, -2).d, -1.59)
  for (const x of [23.82, 32.14]) near(top(x, -1.2), 7.678)
  near(top(28, -1.35), 6.37)
})

test('Triple stone heads support each upper spandrel over a recessed sash', () => {
  for (const x of [20.13, 35.94]) {
    for (const dx of [-1.507, 0, 1.507]) {
      const u = x + dx + 0.13
      for (const head of [8.68, 12.51]) {
        near(hit(u, head - 0.905, -2).d, 0.029) // meeting rail
        assert.equal(hit(u, head - 0.2, -2).kind, 9.375)
        near(hit(u, head + 0.17, -2).d, -0.067)
        near(hit(u, head + 0.46, -2).d, 0.018)
      }
    }
  }
})

test('Paired hall sash and keyed inner lintel behind the elliptical canopy', () => {
  const x = 27.98
  near(hit(x, 11.64, -2).d, -0.07)
  for (const dx of [-0.25, 0.25]) near(hit(x + dx, 11.64, -2).d, 0.09)
  near(hit(x, 3.7, -2).d, 0.097)
  for (const dx of [-1, 1]) {
    near(hit(x + dx, 3.7, -2).d, 0.331)
    near(hit(x + dx, 3.98, -2).d, 0.184)
  }
  near(hit(x, 2, -1, 0, 1, 0).y, 4.684)
  near(hit(x + 2.5, 2, -1, 0, 1, 0).y, 4.45, 0.01)
})

test('Distinct front, spine and rear decks; northwest and southeast pyramids', () => {
  near(top(6, 4.1), 17.63)
  near(top(20, 13.8), 21.66)
  near(top(26, 23), 5.56)
  near(top(47, 13), 24.92)
  near(top(-2.42, 1.29), 27.46)
  near(top(47.77, 17.63), 29)
  near(top(-1.42, 1.29), 25.568)
  assert.equal(top(5, -2), undefined)
})
