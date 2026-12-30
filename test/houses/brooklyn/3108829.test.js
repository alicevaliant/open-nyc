import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/3108829.json' with { type: 'json' }

test('203 East 37th Street: packed heights above the forecourt', () => {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 36000)
  const [x, z] = spec.ring[0]
  const dx = spec.ring[5][0] - x, dz = spec.ring[5][1] - z
  const span = Math.hypot(dx, dz)
  for (let i = 0; i < position.length; i += 3) {
    const a = position[i] - x * TILE / 4096, b = position[i + 2] - z * TILE / 4096
    position.set([(a * dx + b * dz) / span, position[i + 1] + 0.73, (a * dz - b * dx) / span], i)
  }
  const at = indexSurface(position, index)
  function probe(x, depth, height) {
    assert.ok(Math.abs(at(x, depth) - height) < 0.035, `${x},${depth}: ${at(x, depth)} vs ${height}`)
  }
  probe(1.355, 0.21, 12.59)
  probe(7.7, 0.21, 12.68)
  probe(4.525, 2.71, 13.61)
  probe(1, 3.52, 11.66)
  probe(7.85, 3.52, 11.745)
  probe(4, 4, 12.46)
  probe(4, 13, 12.32)
  for (let i = 0; i < 14; i++) probe(4, -1.74 + (i + 0.5) * 3.8 / 14, (i + 1) * 2.71 / 14)
})
