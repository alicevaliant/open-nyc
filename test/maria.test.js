import assert from 'node:assert/strict'
import test from 'node:test'
import { rad } from '../src/geo.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { maria } from '../src/maria.js'
import map from '../src/maria.json' with { type: 'json' }
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { buildTile } from '../src/tiles.js'
import { landing, stride } from '../src/walk.js'

const batch = maria()
const sample = walkSurface('maria', batch)
const tile = buildTile(
  gunzipSync(readFileSync(new URL('../public/harbor/14-4827-6160.gz', import.meta.url))),
  4827,
  6160,
).map((b) => indexSurface(b.position, b.index))
const base = (x, z) => tile.reduce((h, q) => q(x, z, h), -2)
const surface = (x, z) => sample(x, z, base(x, z))

test('Maria Hernandez fits between the four streets and retains its park house shell', () => {
  const { position, detail, tint, index } = batch
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(index.length / 3 < 28000)
  assert.ok(index.every((i) => 3 * i + 2 < position.length))
  // Corner sidewalk centerlines are at ±72 and ±102 m in street axes;
  // the nearest carriageway edges start beyond ±74 and ±104 m.
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 6753,
      z = position[i + 2] - 1200
    assert.ok(Math.abs(0.8 * x + 0.6 * z) < 74 && Math.abs(0.8 * z - 0.6 * x) < 104)
    assert.ok(position[i + 1] >= -1 && position[i + 1] < 20)
  }
  const roof = indexSurface(position, index)
  assert.equal(base(6738.5, 1220.5), 5)
  assert.ok(roof(6738.5, 1220.5) > 6)
  assert.equal(surface(6738.5, 1220.5), 5)
})

test('Enter opposite the flagstaff and walk over the plaza inlay', () => {
  const entry = { x: 6761.8, z: 1189.3, streetView: { entry: true, yaw: 216.87 * rad, pitch: 5 * rad } }
  const p = landing([], entry, surface)
  assert.equal(p.x, entry.x)
  assert.equal(p.z, entry.z)
  for (let i = 0; i < 15; i++) stride(p, surface, 1, 0, 1)
  assert.ok(Math.hypot(p.x - 6752.8, p.z - 1201.3) < 0.02)
})

test('All four corner walks reach the plaza; walk a lap around the park', () => {
  for (const path of [...map.spokes, map.loop]) {
    const [x, z] = path[0]
    const p = landing([], { x: x + 6753, z: z + 1200, streetView: { entry: true } }, surface)
    assert.ok(p)
    for (const [u, v] of path.slice(1)) {
      const dx = u + 6753 - p.x,
        dz = v + 1200 - p.z,
        dist = Math.hypot(dx, dz),
        steps = Math.ceil(dist)
      p.yaw = Math.atan2(dx, -dz)
      for (let i = 0; i < steps; i++) stride(p, surface, 1, 0, dist / steps)
      assert.ok(Math.hypot(p.x - u - 6753, p.z - v - 1200) < 0.02, `blocked near ${u},${v}`)
    }
  }
})

test('Walkable playing fields and splash pad; solid handball wall, fountain, lamp and flagstaff', () => {
  const walk = (x, z) => surface(x + 6753, z + 1200)
  for (const [x, z] of [
    [35, -55],
    [-12.82, -50.31],
    [16.42, 50.07],
    [-31.34, 41.23],
  ]) {
    const y = walk(x, z)
    assert.ok(y > -0.81 && y < -0.72)
  }
  for (const [x, z] of [
    [52.37, -1.79],
    [57.07, -64.39],
    [26.11, -1.51],
    [-8.58, 12.44],
  ])
    assert.ok(walk(x, z) > 0)
})
