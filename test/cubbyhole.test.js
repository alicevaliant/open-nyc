import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { walkSurface } from '../src/blocks.js'
import { cubbyhole } from '../src/cubbyhole.js'
import { modeledFront } from '../src/front-masks.js'
import { TILE } from '../src/geo.js'
import { layout } from '../src/road-layout.js'
import { indexSurface } from '../src/surfaces.js'
import { Batch, buildLayers, decode, features } from '../src/tiles.js'

const tile = (tx) =>
  decode(gunzipSync(readFileSync(new URL(`../public/harbor/14-${tx}-6158.gz`, import.meta.url))))
const east = tile(4824)
const s = TILE / 4096,
  x = 22 * s,
  z = (2371 - 8192) * s,
  length = Math.hypot(15, 2),
  u = 2 / length,
  v = 15 / length
const m = new Batch()
cubbyhole(m)
const model = m.pack()

test('only the two Cubbyhole street walls lose generic trim on both tile copies', () => {
  for (const [layers, offset, id] of [
    [east, 0, 35566600],
    [tile(4823), 4096, 2496655010],
  ]) {
    const f = [...features(layers.building)].find((f) => f.id === id)
    assert.equal(f.properties.render_height, 16)
    const ring = f.loadGeometry().find((r) => r[0].x - offset === 37 && r[0].y === 2369)
    const points = ring.map((p) => [p.x - offset, p.y])
    assert.deepEqual(points, [
      [37, 2369],
      [22, 2371],
      [22, 2343],
      [37, 2343],
      [37, 2369],
    ])
    for (let i = 0; i < 4; i++) {
      const [a, b] = points[i],
        [A, B] = points[i + 1]
      assert.equal(modeledFront(((a + A) * s) / 2, ((b + B) / 2 - 8192) * s), i < 2)
    }
  }
  assert.equal(modeledFront(44 * s, (2368.5 - 8192) * s), false)
})

test('Cubbyhole stays below the roofline and lights the awning, door and both return windows', () => {
  const { position, detail, index } = model
  assert.ok(index.length / 3 < 5500)
  assert.ok(index.every((i) => i * 3 < position.length))
  const lights = new Set()
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - x,
      dz = position[i + 2] - z,
      h = position[i + 1] + 0.68,
      across = dx * v - dz * u,
      out = dx * u + dz * v
    assert.ok(h >= -0.081 && h <= 16.68)
    assert.ok(
      (across >= -0.25 && across <= length * s + 0.001 && out >= -0.014 && out <= 1.36) ||
        (dz >= -28 * s - 0.001 && dz <= 0.23 && dx <= 0.014 && dx >= -1.09),
    )
    if (out > 0.4 || dx < -0.4) assert.ok(h > 2.5, 'clear the sidewalk')
    if (detail[i + 2] === 9.25 && across > 0.68 && across < 1.5 && h < 2.1) lights.add('door glass')
    if (detail[i + 2] !== 9 || h > 3) continue
    if (out > 1.3) lights.add('awning')
    if (dx < 0 && h < 2.25) lights.add(dz < -2 ? 'open' : 'neon')
  }
  assert.deepEqual(lights, new Set(['awning', 'door glass', 'open', 'neon']))
})

test('the West 4th path and the entrance approach stay level beneath the projections', () => {
  const [{ roads }, near] = buildLayers(east, 4824, 6158, () => null)
  const { paving } = layout([roads], { x, z })
  const surfaces = [near, paving].map((m) => indexSurface(m.position, m.index))
  surfaces.push(walkSurface('cubbyhole', model))
  const height = (X, Z) => Math.max(...surfaces.map((sample) => sample(X, Z)))
  const front = (a, d) => height(x + a * v + d * u, z - a * u + d * v)
  for (const d of [0.6, 1.2, 2.1]) {
    for (let a = 0; a < 6.8; a += 0.25)
      assert.ok(Math.abs(front(a, d) + 0.68) < 0.01, `West 12th at ${a}, ${d}: ${front(a, d)}`)
    for (let a = 0; a < 12.6; a += 0.25)
      assert.ok(
        Math.abs(height(x - d, z - a) + 0.68) < 0.01,
        `West 4th at ${a}, ${d}: ${height(x - d, z - a)}`,
      )
  }
  assert.ok(Math.abs(front(1.1, 0.3) + 0.576) < 0.01, 'entry threshold')
})
