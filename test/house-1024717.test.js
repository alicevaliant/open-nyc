import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1024717.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6157.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1024717))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1024717 + 1), undefined)
match(feature, rings, 1024717)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 70, d, 0, -1, 0)?.y

test('1024717: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('252 West 45th: sloping field and distinct higher rear volumes', () => {
  for (const d of [6, 10, 17]) near(top(8, d), 14.793 + d * 0.024)
  near(top(12, 10), 18.27)
  near(top(5, 23), 30.67)
  near(top(5, 26), 27.25)
  near(top(10, 22), 21.24)
  near(top(10, 25), 23.88)
  near(top(10, 32), 16.31)
})

test('252 West 45th: gold doors, bronze canopy and three glazed lights beneath blind arches', () => {
  const front = (x, y) => hit(x, y, -5)
  for (let i = 0; i < 4; i++) {
    const x = 7.5 + (i + 0.5) * 1.65
    assert.equal(front(x, 2.61).kind, 9.25)
    for (const side of [-1, 1]) assert.equal(front(x + 0.4 * side, 1.8).kind, 9.375)
  }
  near(top(8, -3), 4.06)
  assert.equal(top(8, -3.7), undefined)
  for (const x of [7.32, 9.79, 12.26]) {
    assert.equal(front(x + 0.09, 5.92).kind, 9.25)
    near(front(x, 8.46).d, -0.037)
    near(front(x, 10.97).d, -0.24)
    near(front(x, 11.17).d, -0.295)
  }
  for (const x of [2.93, 16.52]) near(front(x + 0.55, 12.31).d, -0.132)
  for (let i = 0; i < 6; i++) near(front(5.949 + 1.54 * i, 16.88).d, -0.16)
  near(front(6.75, 16.88).d, 0.571)
})
