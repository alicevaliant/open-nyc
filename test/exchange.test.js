import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { exchange } from '../src/exchange.js'
import { walkSurface } from '../src/blocks.js'
import { indexSurface } from '../src/surfaces.js'
import { buildTile } from '../src/tiles.js'
import { landing, stride } from '../src/walk.js'
import { rad } from '../src/geo.js'

const mesh = exchange()
const walk = walkSurface('exchange', mesh)
const yaw = -64.84 * rad
const cos = Math.cos(yaw),
  sin = Math.sin(yaw)
const x = -600.301,
  z = 790.593
const point = (u, d) => [x + u * cos - d * sin, z + u * sin + d * cos]

test('18 Broad Street packs a finite, bounded overlay with luminous detail', () => {
  const { position, index, detail, tint, buildings } = mesh
  assert.equal(buildings.length, 0)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  assert.equal(detail.length, position.length)
  assert.equal(tint.length, position.length)
  assert.equal(index.length % 3, 0)
  assert.ok(index.length < 18000 * 3)
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.ok(detail.some((v, i) => i % 3 === 2 && v === 9 && position[i - 1] > 25))
})

test('Six shafts stand free of the glazing, above an unobstructed sidewalk', () => {
  // Only the shafts span the full middle storeys out past the gallery rail.
  const shafts = new Set()
  const { position: p, index } = mesh
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i],
      b = 3 * index[i + 1],
      c = 3 * index[i + 2]
    const heights = [p[a + 1], p[b + 1], p[c + 1]]
    if (Math.min(...heights) > 11 || Math.max(...heights) < 22) continue
    const u = p[a] - x,
      v = p[a + 2] - z,
      across = u * cos + v * sin
    if (v * cos - u * sin > 1.8 && Math.abs(across) < 14) shafts.add(Math.floor(across / 4.54))
  }
  assert.deepEqual(
    [...shafts].sort((a, b) => a - b),
    [-3, -2, -1, 0, 1, 2],
  )
  for (let u = -23; u < 17; u++) assert.ok(Math.abs(walk(...point(u, 3.3)) + 0.68) < 0.001)
})

test('Walk from the opposite footway across the tiled plaza and up the central steps', () => {
  const data = gunzipSync(readFileSync(new URL('../public/harbor/14-4823-6160.gz', import.meta.url)))
  const parts = buildTile(data, 4823, 6160).map(({ position, index }) => indexSurface(position, index))
  function surface(x, z) {
    return walk(x, z, Math.max(...parts.map((h) => h(x, z))))
  }
  assert.ok(surface(...point(0, -0.1)) > 40)
  const visitor = landing(
    [],
    { x: -575.95, z: 802.03, streetView: { entry: true, yaw, pitch: -25.5 * rad } },
    surface,
  )
  assert.ok(visitor)
  for (let i = 0; i < 110; i++) stride(visitor, surface, 1, 0, 0.25)
  assert.ok(Math.abs(visitor.y - (1.68 - 0.68 + 0.51)) < 0.001)
  const distance = Math.hypot(visitor.x - x, visitor.z - z)
  assert.ok(distance > 0.7 && distance < 1.35)
})
