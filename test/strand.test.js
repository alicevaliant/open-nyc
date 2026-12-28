import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { walkSurface } from '../src/blocks.js'
import { TILE } from '../src/geo.js'
import { layout } from '../src/road-layout.js'
import { strand } from '../src/strand.js'
import { indexSurface } from '../src/surfaces.js'
import { buildLayers, decode, features } from '../src/tiles.js'

const tile = decode(
  gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6158.gz', import.meta.url))),
)
const shop = strand()
const lot = [...features(tile.building)].find((f) => f.id === 94891820)
const ring = lot.loadGeometry().find((r) => r.some((p) => p.x === 2410 && p.y === 3450)),
  scale = TILE / lot.extent
const corner = ring.findIndex((p) => p.x === 2410 && p.y === 3450)
const x = ring[corner].x * scale,
  z = ring[corner].y * scale - 2 * TILE

function wall(side) {
  const p = ring[corner + side],
    length = Math.hypot(p.x - 2410, p.y - 3450)
  return { u: (side * (p.y - 3450)) / length, v: (side * (2410 - p.x)) / length, w: length * scale }
}

test('Strand wraps two street walls with illuminated canvas, banners and glazed displays', () => {
  const { position, detail, tint, index } = shop
  assert.ok(position.every(Number.isFinite))
  assert.equal(detail.length, position.length)
  assert.equal(tint.length, position.length)
  assert.ok(index.length / 3 < 13500 && index.every((i) => i * 3 < position.length))
  for (const side of [1, -1]) {
    const { u, v, w } = wall(side),
      lit = new Set()
    for (let i = 0; i < position.length; i += 3) {
      const dx = position[i] - x,
        dz = position[i + 2] - z,
        h = position[i + 1] + 0.68,
        d = u * dx + v * dz,
        a = -side * (dx * v - dz * u)
      if (a < 0 || a > w || d < 0) continue
      assert.ok(d < 2.31 && h < 9.21 && h > -0.03)
      const kind = detail[i + 2]
      if (kind === 9.25 && h < 3) lit.add('display')
      if (kind === 9 && d > 1.8 && h > 3 && h < 4) lit.add('awning')
      if (kind === 9 && h > 5) lit.add('banner')
    }
    assert.equal(lit.size, 3)
  }
})

test('casters stand on both sidewalks without blocking either passage or the Broadway entrance', () => {
  const [{ roads }, near] = buildLayers(tile, 4824, 6158, () => null)
  const { paving } = layout([roads], { x, z })
  const surfaces = [near, paving].map((m) => indexSurface(m.position, m.index))
  surfaces.push(walkSurface('strand', shop))
  for (const side of [1, -1]) {
    const { u, v, w } = wall(side)
    const height = (a, d) => Math.max(...surfaces.map((s) => s(x + a * v + d * u, z - a * u + d * v)))
    for (let a = 0.5; a < w - 0.25; a += 0.3)
      for (const d of [1.08, 1.76, 2.34]) assert.ok(Math.abs(height(-side * a, d) + 0.68) < 0.01)
    assert.ok(height(side === 1 ? -1.59 : 2.81, 0.75) > 0.45)
    if (side === 1) for (let d = 0.4; d < 2; d += 0.1) assert.ok(Math.abs(height(-4, d) + 0.68) < 0.01)
  }
})
