import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1083874.json' with { type: 'json' }

test('Dag Hammarskjöld Library: stepped deck, concave cap and three continuous lights', () => {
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
      if (detail[i + 2] > 9.125 && Math.hypot(local[i] - x, local[i + 1] - y, local[i + 2] - z) < 0.003) return true
    }
    return false
  }
  close(at(4, -3), 14.73)
  close(at(33.7, -12), 19.536)
  for (const x of [13.72, 53.68]) close(at(x, -12), 19.536 + 0.001195 * (x - 33.6) ** 2)
  close(at(32, -3.5), 14.73)
  close(at(32, -20.1), 14.73)
  for (const y of [3.31, 7.72, 11.41]) {
    for (let j = 0; j <= 52; j++) assert.ok(glass(0.64 + 65.583 * j / 52, y, -0.19))
  }
  assert.ok(glass(14.1, 14.73, -6.1))
  assert.ok(glass(53.1, 14.73, -6.1))
})
