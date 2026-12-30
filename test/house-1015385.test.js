import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/1015385.json' with { type: 'json' }

test('23 West 16th: single flat front west of No. 21, balcony and two rear roof drops', () => {
  const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6158.gz', import.meta.url))))
  const feature = [...features(tile.building)].find(f => f.id === 35567440)
  const select = studiesFor('4824,6158')
  const hits = feature.loadGeometry().filter(r => select(feature, [r], spec.bin))
  assert.equal(hits.length, 1)
  assert.equal(select(feature, hits, 1015386), undefined)
  const batch = new Batch()
  select(feature, hits, spec.bin)(batch)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  const glass = [], span = Math.hypot(14, 8)
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - 1786 * TILE / 4096, dz = position[i + 2] + 5950 * TILE / 4096
    const point = [(14 * dx + 8 * dz) / span, position[i + 1] + 0.68, (14 * dz - 8 * dx) / span]
    position.set(point, i)
    if (detail[i + 2] > 9.125) glass.push(point)
  }
  const top = indexSurface(position, index)
  for (const [d, h] of [[2, 15.78], [7.9, 16.407], [15, 15.69], [16, 13.49], [20, 10.86]]) {
    assert.ok(Math.abs(top(4, -d) - h) < 0.02)
  }
  for (const left of [0.58, 2.95, 5.46]) for (const head of [8.96, 12.49]) {
    assert.ok(glass.some(([x, y, z]) => Math.abs(x - left) < 0.001 && Math.abs(y - head) < 0.001 && Math.abs(z + 0.13) < 0.001))
  }
  assert.ok(Math.abs(top(4.2, 0.98) - 2.991) < 0.01)
  assert.ok(Math.abs(top(1, 2.9) - 6 / 11) < 0.01)
})
