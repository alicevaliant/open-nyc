import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { decode, features } from '../src/tiles.js'
import { wallStyle } from '../src/facades.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-1078701.js'
import spec from '../surveys/1078701.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('31 Union Square West selects the corner and not the adjacent narrow building', () => {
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
  points.push(new Vector3((dx * x + dz * z) / len, position[i + 1] + 0.9, (dz * x - dx * z) / len))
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

test('generated lower side and shop keep the packed phase, pitch, orientation and limestone lighting', () => {
  // Original street-facing wall quads begin at the right seam of each frame.
  for (const [i, style, phase, light] of [[0, 'side', -1.5, 4.520973], [4, 'shop', -9.5, 4.776204]]) {
    const code = detail[3 * i + 2]
    assert.deepEqual(wallStyle(code), { style, pitch: 3.24609375 })
    near(detail[3 * i], phase)
    near(detail[3 * i + 3], -phase)
    near(detail[3 * i + 1], light)
  }
})

test('upper corner triplets and deeper central panel remain distinct on both faces', () => {
  for (const x of [2.56, 5.09, 7.59]) {
    const pane = hit(x, 19.6, -2)
    near(pane.d, 0.248)
    assert.equal(pane.kind, 9.375)
    near(hit(x, 17.99, -2).d, -0.1)
  }
  near(hit(4.66, 9.71, -2).d, -1.23)
  near(hit(2.35, 3, -2).d, -0.44)
  for (const z of [2.92, 5.77, 8.62, 13.47, 38.94]) {
    assert.equal(hit(-3, 31.66, z, 1, 0, 0).kind, 9.375)
  }
  assert.ok(hit(-3, 37.82, 16, 1, 0, 0).distance < 2.4)
  assert.ok(hit(-3, 37.82, 4, 1, 0, 0).distance > 2.9)
})

test('measured plate, projecting bronze rim, upper pads and open notch', () => {
  near(top(3, 30), 60.48)
  near(top(6, 12), 67.38)
  near(top(5.5, 21), 70.84)
  near(top(6, 49), 65.93)
  near(top(12, 49), 66.69)
  near(top(7.5, 23), 64.18)
  near(top(21, 53), 60.48)
  near(top(3, -1.31), 61.73)
  assert.equal(top(21, 47), undefined)
  assert.equal(top(13, 26), undefined)
})
