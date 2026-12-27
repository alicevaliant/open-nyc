import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { TILE } from '../src/geo.js'
import { buildLayers, decode, features } from '../src/tiles.js'
import { times } from '../src/times.js'
import { stride } from '../src/walk.js'

const batch = times()
const { position, index, detail, tint } = batch
const tile = readFileSync(new URL('../public/harbor/14-4824-6157.gz', import.meta.url))
const buildings = [...features(decode(gunzipSync(tile)).building)]
const unit = TILE / 4096

test('Times Square fits one finite opaque batch with luminous artwork', () => {
  assert.ok(index.length > 0 && index.length < 20000 * 3)
  assert.equal(index.length % 3, 0)
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every((v, i) => Number.isFinite(v) && (i % 3 !== 2 || v === 0 || v === 9)))
  for (let i = 0; i < position.length; i += 3) {
    if (position[i + 1] < 5.55) {
      assert.ok(position[i] > 1574 && position[i] < 1615)
      assert.ok(position[i + 2] > -5050 && position[i + 2] < -4980)
    }
  }
})

test('Uptown, downtown and both sides have lit screens flush to bundled OFM walls', () => {
  for (const [id, x0, y0] of [
    [2586192492, 3591, 1099],
    [1092857440, 3227, 1886],
    [2586461490, 3372, 1481],
    [2590643450, 3462, 1461],
  ]) {
    const shell = buildings.find((f) => f.id === id)
    assert.ok(!shell.properties.hide_3d)
    const start = (p) => p.x === x0 && p.y === y0
    const ring = shell.loadGeometry().find((points) => points.some(start))
    const { x, y } = ring[ring.findIndex(start) + 1]
    const dx = x0 - x,
      dz = y0 - y,
      length = Math.hypot(dx, dz)
    let count = 0,
      min = Infinity,
      max = -Infinity
    for (let i = 0; i < position.length; i += 3) {
      if (detail[i + 2] !== 9 || position[i + 1] > shell.properties.render_height) continue
      const a = position[i] - x * unit,
        b = position[i + 2] - (y - 12288) * unit
      const u = (a * dx + b * dz) / length,
        d = (b * dx - a * dz) / length
      if (u < 0 || u > length * unit || d < 0.7 || d > 1) continue
      min = Math.min(min, u)
      max = Math.max(max, u)
      count++
    }
    assert.ok(count > 100 && max - min > 0.9 * length * unit, `screen on ${id}`)
  }
})

test('Only the ticket booth ring is omitted; both lanes climb 27 risers to the back rail', () => {
  const booth = buildings.find((f) => f.id === 2586192400)
  const building = { length: 1, feature: () => booth }
  const layers = buildLayers({ building }, 4824, 6157, () => null)
  assert.equal(
    layers.reduce((n, layer) => n + layer.buildings.length / 5, 0),
    2,
  )
  const [r2, r1, l1, l2] = booth.loadGeometry().find(([p]) => p.x === 3557 && p.y === 1159)
  const query = walkSurface('times', batch)
  const shells = layers.map((layer) => indexSurface(layer.position, layer.index))
  const ground = (x, z) =>
    query(
      x,
      z,
      shells.reduce((h, sample) => sample(x, z, h), -1.05),
    )
  for (const t of [0.17, 0.71]) {
    const lerp = (a, b) => (a + t * (b - a)) * unit
    const x = lerp(l1.x, r1.x),
      z = lerp(l1.y, r1.y) - 3 * TILE
    const yaw = Math.atan2(lerp(l2.x, r2.x) - x, z + 3 * TILE - lerp(l2.y, r2.y))
    const p = { x: x - 3 * Math.sin(yaw), z: z + 3 * Math.cos(yaw), yaw }
    const start = ground(p.x, p.z) + 1.68
    p.y = start
    let last = p.y,
      steps = 0
    for (let i = 0; i < 80; i++) {
      stride(p, ground, 1, 0, 0.3)
      if (p.y > last + 0.1) steps++
      last = p.y
    }
    assert.equal(steps, 27)
    assert.ok(Math.abs(p.y - start - 4.9) < 0.01)
  }
})
