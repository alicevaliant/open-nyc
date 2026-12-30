import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1080677.json' with { type: 'json' }

test('51 West 23rd Street: bowed parapet, seven-light rows and two rear roof peaks', () => {
  const batch = new Batch()
  drawStudy(batch, spec)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length <= 3 * 12000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring
  const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz)
  const glass = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    const p = [(dx * x + dz * z) / w, position[i + 1] + 0.68, (dz * x - dx * z) / w]
    position.set(p, i)
    if (detail[i + 2] > 9.125) glass.push(p)
  }
  const at = indexSurface(position, index)
  const close = (x, d, h) => assert.ok(Math.abs(at(x, d, -2) - h) < 0.04, `${x},${d}: expected ${h}`)
  close(7.5, 12, 45.86)
  close(4.5, 21, 55.96)
  close(6.5, 21, 50.5)
  close(9, 21, 55.86)
  close(7.5, -0.5, 49.72)
  close(1.2, -0.2, 47.4)
  close(7.5, -0.8, -2)
  assert.equal(glass.filter(([x, h]) => h > 14 && x > 3 && x < 12).length, 9 * 5 * 4)
  assert.equal(glass.filter(([, h]) => h > 14).length, 9 * 7 * 4)
  assert.ok(glass.every(([, h]) => h > 9))
})
