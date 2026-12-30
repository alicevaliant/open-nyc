import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { TILE } from '../../../src/geo.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import site from '../../../surveys/1001108.json' with { type: 'json' }

test('33 Liberty: gallery below the setback and six rectangular rows over paired arches', () => {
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
    assert.ok(h <= 51.52)
  }
  // Count glass quads only on Liberty, not on the Nassau return.
  const bank = glass.filter(([, h, out]) => Math.abs(out - 0.1) < 0.01 && h > 18)
  assert.equal(bank.length, 4 * 38 * 6)
  const first = bank.filter(([along]) => along < 7)
  assert.equal(first.length, 4 * 6)
  const surface = indexSurface(local, index)
  assert.ok(Math.abs(surface(17, -1.15) - 50.7) < 0.01)
  assert.ok(Math.abs(surface(17, 0.42) - 51.51) < 0.01)
  assert.equal(surface(17, 0.88, -2), -2)
})
