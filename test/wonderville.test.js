import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { decode, features } from '../src/tiles.js'
import { wonderville } from '../src/wonderville.js'

test('Wonderville fits its Broadway edge with a fenced patio, gate and low, shielded lighting', () => {
  const file = new URL('../public/harbor/14-4827-6161.gz', import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(file)))
  const venue = [...features(building)].find((f) => f.id === 2479162580)
  const corner = (v) => v.x === 1936 && v.y === 1174
  const ring = venue.loadGeometry().find((r) => r.some(corner))
  const i = ring.findIndex(corner)
  const a = ring[i],
    b = ring[i + 1],
    scale = TILE / venue.extent
  const length = a.dist(b) * scale
  const dx = ((a.x - b.x) * scale) / length,
    dz = ((a.y - b.y) * scale) / length
  const { position, index, detail, tint } = wonderville()
  assert.ok(index.length / 3 < 20000)
  assert.ok(index.every((v) => v * 3 < position.length))
  assert.equal(detail.length, position.length)
  assert.equal(tint.length, position.length)
  let bulbs = 0,
    fence = 0,
    plate = 0
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 3 * TILE - b.x * scale,
      z = position[i + 2] - TILE - b.y * scale
    const along = x * dx + z * dz,
      out = z * dx - x * dz,
      u = along - length / 2,
      h = position[i + 1] + 0.68
    assert.ok(along >= 0 && along <= length)
    assert.ok(out >= -0.03 && out <= 1.91)
    assert.ok(h >= -0.351 && h <= 6.1)
    if (detail[i + 2] === 9) {
      assert.ok(h < 3, 'no roofline neon')
      if (out > 0.8 && h > 2.8) bulbs++
    }
    if (out > 1.7) {
      assert.ok(h < 1.23 && (u < -0.18 || u > 1.3), 'clear gate opposite wooden door')
      fence++
    }
    if (h > 4.35 && tint[i] === 255) {
      assert.ok(u > -5.6 && u < -2.4 && h < 5.3)
      plate++
    }
  }
  assert.ok(fence > 1000 && bulbs > 70 && plate > 70)
})
