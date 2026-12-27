import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { grover } from '../src/grover.js'
import { buildTile } from '../src/tiles.js'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { landing, stride } from '../src/walk.js'
import { rad } from '../src/geo.js'

const batch = grover()
const tile = buildTile(
  gunzipSync(readFileSync(new URL('../public/harbor/14-4828-6160.gz', import.meta.url))),
  4828,
  6160,
).map((b) => indexSurface(b.position, b.index))
const base = (x, z) => tile.reduce((height, query) => query(x, z, height), -2)
const walk = walkSurface('grover', batch)
const sample = (x, z) => walk(x, z, base(x, z))
const stop = (u, v) => ({
  x: 7727.601 + 0.791657 * u - 0.610966 * v,
  z: 388.774 + 0.610966 * u + 0.791657 * v,
})
const start = (p) => {
  const camera = landing(
    [],
    { ...p, streetView: { entry: true, yaw: -56 * rad, pitch: -8 * rad } },
    sample,
  )
  assert.equal(camera?.x, p.x)
  assert.equal(camera.z, p.z)
  return camera
}
function follow(camera, ...route) {
  for (const point of route) {
    const { x, z } = stop(...point)
    camera.yaw = Math.atan2(x - camera.x, camera.z - z)
    const len = Math.hypot(x - camera.x, z - camera.z)
    for (let s = 0; s < len; s += 0.75) stride(camera, sample, 1, 0, Math.min(0.75, len - s))
    assert.ok(Math.hypot(x - camera.x, z - camera.z) < 0.01, `Obstructed at ${point}`)
  }
}

test('Grover Cleveland stays inside the budget and clads only the mapped park house', () => {
  const { position, index, detail, tint } = batch
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.equal(index.length % 3, 0)
  assert.ok(index.length / 3 < 28000)
  assert.ok(index.every((i) => 3 * i + 2 < position.length))
  assert.ok(detail.every(Number.isFinite))
  assert.ok(position.every(Number.isFinite))
  let cladding = false
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i],
      y = position[i + 1],
      z = position[i + 2]
    assert.ok(y >= -2 && y < 17 && Math.hypot(x - 7835, z - 305) < 155)
    if (base(x, z) > -0.6) {
      const u = 0.791657 * (x - 7727.601) + 0.610966 * (z - 388.774)
      const v = 0.791657 * (z - 388.774) - 0.610966 * (x - 7727.601)
      assert.ok(u > 57 && u < 68 && v > -120 && v < -95)
      if (y > 5) cladding = true
    }
  }
  assert.ok(cladding)
})

test('Reach the balloon view from Grandview and follow the promenade out to Stanhope', () => {
  const p = start(stop(49, -204))
  follow(p, [49, -184], [37, -183], [37, -173], [39, -165], [40, -147], [34, -132])
  const camera = start({ x: 7835.165, z: 305.048 })
  assert.ok(Math.hypot(camera.x - p.x, camera.z - p.z) < 0.01)
  follow(camera, [34, -146.5], [49, -146.5], [49, -58.5], [106, -59])
})

test('Climb into the balloon basket, cross both spans and descend the far steps', () => {
  const p = start(stop(24.8, -126))
  follow(p, [24.8, -129.5])
  assert.ok(Math.abs(p.y - 2.12) < 0.01)
  follow(p, [24.8, -141], [15.5, -141])
  assert.ok(Math.abs(p.y - 2.64) < 0.01)
  follow(p, [15.5, -136])
  assert.ok(p.y < 1)
})

test('Gates open onto the turf and basketball courts', () => {
  follow(start(stop(105, -59)), [82, -59], [82, -26], [43, -26])
  follow(start(stop(49, -124)), [41, -124], [41, -90.8], [11, -90.8], [11, -100])
})
