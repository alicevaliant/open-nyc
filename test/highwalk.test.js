import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { walkSurface } from '../src/blocks.js'
import { places } from '../src/geo.js'
import { highwalk, highwalkClearing } from '../src/highwalk.js'
import { indexSurface } from '../src/surfaces.js'
import { buildLayers, decode } from '../src/tiles.js'
import { landing, stride } from '../src/walk.js'

const data = gunzipSync(readFileSync(new URL('../public/harbor/14-4827-6152.gz', import.meta.url)))
const tile = buildLayers(decode(data), 4827, 6152, () => null).map(({ position, index }) =>
  indexSurface(position, index),
)
const batch = highwalk(),
  query = walkSurface('highwalk', batch),
  solid = indexSurface(batch.position, batch.index)
const base = (x, z) => tile.reduce((h, g) => g(x, z, h), -2)
const sample = (x, z) => query(x, z, base(x, z))
const yaw = Math.atan2(45.71, 372.94),
  c = Math.cos(yaw),
  s = Math.sin(yaw)
const at = (u, v = 0) => [6115.91 + c * u - s * v, -14314.67 + s * u + c * v]

test('High Bridge starts on a clear brick promenade above open water', () => {
  const site = places.find((p) => p.walk === 'highwalk')
  const p = landing([], site, sample)
  assert.equal(p.x, site.x)
  assert.equal(p.z, site.z)
  assert.ok(Math.abs(p.y - 22.68) < 0.01)
  for (let d = 0; d < 14; d += 0.125)
    assert.ok(solid(p.x + d * Math.sin(p.yaw), p.z - d * Math.cos(p.yaw)) < p.y - d * Math.tan(p.pitch))
  for (let u = 50; u < 140; u += 2) assert.equal(base(...at(u)), 0)
  for (const v of [-1.35, 0, 1.35]) {
    for (let u = -18; u < 375; u += 0.25) {
      const [x, z] = at(u, v)
      assert.ok(Math.abs(solid(x, z) - sample(x, z)) < 0.01, `obstruction on span near ${u},${v}`)
    }
  }
  for (const side of [-1, 1]) {
    const walker = { ...p, yaw: p.yaw + (side * Math.PI) / 2 }
    for (let i = 0; i < 10; i++) stride(walker, sample, 1, 0, 1.5)
    assert.ok(Math.hypot(walker.x - p.x, walker.z - p.z) < 3.5)
    assert.ok(Math.abs(walker.y - p.y) < 0.05)
  }
  for (const u of [-23, 6, 110, 348, 372]) assert.ok(highwalkClearing(...at(u)))
  for (const u of [-30, 405]) {
    assert.ok(!highwalkClearing(...at(u)))
    assert.ok(base(...at(u)) > 4)
    assert.equal(sample(...at(u)), base(...at(u)))
  }
})

test('Both park paths connect through the stair return, span and descending Bronx approach', () => {
  const route = [
    [-31, 5.5],
    [-24.72, 5.5],
    [-24.72, 1.55],
    [-22.5, 1.55],
    [-22.5, 14.4],
    [-19.5, 14.4],
    [-19.5, 0],
    [375, 0],
    [390, -0.25],
  ]
  for (const [u, v] of [route[0], route.at(-1)]) assert.ok(Math.abs(sample(...at(u, v)) + 0.9) < 0.01)
  for (const path of [route, route.toReversed()]) {
    const [x, z] = at(...path[0]),
      p = { x, z, y: sample(x, z) + 1.68 }
    for (const pt of path.slice(1)) {
      const [X, Z] = at(...pt),
        length = Math.hypot(X - p.x, Z - p.z)
      p.yaw = Math.atan2(X - p.x, p.z - Z)
      for (let i = 0; i < length; i += 0.3) stride(p, sample, 1, 0, Math.min(0.3, length - i))
      assert.ok(Math.hypot(X - p.x, Z - p.z) < 0.01, `blocked going to ${pt} at ${p.x} ${p.z}`)
    }
  }
})

test('Piers miss mapped carriageways and keep the model within the site budget', () => {
  const { position, index, walkIndex, tint, detail } = batch
  assert.equal(position.length, tint.length)
  assert.equal(detail.length, position.length)
  assert.ok(index.length / 3 < 30000 && walkIndex.length < index.length)
  assert.ok(detail.some((v, i) => i % 3 === 2 && v === 9))
  for (const id of index) assert.ok(id * 3 + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const [x, h, z] = position.subarray(i, i + 3),
      u = (x - 6115.91) * c + (z + 14314.67) * s
    assert.ok(h >= -2 && h < 26 && u >= -25.01 && u < 375.1)
    if (u > -18 && u < 344 && h < 3.6) {
      const y = base(x, z)
      assert.ok(y === 0 || y < -1, `overlap near ${u}`)
    }
  }
})
