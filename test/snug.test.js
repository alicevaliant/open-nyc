import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { snug, inSnug } from '../src/snug.js'
import { buildLayers, decode } from '../src/tiles.js'
import { shellFor } from '../src/inventory.js'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { places } from '../src/geo.js'

const batch = snug(),
  model = walkSurface('snug', batch)
const data = gunzipSync(readFileSync(new URL('../public/harbor/14-4819-6164.gz', import.meta.url)))
const tile = buildLayers(decode(data), 4819, 6164, () => null, undefined, undefined, {
  replacement: shellFor('4819,6164'),
}).map((b) => indexSurface(b.position, b.index))
const base = (x, z) => tile.reduce((h, Q) => Q(x, z, h), -2)
const sample = (x, z) => model(x, z, base(x, z))
const c = Math.cos(-0.164),
  s = Math.sin(-0.164)
const point = (u, v) => [-8470 + c * u - s * v, 7980 + s * u + c * v]

test('Snug Harbor replaces only its garden shells, water and crowns', () => {
  const { position, detail, tint, index, walkIndex } = batch
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(index.length / 3 < 28000)
  for (const indices of [index, walkIndex]) {
    assert.equal(indices.length % 3, 0)
    for (const i of indices) assert.ok(i * 3 + 2 < position.length)
  }
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(Math.hypot(x + 8480, z - 7980) < 100 && y >= -2 && y < 15)
    if (y > -1) assert.ok(base(x, z) < 0, 'garden structure overlaps its neighbor')
  }
  for (const p of [
    [4, 9],
    [-5, 8],
    [-1.8, 25],
    [-36.8, -28.6],
    [14, -42],
    [25, -23],
    [-18, 34],
  ]) {
    assert.ok(base(...point(...p)) < -0.85)
    assert.ok(inSnug(...point(...p)))
  }
  assert.ok(base(...point(10, -68)) > 7, 'retain Cottage E')
  assert.ok(!inSnug(...point(10, -68)))
  assert.ok(!inSnug(...point(37, 2)), 'leave Cottage Row alone')
  assert.ok(sample(...point(-18, 34)) < -0.9, 'water is below path grade')
  assert.ok(sample(...point(-5, 43.3)) > -0.25, 'solid return wall')
})
function walk(p, route) {
  for (const target of route) {
    const [x, z] = point(...target),
      dx = x - p.x,
      dz = z - p.z,
      d = Math.hypot(dx, dz),
      n = Math.ceil(d)
    p.yaw = Math.atan2(dx, -dz)
    for (let i = 0; i < n; i++) stride(p, sample, 1, 0, d / n)
    assert.ok(Math.hypot(x - p.x, z - p.z) < 0.005, `blocked en route to ${target}`)
  }
}
test('Land beside the koi pond and reach the high pavilion', () => {
  const entry = places.find((place) => place.walk === 'snug')
  const p = landing([], entry, sample)
  assert.equal(p.x, entry.x)
  assert.equal(p.z, entry.z)
  walk(p, [
    [-5.6, 41.5],
    [-5.6, 31],
    [-2.35, 31],
    [-2.35, 27],
  ])
})

test('Cottage E to the courtyard, and south gate via three stone bridges to the bamboo', () => {
  for (const [start, ...route] of [
    [
      [5.1, -63.5],
      [6.3, -61.7],
      [7.2, -54.7],
      [5.2, -49.3],
      [5.2, 1.6],
      [-0.7, 1.6],
      [-0.7, 16.4],
      [-9.3, 16.4],
      [-9.3, 25],
    ],
    [
      [-9.8, 49],
      [-9.8, 41.5],
      [-22.6, 41.1],
      [-21.6, 37],
      [-21.6, 30.2],
      [-23.2, 28.8],
      [-22.7, 24.5],
      [-21.5, 21.9],
      [-20.3, 19.3],
      [-20.4, 14.9],
      [-29.5, 14.7],
      [-30.2, 13.9],
      [-32.1, 9.4],
      [-32.4, 7.9],
      [-31.2, 5.6],
      [-28.4, 3.2],
      [-25.1, 1.4],
      [-21.1, -0.1],
      [-18.3, -0.6],
      [-17, -0.6],
      [-17, -4.4],
      [-18, -8.9],
    ],
  ]) {
    const [x, z] = point(...start)
    const p = landing([], { x, z, streetView: { entry: true, yaw: 0, pitch: 0 } }, sample)
    assert.ok(p)
    walk(p, route)
  }
})
