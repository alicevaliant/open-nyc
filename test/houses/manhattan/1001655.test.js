import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1001655.json' with { type: 'json' }

test('Thomas Street: recessed arches below an oculus, low front gable and three raised roof strips', () => {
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
  close(at(3.65, -0.2), 22.492)
  close(at(0.4, -0.2), 19.715)
  close(at(4, -4), 22.52)
  close(at(2, -10), 24.175)
  close(at(4, -15), 25.02)
  close(at(6.6, -17), 24.955)
  close(at(3, 0.55), 18.62)
  function glass(x, y, z) {
    for (let i = 0; i < local.length; i += 3) {
      if (detail[i+2] > 9.125 && Math.hypot(local[i] - x, local[i+1] - y, local[i+2] - z) < 0.003) return true
    }
    return false
  }
  for (const x of [1.899, 3.649, 5.399]) {
    assert.ok(glass(x, 9.606, -0.328))
    assert.ok(glass(x, 13.891, -0.328))
  }
  assert.ok(glass(3.649, 20.679, 0.035))
  assert.ok(glass(6.141, 1.205, -0.193))
})
