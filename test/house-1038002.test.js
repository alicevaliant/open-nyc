import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/1038002.json' with { type: 'json' }

test('213 East 48th cuts just the visible bay, not the next frontage on the same lot', () => {
  const path = new URL('../public/harbor/14-4825-6157.gz', import.meta.url)
  const { building } = decode(gunzipSync(readFileSync(path)))
  const feature = [...features(building)].find(f => f.id === 2654174200)
  const select = studiesFor('4825,6157')
  const parts = classifyRings(feature.loadGeometry())
  const matches = parts.filter(part => select(feature, part, 1038002))
  assert.equal(matches.length, 1)
  assert.equal(select(feature, matches[0], 1038003), undefined)
  const batch = new Batch()
  select(feature, matches[0], spec.bin)(batch)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && index.length / 3 <= 12000)
  let arch = false, guard = false, rear = false
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - 6154 * TILE / 4096, dz = position[i + 2] + 9937 * TILE / 4096
    const x = (10 * dx + 6 * dz) / Math.sqrt(136), d = (6 * dx - 10 * dz) / Math.sqrt(136)
    const y = position[i + 1] + 0.68
    assert.ok(x < 5.28)
    if (detail[i + 2] > 9.125 && y > 3) {
      assert.ok(x > 3.2 && d > 0.15)
      if (Math.abs(y - 11.54) < 0.001) arch = true
    }
    if (d < -0.54 && y > 7 && y < 8) guard = true
    if (d > 14 && Math.abs(y - (13.288 - 0.0614 * d)) < 0.001) rear = true
  }
  assert.ok(arch && guard && rear)
})
