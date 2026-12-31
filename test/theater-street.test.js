import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { buildLayers, decode } from '../src/tiles.js'
import { streetNames } from '../src/wayfinding.js'
import { unlisted } from '../src/geo.js'
import { layout } from '../src/road-layout.js'
import { indexSurface } from '../src/surfaces.js'

const layers = decode(gunzipSync(readFileSync('public/harbor/14-4824-6157.gz')))
const { names, segments } = streetNames(layers, 4824, 6157)
const start = segments.findIndex((n, i) => i % 6 === 4 && names[n] === 'Shubert Alley') - 4
assert.ok(start >= 0)
const [x, z, X, Z] = segments.slice(start, start + 4)
const length = Math.hypot(X - x, Z - z)
const u = (X - x) / length,
  v = (Z - z) / length
// Along from 44th; positive offsets face the tower, negative the theaters.
const point = (d, r) => [x + u * d - v * r, z + v * d + u * r]
const sample = ({ position, index }) => indexSurface(position, index)

test('Shubert Alley connects both sidewalks and supports the old 1.1 m drops beside the path', () => {
  const tile = buildLayers(layers, 4824, 6157, () => null)
  const { paving } = layout([tile[0].roads], { x: (x + X) / 2, z: (z + Z) / 2, y: 1 })
  const surfaces = [...tile, paving].map(sample)
  const height = (d, r) => Math.max(...surfaces.map((at) => at(...point(d, r))))
  for (const r of [-4, -2.5, 0, 2.25]) {
    for (let i = 60; i <= 680; i++) {
      const h = height(i / 10, r)
      assert.ok(h >= -0.701 && h <= -0.679, `station ${i / 10}, offset ${r}: ${h}`)
    }
  }
  for (const [d, r] of [
    [9.5, -6.5],
    [36, 8.5],
    [55.8, 5],
    [60, 5.9],
  ])
    assert.ok(Math.abs(height(d, r) + 0.7) < 0.001)
  assert.ok(height(55.7, 3.25) > 200, 'keep the grounded tower projection solid')
  for (const d of [0, length]) assert.ok(height(d, 0) < -0.8, 'cross street remains below curb')
})

test('only the local pedestrian segment gets infill, never a road or a pickable building', () => {
  function strip(tx, end, id = 56711822) {
    const feature = {
      id,
      type: 2,
      extent: 4096,
      properties: { class: 'path', subclass: 'pedestrian' },
      loadGeometry: () => [
        [
          { x: 3116, y: 1493 },
          { x: end, y: 1339 },
        ],
      ],
    }
    const transportation = { length: 1, feature: () => feature }
    const [main, near] = buildLayers({ transportation }, tx, 6157, () => null)
    assert.equal(main.roads.length, 0)
    assert.equal(near.buildings.length, 0)
    return near
  }
  const near = strip(4824, 3202)
  assert.ok(near.index.length > 6 && near.index.length < 100)
  assert.ok(near.position.every(Number.isFinite))
  const at = sample(near)
  // Reach the west wall in the fitted model but not the tower projection.
  assert.ok(Math.abs(at(...point(44, -4.8)) + 0.7) < 0.001)
  assert.equal(at(...point(55.7, 3.25)), -Infinity)
  for (const d of [6, 71]) assert.equal(at(...point(d, 3)), -Infinity)
  for (const d of [9, 64]) assert.ok(Math.abs(at(...point(d, 3)) + 0.7) < 0.001)
  assert.equal(strip(4825, 3202).index.length, 6)
  assert.equal(strip(4824, 3201).index.length, 6)
  assert.equal(strip(4824, 3202, 56711823).index.length, 6)
})

test('the alley view starts on the 44th Street sidewalk and generated lamps miss the marquees', () => {
  const tile = buildLayers(layers, 4824, 6157, () => null)
  const roads = [tile[0].roads]
  const stop = unlisted.find((p) => p.walk === 'shubert-alley')
  const { paving } = layout(roads, stop)
  assert.ok(Math.abs(sample(paving)(stop.x, stop.z) - stop.streetView.deck) < 0.001)
  for (const [x, z] of [
    [1406.31, -4970.86],
    [1350.32, -5001.86],
    [1456.34, -5034.69],
    [1503.18, -5026.5],
  ]) {
    const lamps = layout(roads, { x, z, y: 1 }).items.filter((p) => p.type === 'lamp')
    assert.ok(lamps.some((p) => Math.hypot(p.x - x, p.z - z) < 40))
    assert.ok(lamps.every((p) => Math.hypot(p.x - x, p.z - z) > 0.2))
  }
})
