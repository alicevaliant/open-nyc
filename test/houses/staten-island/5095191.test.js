import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/5095191.json' with { type: 'json' }

test('Holy Family: folded corner, crossed roofs and glazed entrance', () => {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length <= 12000 * 3)
  const [[x0, z0], [x1, z1]] = spec.ring
  const span = Math.hypot(x1 - x0, z1 - z0)
  const u = (x1 - x0) / span, v = (z1 - z0) / span
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
    position.set([u * x + v * z, position[i + 1] + 0.68, u * z - v * x], i)
  }
  const at = indexSurface(position, index)
  function check(x, z, h) {
    assert.ok(Math.abs(at(x, z) - h) < 0.05, `${x},${z}: ${at(x, z)} vs ${h}`)
  }
  check(18.08, 2.34, 4.03)
  check(0.64, -29.02, 4.03)
  check(11.06, -0.65, 9.85)
  check(24.84, -14.25, 9.96)
  check(10.76, -14.25, 18.02)
  check(10.05, 0.15, 0.06)
  assert.equal(at(20, 18, -2), -2)
})
