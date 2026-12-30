import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import site from '../../../surveys/1036460.json' with { type: 'json' }

test('345 Park: eight upper lights across the short end, no replacement tower', () => {
  const mesh = new Batch()
  drawStudy(mesh, site)
  const { position, detail, index } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  const [[x, z], [X, Z]] = site.ring
  const w = Math.hypot(X - x, Z - z), u = (X - x) / w, v = (Z - z) / w
  const local = position.slice()
  const glass = []
  for (let i = 0; i < local.length; i += 3) {
    const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
    const along = u * dx + v * dz, out = u * dz - v * dx, h = position[i + 1] + 0.68
    local.set([along, h, out], i)
    if (detail[i + 2] > 9.125) glass.push([along, h, out])
    assert.ok(h <= 22.11)
  }
  const row = glass.filter(([, h, out]) => h > 20 && out > 0.04)
  assert.equal(row.length, 16)
  assert.ok(Math.abs(row[0][1] - 20.31) < 0.01)
  const roof = indexSurface(local, index)
  assert.ok(Math.abs(roof(11, -6) - 22.1) < 0.01)
  assert.equal(roof(11, 0.5, -2), -2)
})
