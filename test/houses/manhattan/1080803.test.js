import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1080803.json' with { type: 'json' }

test('Calvary Church: pitched nave, transept, south stump and the three steps to the middle portal', () => {
  const m = new Batch()
  drawStudy(m, spec)
  const { position, index, detail } = m.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 <= 12000)
  const [a, b] = spec.ring
  const dx = b[0] - a[0], dz = b[1] - a[1], w = Math.hypot(dx, dz)
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
    position.set([(dx*x + dz*z) / w, position[i + 1] + 0.68, (dz*x - dx*z) / w], i)
  }
  const at = indexSurface(position, index)
  const close = (x, d, h) => assert.ok(Math.abs(at(x, d, -2) - h) < 0.05, `${x},${d}: expected ${h}`)
  close(10.3, 13, 18.61)
  close(4, 14, 15.64)
  close(21, 27.3, 18.58)
  close(16.81, 3.47, 19.32)
  close(18.9, 3.47, 18.25)
  close(9.9, -0.57, 0.49)
  close(9.9, -0.81, 0.327)
  close(9.9, -1.18, 0.163)
  close(9.9, -1.53, -2)
})
