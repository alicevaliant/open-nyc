import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import { Batch, decode, features } from '../src/tiles.js'
import spec from '../surveys/1087954.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const layer = decode(gunzipSync(readFileSync(file))).building
const match = studiesFor(spec.tile.join(','))
const parts = [...features(layer)].filter(f => f.id === spec.feature)
  .flatMap(f => f.loadGeometry().map(ring => [f, [ring]]))
const selected = parts.filter(([f, rings]) => match(f, rings, spec.bin))

test('Beaver Street replaces only the large ground ring, not the shoulders or cap', () => {
  assert.equal(parts.length, 3)
  assert.equal(selected.length, 1)
  const [feature, rings] = selected[0]
  assert.equal(rings[0].length, 16)
  assert.equal(match(feature, rings, 0), undefined)
  for (const f of features(layer)) {
    if ([2742784810, 2742784762, 2742784772, 2742784882].includes(f.id)) {
      for (const ring of f.loadGeometry()) assert.equal(match(f, [ring], spec.bin), undefined)
    }
  }
})

test('south fold carries the paired gold panel, separated lights and measured row changes', () => {
  const batch = new Batch()
  match(...selected[0], spec.bin)(batch)
  const { position, index, tint, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  const ys = position.filter((_, i) => i % 3 === 1)
  assert.equal(Math.min(...ys), -2)
  assert.equal(Math.max(...ys), 150)

  function marker(side, left, right, pixel, row, depth, color, kind) {
    const [ax, az] = spec.ring[side], [bx, bz] = spec.ring[side + 1]
    const t = (pixel - left) / (right - left), w = Math.hypot(bx - ax, bz - az)
    const x = (ax + t * (bx - ax)) * TILE / 4096 - depth * (bz - az) / w
    const z = (az + t * (bz - az)) * TILE / 4096 + depth * (bx - ax) / w
    const y = 150 - (row + 1) * 3.42 - (kind ? 0.38 : 0.03)
    return index.some(i => {
      const j = 3 * i
      return Math.hypot(position[j] - x, position[j+1] - y, position[j+2] - z) < 0.001 &&
        detail[j+2] === kind && (tint[j] << 16 | tint[j+1] << 8 | tint[j+2]) === color
    })
  }
  assert.ok(marker(0, 94, 160, 155, 0, 0.172, 0xe0b42b, 0))
  assert.ok(marker(1, 160, 237, 164, 0, 0.172, 0xe0b42b, 0))
  assert.ok(marker(0, 94, 160, 102, 0, 0.042, 0x93a9c1, 9.375))
  assert.ok(marker(1, 160, 237, 194, 21, 0.172, 0xe0b42b, 0))
  assert.ok(!marker(1, 160, 237, 194, 22, 0.172, 0xe0b42b, 0))
})
