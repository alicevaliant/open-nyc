import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { buildLayers, decode } from '../src/tiles.js'
import { streetNames } from '../src/wayfinding.js'
import { TILE, unlisted } from '../src/geo.js'
import { layout } from '../src/road-layout.js'
import { partition } from '../src/districts.js'
import { studiesFor } from '../src/study.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
import { sightline } from '../src/walk.js'
import { citySurface, indexSurface } from '../src/surfaces.js'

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
  for (const [d, r] of [[10.32, -5.1], [10.6, -5.03], [11.92, -4.41]])
    assert.ok(Math.abs(at(...point(d, r)) + 0.7) < 0.001, `diagonal threshold at ${d}`)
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
    [1596.33, -5247.5],
  ]) {
    const lamps = layout(roads, { x, z, y: 1 }).items.filter((p) => p.type === 'lamp')
    assert.ok(lamps.some((p) => Math.hypot(p.x - x, p.z - z) < 40))
    assert.ok(lamps.every((p) => Math.hypot(p.x - x, p.z - z) > 0.2))
  }
})

test('a walk stays below the theater canopies, not through walls, posts or traffic', () => {
  const read = (path) => JSON.parse(gunzipSync(readFileSync(`public/records/${path}.gz`)))
  const { cells } = footprintIndex([...read('nyc'), ...read('districts')])
  const batches = buildLayers(layers, 4824, 6157, tileMatcher(cells, 4824, 6157), null, new Map(read('uses')), {
    study: studiesFor('4824,6157'),
  })
  const roads = [batches[0].roads]
  function object({ position, index, overhangs }) {
    return { geometry: {
      attributes: { position: { array: position, version: 0 } },
      index: { array: index }, userData: { overhangs },
    } }
  }
  const tile = batches.map((b) => {
    partition(b, 0, -3 * TILE)
    for (const [a, end] of b.overhangs ?? []) {
      for (let j = a; j < end; j++) assert.ok(b.position[3 * j + 1] >= 1.7)
    }
    return object(b)
  })
  const street = { cars: [] }
  const surface = citySurface({
    tileAt: () => tile, street, ground: () => -2,
    landmarks: object({ position: [], index: [] }),
  })
  function at(x, z) {
    street.paving = { ...object(layout(roads, { x, z, y: 1 }).paving), parent: { visible: true } }
  }
  for (const [x, z] of [
    [1328.82, -4636.81], // 1024651
    [1521.29, -5180.45], // 1024762
    [1539.86, -5185.91], // 1024772
    [1587.54, -5252.08], // 1024792
    [1542.77, -5258.83], // 1024783
    [1766.91, -5044.5], // 1022679
    [1260.44, -5051.46], // 1024993
    [1439.39, -5151.7], // 1024753
    [1489.76, -5123.68], // 1024755
    [1426.84, -4959.81], // 1080841
    [1393.04, -4903.33], // 1080842
    [1421.61, -4911.545], // alley
    [1204.757, -5100.138], // 1025009
    [1652.34, -5473.76], // 1024820, outer lip
    [856.58, -4989.47], // 1087184, east of the center post
    [853.49, -4990.1], // west of the post
  ]) {
    at(x, z)
    assert.ok(surface(x, z) > 1.7, `roof at ${x}`)
    for (const previous of [-Infinity, -0.68]) {
      assert.ok(Math.abs(surface(x, z, previous) + 0.68) < 0.03, `sidewalk at ${x}`)
    }
  }
  assert.ok(surface(855.09, -4990.6, -0.68) > 4) // canopy post stays solid
  // The two door banks and the wing on West 52nd. A click can reach each
  // apron from the sidewalk while the flight surface still finds the roof.
  at(1650, -5476)
  for (const [x, z] of [[1653.07, -5475.07], [1646.47, -5478.74], [1639.76, -5482.47]]) {
    const path = sightline({ x, z, y: 1 }, { x: -2.04, z: 3.67, y: -1.725 }, surface)
    assert.ok(path && Math.abs(path.at(-1).y - (1.68 - 0.725)) < 0.001)
  }
  assert.ok(surface(1651.03, -5471.4) > 3)
  for (const [x, z] of [
    [1651.03, -5471.4], [1644.43, -5475.06], [1637.72, -5478.79],
    [1525.17, -5085.1], [1497.23, -5100.71], [1469.3, -5116.33], // 240 W 47th
    [1036.92, -5377.512], // 433 W 47th, in the 11 cm gap beyond its own paving
  ]) {
    at(x, z)
    assert.ok(Math.abs(surface(x, z, -0.68) + 0.725) < 0.001, `apron at ${x}`)
  }
  at(1329, -4635)
  for (const [x, z] of [[1332.774, -4632.377], [1329.358, -4634.216], [1325.766, -4636.151], [1322.411, -4637.957]]) {
    assert.ok(Math.abs(surface(x, z, -0.68) + 0.725) < 0.001)
  }
  assert.ok(surface(1582.97, -5256.19, -0.68) > 2) // Ambassador doors
  assert.ok(surface(1204.69, -5102.04, -0.68) > 1) // shade post
  const p = { x: 1766.91, z: -5044.5, y: 1 }
  at(p.x, p.z)
  const along = { x: 2.63, z: 1.44, y: -1.68 }
  assert.ok(sightline(p, along, surface))
  assert.equal(sightline(p, { x: -2.4, z: 4.39, y: -1.68 }, surface), null)
  street.cars = [{ x: p.x + 2.5, z: p.z + 1.4, dx: 1, dz: 0, top: 0.8 }]
  assert.equal(sightline(p, along, surface), null)
})
