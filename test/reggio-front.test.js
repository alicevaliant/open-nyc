import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { walkSurface } from '../src/blocks.js'
import { TILE } from '../src/geo.js'
import { reggioFront } from '../src/reggio-front.js'
import { layout } from '../src/road-layout.js'
import { indexSurface } from '../src/surfaces.js'
import { buildLayers, decode, features } from '../src/tiles.js'

const tile = decode(
  gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6159.gz', import.meta.url))),
)
const signs = JSON.parse(
  readFileSync(new URL('../city/village/frontages.json', import.meta.url), 'utf8'),
)
const {
  sign: [x, z, angle],
} = signs.find(({ sign }) => sign[4] === 'Caffe Reggio')
const u = Math.sin(angle),
  v = -Math.cos(angle)
const model = reggioFront()

test('Reggio fits its part of the shared MacDougal wall and lights the fascia, shade and entry', () => {
  const wall = [...features(tile.building)].find((f) => f.id === 33436320)
  const ring = wall.loadGeometry().find((r) => r.some((p) => p.x === 683 && p.y === 49))
  const i = ring.findIndex((p) => p.x === 683 && p.y === 49)
  for (const p of [ring[i], ring[i + 1]]) {
    const dx = (p.x * TILE) / wall.extent - x,
      dz = (p.y * TILE) / wall.extent - TILE - z
    assert.ok(Math.abs(dx * u + dz * v) < 0.01)
  }
  const { position, detail, index, tint } = model
  assert.ok(index.length / 3 < 5500)
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.equal(detail.length, position.length)
  assert.equal(tint.length, position.length)
  const lit = new Set()
  for (let j = 0; j < position.length; j += 3) {
    const dx = position[j] - x,
      dz = position[j + 2] - z,
      h = position[j + 1] + 0.68
    const a = dx * v - dz * u,
      d = dx * u + dz * v
    assert.ok(Math.abs(a) < 3.71 && d > -0.04 && d < 1.16 && h > -0.11 && h < 4.1)
    if (detail[j + 2] === 9) {
      if (h > 3.2) lit.add('fascia')
      if (d > 1 && h > 2.4) lit.add('shade')
      if (a > 1.35 && a < 2.45 && d > 0.9 && h > 2.4) lit.add('119')
    }
  }
  assert.equal(lit.size, 3)
})

test('the sidewalk remains level past the terrace and up to the right-hand threshold', () => {
  const [{ roads }, near] = buildLayers(tile, 4824, 6159, () => null)
  const { paving } = layout([roads], { x, z })
  const surfaces = [near, paving].map((m) => indexSurface(m.position, m.index))
  surfaces.push(walkSurface('reggioFront', model))
  function height(a, d) {
    return Math.max(...surfaces.map((sample) => sample(x + v * a + u * d, z - u * a + v * d)))
  }
  for (let a = -3.6; a < 3.6; a += 0.2) {
    for (const d of [1.25, 2.45, 3.55]) assert.ok(Math.abs(height(a, d) + 0.68) < 0.01)
  }
  for (const a of [1.55, 1.9, 2.25]) {
    for (let d = 0.49; d < 2; d += 0.1) assert.ok(Math.abs(height(a, d) + 0.68) < 0.01)
    assert.ok(Math.abs(height(a, 0.36) + 0.621) < 0.01)
  }
  assert.ok(Math.abs(height(-1.287, 1.09) + 0.68) < 0.01, 'terrace rail is passable')
  assert.ok(height(-2.428, 0.737) > 0, 'terrace table is solid')
})
