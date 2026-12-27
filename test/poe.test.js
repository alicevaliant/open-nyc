import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { poe } from '../src/poe.js'
import { buildLayers, decode } from '../src/tiles.js'
import { shellFor } from '../src/inventory.js'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { rad } from '../src/geo.js'

const batch = poe()
const query = walkSurface('poe', batch)
const tile = [4828, 4829].flatMap((tx) => {
  const url = new URL(`../public/harbor/14-${tx}-6150.gz`, import.meta.url)
  const layers = decode(gunzipSync(readFileSync(url)))
  return buildLayers(layers, tx, 6150, () => null, undefined, undefined, {
    replacement: shellFor(`${tx},6150`),
  }).map((b) => indexSurface(b.position, b.index))
})
const base = (x, z) => tile.reduce((h, Q) => Q(x, z, h), -2)
const sample = (x, z) => query(x, z, base(x, z))
const roof = indexSurface(batch.position, batch.index)
function at(u, v) {
  const s = Math.sin(32 * rad),
    c = Math.cos(32 * rad)
  return [9247.42 + c * u - s * v, -16894.46 + s * u + c * v]
}
function follow(points) {
  const [x, z] = at(...points[0])
  const p = { x, z, y: sample(x, z) + 1.68 }
  for (const next of points.slice(1)) {
    const [x, z] = at(...next),
      d = Math.hypot(x - p.x, z - p.z)
    p.yaw = Math.atan2(x - p.x, p.z - z)
    for (let i = 0; i < d; i++) stride(p, sample, 1, 0, Math.min(1, d - i))
    assert.ok(
      Math.hypot(p.x - x, p.z - z) < 0.01,
      `Could not reach ${next}: ${JSON.stringify(p)} expected ${x} ${z}`,
    )
  }
  return p.y - 1.68
}

test('Poe Park sits inside the block, without either buffered cottage shell or generic gallery', () => {
  const { position, tint, detail, index } = batch
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 28000)
  for (const i of index) assert.ok(i * 3 + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(Math.hypot(x - 9220, z + 16822) < 115 && y >= -2 && y < 19)
    assert.ok(base(x, z) < 1)
  }
  assert.ok(roof(...at(5, 2.7)) > 5.4)
  assert.ok(roof(...at(3, 50)) > 5.6)
  assert.ok(roof(...at(23.6, 135.2)) > 6.8)
  assert.ok(roof(...at(23, 72)) > 2.9)
  assert.ok(sample(...at(3, 50)) > 1)
  assert.ok(sample(...at(5, 2.7)) > 1)
})
test('Enter Poe Park from Grand Concourse, pass the garden gate and climb to the cottage porch', () => {
  const target = {
    x: 9245.355,
    z: -16875.115,
    streetView: { entry: true, yaw: 23 * rad, pitch: -6 * rad },
  }
  const p = landing([], target, sample)
  assert.equal(p.x, target.x)
  assert.equal(p.z, target.z)
  const h = follow([
    [-8.5, 32.8],
    [4.7, 32.6],
    [4.7, 29],
    [8.5, 17.5],
    [8.5, 6.4],
  ])
  assert.ok(Math.abs(h - 0.13) < 0.01)
})
test('Reach the foot of the slide through the opening by the visitor center', () => {
  const h = follow([
    [11, 76],
    [17, 77],
    [20, 77],
    [20.5, 82.8],
    [23, 82.8],
  ])
  assert.ok(Math.abs(h + 0.764) < 0.01)
})
test('Walk past the play yard and climb the bandstand; return along the curved ramp', () => {
  const h = follow([
    [4.7, 32.6],
    [8, 46],
    [8.9, 70],
    [10.2, 75],
    [10, 77],
    [11.36, 81],
    [7.6, 89],
    [7.2, 104],
    [10, 113],
    [23.6, 113.5],
    [23.6, 118],
    [23.6, 135.2],
  ])
  assert.ok(Math.abs(h - 0.67) < 0.01)
  const target = {
    x: 9204.903,
    z: -16781.884,
    streetView: { entry: true, yaw: 212 * rad, pitch: -9 * rad },
  }
  const p = landing([], target, sample)
  assert.equal(p.x, target.x)
  assert.equal(p.z, target.z)
  const point = (r, a) => [23.6 + Math.cos(a) * r, 135.2 + Math.sin(a) * r]
  const start = -Math.PI / 2 + 0.61
  const down = follow([
    [23.6, 135.2],
    point(5.3, start + 0.13),
    ...Array.from({ length: 39 }, (_, i) => point(5.3, start + ((i + 2) * 5.15) / 40)),
    point(5.3, start + 5.4),
  ])
  assert.ok(Math.abs(down + 0.775) < 0.02)
})
