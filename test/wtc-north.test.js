import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { walkSurface } from '../src/blocks.js'
import { TILE } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import { decode, features } from '../src/tiles.js'
import { stride } from '../src/walk.js'
import { oneWTC, pac } from '../src/wtc-north.js'

const hall = pac(),
  tower = oneWTC()
const file = new URL('../public/harbor/14-4823-6160.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(file)))
function ring(id) {
  const f = [...features(building)].find((f) => f.id === id)
  return f.loadGeometry()[0].map(({ x, y }) => [(x / f.extent - 1) * TILE, (y / f.extent) * TILE])
}

test('northern campus is two bounded batches with solid triangles and luminous detail', () => {
  assert.ok(hall.index.length + tower.index.length <= 18000 * 3)
  for (const { position, index, detail, tint } of [hall, tower]) {
    assert.equal(index.length % 3, 0)
    assert.equal(position.length, detail.length)
    assert.equal(position.length, tint.length)
    assert.ok(position.every(Number.isFinite))
    assert.ok(detail.every(Number.isFinite))
    assert.ok(detail.some((n, i) => i % 3 === 2 && n === 9 && position[i - 1] > 8))
    for (let i = 0; i < index.length; i += 3) {
      const a = 3 * index[i],
        b = 3 * index[i + 1],
        c = 3 * index[i + 2]
      const area = (j, k) =>
        (position[b + j] - position[a + j]) * (position[c + k] - position[a + k]) -
        (position[c + j] - position[a + j]) * (position[b + k] - position[a + k])
      assert.ok(Math.hypot(area(0, 1), area(1, 2), area(2, 0)) > 1e-5)
    }
  }
})

test('the luminous shell follows all four corners of the rotated PAC footprint', () => {
  const roof = indexSurface(hall.position, hall.index)
  const corners = ring(11244995842).slice(0, 4)
  const x0 = corners.reduce((n, [x]) => n + x / 4, 0),
    z0 = corners.reduce((n, [, z]) => n + z / 4, 0)
  for (const [x, z] of corners) {
    const height = (scale) => roof(x0 + (x - x0) * scale, z0 + (z - z0) * scale)
    assert.ok(height(0.98) > 41)
    assert.ok(height(1.02) < 1)
    assert.ok(
      hall.detail.some(
        (n, i) =>
          i % 3 === 2 &&
          n === 9 &&
          hall.position[i - 1] > 41 &&
          Math.hypot(hall.position[i - 2] - x, hall.position[i] - z) < 0.3,
      ),
    )
  }
})

test('the Fulton approach climbs all 34 risers under the soffit and returns to the apron', () => {
  const surface = walkSurface('pac', hall)
  const p = { x: -730.384, z: 168.05, y: 1.015, yaw: (29.2 * Math.PI) / 180 }
  const heights = new Set()
  for (let i = 0; i < 50; i++) {
    stride(p, surface, 1, 0, 0.3)
    heights.add(p.y.toFixed(3))
  }
  assert.equal(heights.size, 35)
  assert.ok(Math.abs(p.y - 7.4) < 0.01)
  for (let i = 0; i < 50; i++) stride(p, surface, -1, 0, 0.3)
  assert.ok(Math.abs(p.y - 1.015) < 0.01)
})

test('all four One WTC entrances project canopies outside the retained pedestal', () => {
  const corners = ring(15800245322),
    roof = indexSurface(tower.position, tower.index)
  for (let i = 0; i < 4; i++) {
    const [x, z] = corners[i],
      [X, Z] = corners[i + 1],
      length = Math.hypot(X - x, Z - z)
    const height = (d) =>
      roof((x + X) / 2 + (d * (Z - z)) / length, (z + Z) / 2 - (d * (X - x)) / length)
    assert.ok(height(2) > 3.5 && height(2) < 4.1)
    assert.ok(height(5) < 0)
  }
  assert.ok(tower.detail.some((n, i) => i % 3 === 2 && n === 9 && tower.position[i - 1] === 541))
})
