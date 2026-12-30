import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TILE } from '../../../src/geo.js'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1016131.json' with { type: 'json' }

test('200 Park Avenue South: north end bay, not the L-shaped street wing', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite))
  const local = position.slice(), glass = [], span = Math.hypot(8, 14)
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - 2797 * TILE / 4096, dz = position[i + 2] + 5663 * TILE / 4096
    const x = (8 * dx - 14 * dz) / span, z = (14 * dx + 8 * dz) / span
    const y = position[i + 1] + 0.68
    local.set([x, y, z], i)
    if (detail[i + 2] === 9.375) {
      assert.ok(x > 1.6 && x < 6.78 && z < -0.19)
      if (x < 3) glass.push(y)
    }
  }
  assert.equal(glass.length, 32)
  assert.deepEqual(glass.map(y => +y.toFixed(2)).slice(-4), [59.93, 62.65, 63.8, 66.73])
  const at = indexSurface(local, index)
  assert.ok(Math.abs(at(3.4, -3) - 72.51) < 0.01)
  assert.ok(Math.abs(at(4, 0.92) - 70.01) < 0.01)
  assert.equal(at(-4, -3, -2), -2)
})
