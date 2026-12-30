import test from 'node:test'
import assert from 'node:assert/strict'
import { rotatedPoints, assertTriangleAreas, meshProbe } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3061568.json' with { type: 'json' }

const key = spec.tile.join(',')
const tile = decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url))))
const match = studiesFor(key)
const hits = []
for (const feature of features(tile.building)) {
  if (feature.id !== spec.feature && feature.id !== 3339311552) continue
  for (const ring of feature.loadGeometry()) {
    const draw = match(feature, [ring], spec.bin)
    if (!draw) continue
    assert.equal(feature.id, spec.feature)
    assert.equal(match(feature, [ring], 0), undefined)
    hits.push(draw)
  }
}
assert.equal(hits.length, 1)
const mesh = new Batch()
hits[0](mesh)
const { position, index, detail } = mesh.pack()
const points = rotatedPoints(position, spec.ring)

const probe = meshProbe(points, index, detail)
const front = (x, y) => probe([x, y, 6], [0, 0, -1])
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('3061568: one matched ground part with bounded non-degenerate mesh', () => {
  assert.ok(index.length < 36000 && detail.every(Number.isFinite))
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('Driggs entrance: three recessed doors, landing, metal grid and gridded lunette', () => {
  for (const x of [4.63, 6.68, 8.73]) near(front(x + 0.37, 3.14).z, -0.09)
  near(top(6.2, -0.62).y, 1.68)
  near(front(6.68, 9.3).z, 0.125)
  for (const y of [8.21, 12.93]) assert.ok(front(6.2, y).kind > 9.125)
})

test('Crossing stops at the retained map drum; small domes belong to the ground part', () => {
  near(top(6.38, 3.5).y, 17.2)
  near(top(8.38, 3.5).y, 16.288)
  near(top(6, 15).y, 20.68)
  near(top(15, 14.4925).y, 17.15)
  for (const x of [-1.38, 14.03]) for (const d of [6.67, 21.97]) {
    near(top(x, d).y, 26.33)
    assert.ok(top(x + 1, d).y > 21.9)
  }
  assert.ok(points.every(p => p.y < 26.34))
})
