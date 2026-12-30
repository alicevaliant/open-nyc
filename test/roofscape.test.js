import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry } from 'three'
import { TILE } from '../src/geo.js'
import { buildLayers, decode } from '../src/tiles.js'
import { partition } from '../src/districts.js'
import { liftBuildings } from '../src/relief.js'
import { applySelection } from '../src/block.js'
import { roofscape } from '../src/roofscape.js'

const p = { x: 0, z: 0 }
function geometry(batch) {
  const g = new BufferGeometry()
  g.userData.buildings = batch.buildings
  for (const key of ['position', 'detail', 'tint'])
    g.setAttribute(key, new BufferAttribute(batch[key], 3))
  g.setIndex(new BufferAttribute(batch.index, 1))
  return g
}

// Use the same ring classification, triangulation and ranges as the worker.
function shell(rings, properties = {}, bin = 1234567) {
  const feature = {
    type: 3,
    extent: TILE,
    properties: { render_height: 10, ...properties },
    loadGeometry: () => rings.map((ring) => [...ring, ring[0]].map(([x, y]) => ({ x, y }))),
  }
  return buildLayers({ building: { length: 1, feature: () => feature } }, 4824, 6160, () => ({
    bin,
  })).map(geometry)
}
const row = [
  [
    [0, 0],
    [14, 0],
    [14, 7],
    [0, 7],
  ],
]

function check(batch, inside) {
  const { position: q, index, detail, tint } = batch
  assert.ok(index.length && index.length <= 18000 * 3)
  assert.equal(detail.length, q.length)
  assert.equal(tint.length, q.length)
  assert.ok(detail.every((v, i) => Number.isFinite(v) && (i % 3 !== 2 || v === 0)))
  assert.ok(q.every(Number.isFinite))
  assert.ok(index.every((i) => 3 * i < q.length))
  assert.equal(batch.buildings.length, 0)
  for (let i = 0; i < q.length; i += 3) assert.ok(inside(q[i], q[i + 1], q[i + 2]))
  for (let i = 0; i < index.length; i += 3) {
    const centroid = (axis) =>
      (q[index[i] * 3 + axis] + q[index[i + 1] * 3 + axis] + q[index[i + 2] * 3 + axis]) / 3
    assert.ok(inside(centroid(0), centroid(1), centroid(2)))
  }
}

test('perimeter follows the notch and inner court; no bridges across a light well', () => {
  const court = shell([
    [
      [0, 0],
      [22, 0],
      [22, 14],
      [0, 14],
    ],
    [
      [5, 6],
      [5, 9],
      [17, 9],
      [17, 6],
    ],
  ])
  const batch = roofscape(court, p)
  check(
    batch,
    (x, y, z) =>
      x >= 0 && z >= 0 && x <= 22 && z <= 14 && y >= 10 && !(x > 5 && x < 17 && z > 6 && z < 9),
  )
  assert.ok(batch.position.some((x, i, q) => i % 3 === 0 && x === 5 && q[i + 1] > 10 && q[i + 2] === 6))
  const elbow = shell([
    [
      [0, 0],
      [24, 0],
      [24, 10],
      [8, 10],
      [8, 18],
      [0, 18],
    ],
  ])
  const fitted = roofscape(elbow, p)
  check(fitted, (x, y, z) => x >= 0 && z >= 0 && x <= 24 && z <= 18 && y >= 10 && !(x > 8 && z > 10))
  assert.ok(fitted.position.some((h, i) => i % 3 === 1 && h > 11))
})

test('rowhouse details follow lifted heights and disappear under a survey, not a highlight', () => {
  const all = shell(row),
    g = all[1],
    place = { ...p, bin: 1234567 }
  const original = roofscape(all, p)
  check(original, (x, y, z) => x >= 0 && z >= 0 && x <= 14 && z <= 7 && y >= 10 && y < 12)
  assert.ok(original.position.some((h, i) => i % 3 === 1 && h > 11))
  applySelection(g, place, null)
  assert.deepEqual(roofscape(all, p), original)
  applySelection(g, place, new Map([[place.bin, {}]]))
  assert.equal(roofscape(all, p).index.length, 0)
  liftBuildings(g, () => 3)
  applySelection(g, null, null)
  const lifted = roofscape(all, p)
  assert.deepEqual(lifted.index, original.index)
  assert.ok(
    lifted.position.every(
      (v, i) => Math.abs(v - original.position[i] - (i % 3 === 1 ? 3 : 0)) < 0.00001,
    ),
  )
})

test('equal walkups vary in profile without changing equipment when a camera moves', () => {
  const peaks = []
  for (let z = 0; z < 140; z += 7) {
    const lot = shell([row[0].map(([x, a]) => [x, a + z])])
    const m = roofscape(lot, p)
    check(m, (x, h, a) => x >= 0 && x <= 14 && a >= z && a <= z + 7 && h >= 10 && h < 12)
    peaks.push(Math.max(...m.position.filter((_, i) => i % 3 === 1)))
    assert.deepEqual(roofscape(lot, { x: 35, z: 40 }), m)
  }
  assert.ok(peaks.some((h) => h > 11.9), 'pitched access house')
  assert.ok(peaks.some((h) => h < 11), 'low light or hatch without flues')
  assert.ok(peaks.some((h) => h > 11 && h < 11.9), 'intermediate plant or chimneys')
})

