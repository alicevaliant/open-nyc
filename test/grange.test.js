import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { grange, inGrange } from '../src/grange.js'
import plan from '../src/grange.json' with { type: 'json' }
import { buildLayers, decode } from '../src/tiles.js'
import { shellFor } from '../src/inventory.js'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { places } from '../src/geo.js'

const batch = grange()
const query = walkSurface('grange', batch)
const tiles = [6153, 6154].flatMap((y) => {
  const data = gunzipSync(readFileSync(new URL(`../public/harbor/14-4826-${y}.gz`, import.meta.url)))
  return buildLayers(decode(data), 4826, y, () => null, undefined, undefined, {
    replacement: shellFor(`4826,${y}`),
  }).map((b) => indexSurface(b.position, b.index))
})
const base = (x, z) => tiles.reduce((h, q) => q(x, z, h), -2)
const sample = (x, z) => query(x, z, base(x, z))
const point = ([u, v]) => [
  4775.78 + 0.874619707 * u - 0.48480962 * v,
  -11964.8 + 0.48480962 * u + 0.874619707 * v,
]

test('St Nicholas Park spans both harbor tiles; only Hamilton Grange loses its base shell', () => {
  const { position, tint, detail, index, walkIndex } = batch
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(index.length / 3 < 36000)
  assert.ok(walkIndex.length < index.length)
  for (const i of index) assert.ok(i * 3 + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i],
      y = position[i + 1],
      z = position[i + 2]
    assert.ok(x > 4380 && x < 4890 && z > -12020 && z < -10980 && y >= -2 && y < 32)
  }
  assert.ok(base(...point([0, 0])) < 0)
  assert.ok(base(...point([0, -53])) > 10)
  assert.ok(sample(...point([0, 0])) > 7)
  assert.ok(!inGrange(...point([0, -53])))
  for (const p of [
    [0, 0],
    [76, 320],
    [148, 951],
  ])
    assert.ok(inGrange(...point(p)))
})

function approach(p, target) {
  const [x, z] = point(target),
    d = Math.hypot(x - p.x, z - p.z)
  p.yaw = Math.atan2(x - p.x, p.z - z)
  for (let l = 0; l < d; l += 0.25) stride(p, sample, 1, 0, Math.min(0.25, d - l))
  assert.ok(Math.hypot(x - p.x, z - p.z) < 0.01, `blocked approaching ${target}`)
}

test('Walk the carriage drive and the front steps under the porch roof', () => {
  const entry = places.find((p) => p.walk === 'grange')
  const p = landing([], entry, sample)
  assert.equal(p.x, entry.x)
  assert.equal(p.z, entry.z)
  for (const point of [
    [-7.5, -20.1],
    [2.4, -16.3],
    [1.8, -13],
    [1, -8],
  ])
    approach(p, point)
  assert.ok(p.y > 3.5 && p.y < 3.6)
  stride(p, sample, 1, 0, 1.5)
  assert.ok(p.y < 3.6)
})

test('Upper ridge, hillside flights and lower walk connect without clipping furniture', () => {
  for (const trail of plan.trails) {
    for (const line of [trail, trail.toReversed()]) {
      const [x, z] = point(line[0]),
        p = { x, z, y: sample(x, z) + 1.68 }
      for (const goal of line.slice(1)) approach(p, goal)
    }
  }
  assert.ok(sample(...point([18.7, 53])) - sample(...point([60, 0])) > 5)
  assert.ok(sample(...point([74, 320])) > 9)
})
