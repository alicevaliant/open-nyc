import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packHouse, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { draw } from '../src/house-4430341.js'
import spec from '../surveys/4430341.json' with { type: 'json' }

import { studiesFor } from '../src/study.js'
import { classifyRings } from '@mapbox/vector-tile'

test('Kingsland frontage matches the eight-sided homestead, not another BIN', () => {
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
  points.push(new Vector3((dx * x + dz * z) / len, position[i + 1] + 1.78, (dz * x - dx * z) / len))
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

test('Homestead: only the matching 4160 buffer remnant is empty in Illustrated', () => {
  const url = new URL('../public/harbor/14-4832-6156.gz', import.meta.url)
  const tile = decode(gunzipSync(readFileSync(url)))
  const feature = [...features(tile.building)].find((f) => f.id === 2488660610)
  assert.equal(feature.properties.render_height, 11)
  const match = studiesFor('4832,6156')
  const parts = classifyRings(feature.loadGeometry()).filter((r) => match(feature, r, spec.bin))
  assert.equal(parts.length, 1)
  const [ring] = parts
  const fragment = new Batch()
  match(feature, ring, spec.bin)(fragment)
  assert.equal(fragment.indices.length, 0)
  assert.equal(match(feature, ring, 0), undefined)
})

test('asymmetric bays sit behind casing; glazed upper row over the door', () => {
  for (const x of [1.79, 5.22, 7.44]) {
    const glass = hit(x + .11, 5.06, -1)
    near(glass.d, 2.758)
    assert.equal(glass.kind, 9.25)
    near(hit(x - .46, 5.06, -1).d, 2.535)
  }
  near(hit(1.85, 1.7, 1).d, 2.692)
  near(hit(5.33, 1.7, 1).d, 2.758)
})

test('porch slope, four broken roof slopes, stack, rear wing and descending side steps', () => {
  for (const [d, h] of [[1.245,3.84],[4.41,8.265],[7.225,9.99],[9.375,9.925],[12.25,8.2]]) {
    near(top(4,d),h,.025)
  }
  near(top(7.3,8.5),11.653)
  near(top(-2,11.97),8.18,.01)
  near(top(10.05,1),.153)
})
