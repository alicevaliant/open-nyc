import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { heisser } from '../src/heisser.js'
import { buildTile } from '../src/tiles.js'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { layout } from '../src/road-layout.js'
import { landing, stride } from '../src/walk.js'
import { rad } from '../src/geo.js'

const site = heisser()
const query = walkSurface('heisser', site)
const entry = {
  x: 7253.22,
  z: 1702.843,
  streetView: { entry: true, yaw: 18 * rad, pitch: -4 * rad },
}
const data = readFileSync(new URL('../public/harbor/14-4827-6160.gz', import.meta.url))
const tile = buildTile(gunzipSync(data), 4827, 6160)
const { paving } = layout([tile[0].roads], entry)
const ground = [...tile, paving].map((b) => indexSurface(b.position, b.index))
const base = (x, z) => ground.reduce((h, f) => f(x, z, h), -2)
const sample = (x, z) => query(x, z, base(x, z))

test('Heisser stays on the island and below its triangle budget', () => {
  const { index, position, tint, detail } = site
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(index.length / 3 < 28000)
  for (const i of index) assert.ok(i * 3 + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(Math.hypot(x - 7255.51, z - 1694.74) < 19 && y >= -2 && y < 9)
    assert.ok(base(x, z) < 0)
  }
  const solid = indexSurface(position, index)
  assert.ok(solid(7255.51, 1694.74) > 3.5) // bronze, not just the plinth
  assert.ok(sample(7255.51, 1694.74) > 1)
  // The Bleecker and Knickerbocker traffic lanes remain untouched.
  assert.equal(solid(7263.233, 1708.895), -Infinity)
  assert.equal(solid(7247.427, 1707.86), -Infinity)
})

function approach(p, x, z) {
  const length = Math.hypot(x - p.x, z - p.z),
    steps = Math.ceil(length)
  p.yaw = Math.atan2(x - p.x, p.z - z)
  for (let i = 0; i < steps; i++) stride(p, sample, 1, 0, length / steps)
}

test('Walk all three sides from the memorial view past both benches', () => {
  const p = landing([], entry, sample)
  assert.equal(p.x, entry.x)
  assert.equal(p.z, entry.z)
  for (const [x, z] of [
    [7257.093, 1705.229],
    [7265.508, 1693.382],
    [7269.766, 1687.996],
    [7240.832, 1692.275],
    [7242.611, 1694.134],
    [7247.447, 1697.818],
    [entry.x, entry.z],
  ]) {
    approach(p, x, z)
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.01)
    assert.ok(p.y > 0.94 && p.y < 1.08)
  }
})

test('Enter and leave at the Bleecker and Knickerbocker curbs', () => {
  const p = landing([], entry, sample)
  for (const [x, z, roadX, roadZ] of [
    [7257.093, 1705.229, 7263.233, 1708.895],
    [7251.419, 1701.381, 7247.427, 1707.86],
  ]) {
    approach(p, x, z)
    approach(p, roadX, roadZ)
    assert.ok(Math.hypot(p.x - roadX, p.z - roadZ) < 0.01 && p.y < 0.9)
    approach(p, x, z)
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.01 && p.y > 0.94)
  }
})

test('Walk through the iron enclosure, but not through the seats or memorial', () => {
  for (const [x, z] of [
    [7248.805, 1697.14],
    [7261.05, 1696.157],
  ])
    assert.ok(sample(x, z) > -0.26)
  assert.ok(indexSurface(site.position, site.index)(7252.919, 1698.946) > 0.5)
  assert.ok(Math.abs(sample(7252.919, 1698.946) + 0.66) < 0.01)
  const p = landing([], entry, sample)
  approach(p, 7251.419, 1701.381)
  approach(p, 7255.51, 1694.74)
  const distance = Math.hypot(p.x - 7255.51, p.z - 1694.74)
  assert.ok(distance < 4.94 && distance > 1) // inside the bed, still outside the plinth
})
