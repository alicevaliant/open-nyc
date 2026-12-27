import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { little, littleClearing } from '../src/little.js'
import plan from '../src/little.json' with { type: 'json' }
import { buildLayers, decode } from '../src/tiles.js'
import { shellFor } from '../src/inventory.js'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { places, rad } from '../src/geo.js'

const data = gunzipSync(readFileSync(new URL('../public/harbor/14-4823-6158.gz', import.meta.url)))
const tile = buildLayers(decode(data), 4823, 6158, () => null, undefined, undefined, {
  replacement: shellFor('4823,6158'),
}).map((t) => indexSurface(t.position, t.index))
const batch = little(),
  query = walkSurface('little', batch),
  solid = indexSurface(batch.position, batch.index)
const base = (x, z) => tile.reduce((h, g) => g(x, z, h), -2)
const c = Math.cos(29 * rad),
  s = Math.sin(29 * rad)
const at = (u, v) => [-566 + c * u - s * v, -3123 + s * u + c * v]
const sample = (x, z) => query(x, z, base(x, z))

test('Pier 55 geometry only replaces the pier, gangways and four grouped kiosk and Amph shells', () => {
  const { position, tint, detail, index, walkIndex } = batch
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(index.length / 3 < 36000 && walkIndex.length < index.length)
  assert.ok(detail.some((v, i) => i % 3 === 2 && v === 9))
  for (const i of index) assert.ok(i * 3 + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i],
      y = position[i + 1],
      z = position[i + 2]
    assert.ok(x > -640 && x < -445 && z > -3200 && z < -3045 && y >= -2 && y < 30)
  }
  for (const point of [
    [0, 0],
    [25, -42],
    [35.8, -36.8],
    [40.7, -29.7],
    [-21, -17],
    [56, -72.8],
    [79, 17.3],
  ]) {
    const p = at(...point)
    assert.ok(littleClearing(...p))
    assert.equal(base(...p), 0)
    assert.ok(solid(...p) > 2)
  }
  for (const point of [
    [77, 0],
    [26, -67],
    [-57, 17],
    [68, 55],
    [146, -40],
    [121, 17.3],
    [89, -72.8],
  ]) {
    const p = at(...point)
    assert.ok(!littleClearing(...p))
    assert.equal(solid(...p), -Infinity)
    assert.equal(sample(...p), base(...p))
  }
})

test('South Bridge lands above the river with a clear approach to the promenade', () => {
  const site = places.find((p) => p.walk === 'little')
  const p = landing([], site, sample)
  assert.equal(p.x, site.x)
  assert.equal(p.z, site.z)
  assert.ok(Math.abs(p.y - 4.32) < 0.01)
  for (let d = 0; d < 45; d += 0.1)
    assert.ok(solid(p.x + d * Math.sin(p.yaw), p.z - d * Math.cos(p.yaw)) < p.y - d * Math.tan(p.pitch))
})

const spine = [[90, -72.8], [8.2, -72.8], ...plan.main, [117, 17.3]]
const aisle = [
  [-41, -17],
  [-17.7, -17.5],
]
function walk(line) {
  const [x, z] = at(...line[0]),
    p = { x, z, y: sample(x, z) + 1.68 }
  for (const [u, v] of line.slice(1)) {
    const [X, Z] = at(u, v),
      d = Math.hypot(X - p.x, Z - p.z)
    p.yaw = Math.atan2(X - p.x, p.z - Z)
    for (let i = 0; i < d; i += 0.25) stride(p, sample, 1, 0, Math.min(0.25, d - i))
    assert.ok(Math.hypot(X - p.x, Z - p.z) < 0.01, `blocked at ${u},${v}`)
  }
}

test('Cross both river bridges, climb the Amph and walk the overlooks in both directions', () => {
  for (const point of [spine[0], spine.at(-1)]) assert.ok(Math.abs(sample(...at(...point)) + 0.9) < 0.01)
  assert.ok(sample(...at(-45, 45)) > 17)
  assert.ok(sample(...at(-45, -45)) > 11)
  assert.ok(sample(...at(45.8, 33)) > 9)
  assert.ok(sample(...at(-18, -17)) - sample(...at(-41, -17)) > 3)
  for (const line of [spine, aisle, ...plan.trails]) {
    walk(line)
    walk(line.toReversed())
  }
})
