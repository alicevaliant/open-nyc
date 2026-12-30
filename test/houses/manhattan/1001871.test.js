import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1001871.json' with { type: 'json' }

test('Lafayette and Franklin: three canted bays beneath arches; stepped roof and projecting gallery', () => {
  const m = new Batch()
  drawStudy(m, spec)
  const { position, index, detail } = m.pack()
  const [a, b] = spec.ring, unit = TILE / 4096
  const w = Math.hypot(b[0] - a[0], b[1] - a[1])
  const u = (b[0] - a[0]) / w, v = (b[1] - a[1]) / w
  const local = position.slice()
  for (let i = 0; i < local.length; i += 3) {
    const x = position[i] - a[0] * unit, z = position[i + 2] - a[1] * unit
    local.set([u*x + v*z, position[i+1] + 0.68, u*z - v*x], i)
  }
  const at = indexSurface(local, index)
  assert.ok(index.length / 3 <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)
  function glass(x, y, z) {
    for (let i = 0; i < local.length; i += 3) {
      if (detail[i+2] > 9.125 && Math.hypot(local[i] - x, local[i+1] - y, local[i+2] - z) < 0.003) return true
    }
    return false
  }
  close(at(8, -0.5), 28.155)
  close(at(8, -1.65), 27.215)
  close(at(8, -3.1), 26.275)
  close(at(16, -2), 29.465)
  close(at(21, -12), 26.275)
  close(at(-1.4, -5.1), 23.92)
  for (const x of [6.52, 10.62, 14.72]) {
    assert.ok(glass(x, 18.68, 0.042))
    assert.ok(glass(x - 0.44016, 5.25, 0.715))
  }
})
