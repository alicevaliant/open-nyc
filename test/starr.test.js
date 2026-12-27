import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { decode, features } from '../src/tiles.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
import { starr } from '../src/starr.js'

const { position, index, tint, detail, buildings } = starr()
const scale = TILE / 4096
const load = (file) => gunzipSync(readFileSync(new URL(`../public/${file}.gz`, import.meta.url)))

test('Starr overlay leaves the street and both walking routes clear', () => {
  assert.equal(buildings.length, 0, 'selection stays with city shells')
  assert.ok(index.length / 3 <= 18000)
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  // From Cypress toward St Nicholas, following the tile centerline.
  const x0 = (3 * 4096 + 3362) * scale,
    z0 = 1403 * scale
  const length = Math.hypot(205, 263)
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - x0,
      z = position[i + 2] - z0
    const along = (263 * z - 205 * x) / length,
      side = (263 * x + 205 * z) / length
    assert.ok(along > 10 && along < 141)
    assert.ok(Math.abs(side) > 8.5 && Math.abs(side) < 36)
    assert.ok(position[i + 1] > -1 && position[i + 1] < 13)
  }
})

test('Facade backings meet actual tile edges at the matched city roof heights', () => {
  const { building } = decode(load('harbor/14-4827-6160'))
  const { cells } = footprintIndex(JSON.parse(load('records/districts')))
  const match = tileMatcher(cells, 4827, 6160)
  const walls = []
  for (const feature of features(building)) {
    for (const ring of feature.loadGeometry()) {
      if (!ring.some((p) => p.x >= 3155 && p.x <= 3408 && p.y >= 1436 && p.y <= 1635)) continue
      const height = match(feature, [ring])?.height ?? feature.properties.render_height
      for (let i = 1; i < ring.length; i++) walls.push([ring[i], ring[i - 1], height])
    }
  }
  const near = (i, p) =>
    Math.hypot(position[i] - (3 * 4096 + p.x) * scale, position[i + 2] - p.y * scale) < 0.05
  let count = 0
  // A full wall has two below-grade corners and reaches at least the lowest roof.
  for (let i = 0; i < position.length; i += 12) {
    if (position[i + 1] >= -0.8 || position[i + 4] >= -0.8 || position[i + 7] < 3.9) continue
    assert.ok(
      walls.some(([a, b, h]) => near(i, a) && near(i + 3, b) && Math.abs(h - position[i + 7]) < 0.01),
    )
    count++
  }
  assert.equal(count, 19)
})
