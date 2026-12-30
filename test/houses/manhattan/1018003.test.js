import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1018003.json' with { type: 'json' }

test('East 22nd Street: open courts, mid-roof block, four stepped crowns and separated escapes', () => {
  const mesh = new Batch()
  drawStudy(mesh, spec)
  const { position, index, detail } = mesh.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length > 0 && index.length <= 12000 * 3)
  const [x, z] = spec.ring[0], [r, t] = spec.ring[1]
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
  // The lower left is reserved for the existing frontage, not barred by new railings.
  for (let i = 0; i < local.length; i += 3) {
    if (local[i] < 7 && local[i + 1] < 3.6) assert.ok(local[i + 2] < 0.08)
  }
  close(1, -4, 19.99)
  close(7, -14, 19.99)
  close(15, -23, 19.99)
  close(11, -15, 22.95)
  for (const x of [2, 16]) assert.equal(at(x, -11), -Infinity)
  for (const x of [2.42, 5.88, 11.748, 15.208]) close(x, -0.25, 22.45)
  close(8.81, -0.25, 20.55)
  for (const x of [2.42, 15.208]) close(x, 0.6, 17.15)
  assert.equal(at(8.81, 0.6), -Infinity)
})
