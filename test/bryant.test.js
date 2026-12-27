import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { bryant } from '../src/bryant.js'
import { buildTile } from '../src/tiles.js'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { rad } from '../src/geo.js'

const batch = bryant()
const query = walkSurface('bryant', batch)
const load = (path) => gunzipSync(readFileSync(new URL('../public/' + path, import.meta.url)))
const tile = buildTile(load('harbor/14-4824-6157.gz'), 4824, 6157).map((b) =>
  indexSurface(b.position, b.index),
)
const base = (x, z) => tile.reduce((h, Q) => Q(x, z, h), -2)
const sample = (x, z) => query(x, z, base(x, z))

test('Bryant fixtures stay off existing buildings and tree trunks', () => {
  const { index, position, tint, detail } = batch
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(index.length / 3 < 25000)
  for (const i of index) assert.ok(i * 3 + 2 < position.length)
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(Math.hypot(x - 1718, z + 4431) < 108 && y >= -2 && y < 6)
    assert.ok(base(x, z) < 1)
  }
  const solid = indexSurface(position, index)
  const trees = Object.values(JSON.parse(load('records/southern-trees.gz'))).flat()
  for (const [x, , z] of trees)
    if (Math.hypot(x - 1718, z + 4431) < 110) {
      for (const [u, v] of [
        [0, 0],
        [0.4, 0],
        [-0.4, 0],
        [0, 0.4],
        [0, -0.4],
      ])
        assert.ok(solid(x + u, z + v) < -0.4)
    }
})

test('Reach the lawn from Sixth Avenue past the fountain, and climb the Upper Terrace', () => {
  const entry = {
    x: 1658.691,
    z: -4456.904,
    streetView: { entry: true, yaw: 100 * rad, pitch: 3 * rad },
  }
  const p = landing([], entry, sample)
  assert.equal(p.x, entry.x)
  assert.equal(p.z, entry.z)
  p.yaw = 119.06 * rad
  for (let i = 0; i < 22; i++) stride(p, sample, -1, 0, 1)
  assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) > 21.9)
  for (let i = 0; i < 141; i++) stride(p, sample, 1, 0, 1)
  assert.ok(p.y > 1.8 && Math.hypot(p.x - entry.x, p.z - entry.z) > 118.9)
  assert.ok(sample(1671.9, -4457) > 0)
})
