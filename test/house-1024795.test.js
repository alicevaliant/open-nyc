import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1024795.json' with { type: 'json' }

test('750 Seventh: paired lights below the three north-facing rakes; fin remains separate', () => {
  const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4824-6157.gz', import.meta.url))))
  const match = studiesFor('4824,6157'), batch = new Batch()
  const chosen = []
  for (const feature of features(tile.building)) {
    for (const ring of feature.loadGeometry()) {
      const draw = match(feature, [ring], spec.bin)
      if (draw) {
        chosen.push(feature.id)
        draw(batch)
      }
    }
  }
  assert.deepEqual(chosen, [2615264582])
  const { position, detail, index } = batch.pack()
  assert.ok(position.every(Number.isFinite) && index.length < 36000)
  const local = position.slice(), span = Math.hypot(67, 35), panes = []
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - 3789 * TILE / 4096, dz = position[i + 2] + 11564 * TILE / 4096
    const x = (-67 * dx - 35 * dz) / span, z = (35 * dx - 67 * dz) / span
    const h = position[i + 1] + 0.68
    assert.ok(h <= 148.21 && z <= 0.181)
    local.set([x, h, z], i)
    if (detail[i + 2] !== 9.375 || Math.abs(z + 2) > 0.002) continue
    // Planar preview fit to the staggered shoulders, not to window openings.
    const d = 1 + 0.00089835 * x + 0.00254014 * h
    panes.push([(234.59 + 11.5409 * x - 0.79126 * h) / d,
      (1460.7 + 0.8687 * x - 7.98666 * h) / d])
  }
  for (const [x, y] of [[177, 286], [193, 315], [230, 345], [326, 246]]) {
    assert.ok(panes.some(([u, v]) => Math.hypot(x - u, y - v) < 5), `${x}, ${y}`)
  }
  const height = indexSurface(local, index)
  for (const [x, h] of [[1, 76.2], [3, 108.2], [7, 148.2]]) {
    assert.ok(Math.abs(height(x, -10) - h) < 0.01)
  }
  for (const [x, h] of [[8, 138.2], [19, 142.2], [30, 146.2]]) {
    assert.ok(Math.abs(height(x, -2.5) - h) < 0.35)
  }
})
