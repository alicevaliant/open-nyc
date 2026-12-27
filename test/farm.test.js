import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { buildTile } from '../src/tiles.js'
import { indexSurface } from '../src/surfaces.js'
import { walkSurface } from '../src/blocks.js'
import { rad } from '../src/geo.js'
import { landing, stride } from '../src/walk.js'
import { farm } from '../src/farm.js'

const batch = farm()
const park = walkSurface('farm', batch)
const tile = gunzipSync(readFileSync(new URL('../public/harbor/14-4827-6154.gz', import.meta.url)))
const base = buildTile(tile, 4827, 6154).map((b) => indexSurface(b.position, b.index))
const sample = (x, z) =>
  park(
    x,
    z,
    base.reduce((h, q) => q(x, z, h), -2),
  )

test('Harlem River Park fits between the highway and the water without replacing bridges', () => {
  const { position, index, tint, detail } = batch
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(index.length / 3 < 28000)
  assert.ok(index.every((i) => i * 3 + 2 < position.length))
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(x > 5853 && x < 5907 && z > -11112 && z < -10809 && y >= -2 && y < 12)
    // The tile's mid layer carries Harlem River Drive and the raised approaches.
    assert.ok(base[2](x, z) < -1)
  }
})

function walk(p, points) {
  for (const [x, z] of points) {
    const dx = x - p.x,
      dz = z - p.z,
      d = Math.hypot(dx, dz)
    p.yaw = Math.atan2(dx, -dz)
    const steps = Math.ceil(d)
    for (let i = 0; i < steps; i++) stride(p, sample, 1, 0, d / steps)
    assert.ok(Math.hypot(x - p.x, z - p.z) < 0.01, `stopped at ${p.x}, ${p.z} before ${x}, ${z}`)
  }
}
function start(x, z) {
  return { x, z, y: sample(x, z) + 1.68 }
}

test('Walk the waterfront, follow the cycleway and cross each art plaza', () => {
  walk(start(5873, -10811), [
    [5890, -10933],
    [5899.5, -11037],
    [5903.8, -11110],
  ])
  walk(start(5856, -10811), [
    [5868.7, -10874],
    [5869.6, -10898],
    [5866, -10928],
    [5868, -10966],
    [5874.7, -11050],
    [5880, -11082],
    [5890.5, -11099],
    [5892.1, -11110],
  ])
  for (const [x, z, edge] of [
    [5868.8, -10875, 5882.5],
    [5870, -10991, 5895.7],
    [5890.6, -11100, 5903.5],
  ]) {
    const p = start(x, z)
    walk(p, [[edge, z]])
    // Keep a walker inside the rail, not out on the tile's y=0 river.
    stride(p, sample, 1, 0, 1.5)
    assert.ok(p.x < edge + 1)
  }
})

test('Land by the mural and cut through the spray to the cycleway', () => {
  const entry = { x: 5880, z: -10866, streetView: { entry: true, yaw: -22 * rad, pitch: 7 * rad } }
  const p = landing([], entry, sample)
  assert.equal(p.x, entry.x)
  assert.equal(p.z, entry.z)
  walk(p, [
    [5877, -10875],
    [5868.7, -10875],
  ])
})
