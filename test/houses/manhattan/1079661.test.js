import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1079661.json' with { type: 'json' }

test('Grand Street: twin spires above long gabled nave, stepped annex and shallow approach', () => {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  const [x, z] = spec.ring[0], [r, t] = spec.ring[5]
  const span = Math.hypot(r - x, t - z)
  const local = position.slice()
  for (let i = 0; i < local.length; i += 3) {
    const dx = position[i] - x * TILE / 4096, dz = position[i + 2] - z * TILE / 4096
    local[i] = (dx * (r - x) + dz * (t - z)) / span
    local[i + 1] += 0.68
    local[i + 2] = (dz * (r - x) - dx * (t - z)) / span
  }
  const at = indexSurface(local, index)
  const close = (x, z, h) => assert.ok(Math.abs(at(x, z) - h) < 0.04, `${at(x, z)} vs ${h}`)
  // Decorative steeple faces must retain their slate tint, not the generic roof shader.
  let spire = 0
  for (let i = 0; i < local.length; i += 3) {
    if (local[i + 1] > 24 && local[i + 1] < 32) {
      assert.equal(detail[i + 2], 0)
      spire++
    }
  }
  assert.ok(spire > 0)
  close(11.96, -20, 17.29867)
  close(4, -20, 13.01)
  close(12, -34, 18.83)
  close(-6, -35, 11.75)
  close(-6, -42, 7.19)
  close(2.635, -2.514, 34.46)
  close(19.255, -2.41, 34.46)
  close(10.8, 0.32, 1.55 * 8 / 9)
  assert.equal(at(10.8, 2.7), -Infinity)
})
