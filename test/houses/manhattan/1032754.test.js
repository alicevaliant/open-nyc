import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1032754.json' with { type: 'json' }

test('West End: raised porch and sash banks under five gables with a low rear court', () => {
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
  close(at(9.8, -2.63), 24.676)
  close(at(9.8, -5.26), 26.945)
  close(at(5, -17), 1.925)
  close(at(7, -32), 6.22)
  close(at(20, -22), 26.006)
  close(at(26.75, -31), 25.1175)
  close(at(14.79, 2.28), 6.57)
  close(at(14.79, -0.04), 28.25)
  for (const x of [3.17, 7.03, 22.55, 26.41]) close(at(x, -0.05), 25.94)
  for (const y of [1.94, 6.49, 11.56, 16.43]) assert.ok(glass(1.31, y + 0.09, 0.073))
})