test('wide notched roof carries a grounded service house, never roofing across the returns', () => {
  const ring = [
    [0, 0],
    [45, 0],
    [45, 25],
  ]
  const cuts = [39, 29, 19, 9]
  for (const x of cuts) ring.push([x, 25], [x, 22], [x - 2, 22], [x - 2, 25])
  ring.push([0, 25])
  const lot = shell([ring])
  const batch = roofscape(lot, p)
  check(
    batch,
    (x, y, z) =>
      x >= 0 && x <= 45 && z >= 0 && z <= 25 && y >= 10 && y < 12 &&
      !cuts.some((r) => x > r - 2 && x < r && z > 22),
  )
  const q = batch.position,
    top = [],
    feet = []
  for (let i = 0; i < q.length; i += 3) {
    if (q[i + 1] > 11.9) top.push(i)
    if (q[i + 1] === 10) feet.push(i)
  }
  const span = top.map((i) => q[i])
  assert.ok(Math.max(...span) - Math.min(...span) > 4)
  for (const i of top)
    assert.ok(feet.some((j) => Math.hypot(q[j] - q[i], q[j + 2] - q[i + 2]) < 0.5))
  applySelection(lot[1], { ...p, bin: 1234567 }, new Map([[1234567, {}]]))
  assert.equal(roofscape(lot, p).index.length, 0)
})

test('no detail on elevated, tall, sloping, distant or custom roofs', () => {
  const slope = shell(row)
  slope[1].attributes.position.setY(slope[1].index.getX(0), 11)
  for (const t of [
    slope,
    shell(row, { render_min_height: 2 }),
    shell(row, { render_height: 50 }),
    shell(row, {}, 3329450),
    shell(row, {}, 3072636),
  ])
    assert.equal(roofscape(t, p).index.length, 0)
  assert.equal(roofscape(shell(row), { x: 192, z: 0 }).index.length, 0)
})

function tile(x, z) {
  const { building } = decode(
    gunzipSync(readFileSync(new URL(`../public/harbor/14-${x}-${z}.gz`, import.meta.url))),
  )
  return buildLayers({ building }, x, z, () => null).map((batch) => {
    partition(batch, (x - 4824) * TILE, (z - 6160) * TILE)
    return geometry(batch)
  })
}

test('NYC Resistor stays clear on both the intact and clipped tiles without BIN records', () => {
  const point = { x: 1884, z: 3385 }
  for (const x of [4824, 4825]) {
    const mid = tile(x, 6161)[2],
      b = mid.userData.buildings
    const i = b.findIndex(
      (v, j) =>
        j % 5 === 0 &&
        Math.hypot(v - point.x, b[j + 1] - point.z) < 10 &&
        mid.attributes.position.getY(mid.index.getX(b[j + 2])) === 18,
    )
    assert.notEqual(i, -1)
    mid.userData.buildings = b.slice(i, i + 5)
    assert.equal(roofscape([mid], point).index.length, 0)
  }
})

test('dense partitioned Brooklyn tile: bounded repeatable detail stays on the unmodified roof triangles', () => {
  const all = tile(4827, 6160)
  const point = { x: 7080, z: 630 }
  const triangles = []
  const before = all.map((g) => [
    g.index.array.slice(),
    g.attributes.position.array.slice(),
    g.attributes.detail.array.slice(),
  ])
  for (const g of all) {
    const b = g.userData.buildings,
      idx = g.index.array,
      q = g.attributes.position.array,
      kind = g.attributes.detail.array
    for (let i = 0; i < b.length; i += 5) {
      if (Math.hypot(b[i] - point.x, b[i + 1] - point.z) > 185) continue
      for (let j = b[i + 2]; j < b[i + 3] && kind[3 * idx[j] + 2] === 5; j += 3) {
        const a = 3 * idx[j],
          c = 3 * idx[j + 1],
          d = 3 * idx[j + 2]
        triangles.push({ q, a, c, d })
      }
    }
  }
  const result = roofscape(all, point)
  assert.ok(result.index.length > 30000)
  check(result, (x, y, z) =>
    triangles.some(({ q, a, c, d }) => {
      if (y < q[a + 1] || y > q[a + 1] + 2) return false
      const side = (i, j) => (q[j] - q[i]) * (z - q[i + 2]) - (q[j + 2] - q[i + 2]) * (x - q[i])
      return side(a, c) >= -1e-6 && side(c, d) >= -1e-6 && side(d, a) >= -1e-6
    }),
  )
  const dense = roofscape(all, { x: 6270, z: 1120 })
  assert.ok(dense.index.length / 3 >= 17000 && dense.index.length / 3 <= 18000)
  assert.deepEqual(roofscape(all, point), result)
  assert.deepEqual(roofscape([...all, ...all], point), result, 'no duplicate coping in a tile buffer')
  assert.deepEqual(
    all.map((g) => [g.index.array, g.attributes.position.array, g.attributes.detail.array]),
    before,
  )
})
