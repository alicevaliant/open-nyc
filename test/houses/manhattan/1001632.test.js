import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1001632.json' with { type: 'json' }

test('287 Broadway: two iron arcades under a mansard, sloping deck and rear rise', () => {
  const m = new Batch()
  drawStudy(m, spec)
  const { position, index, detail } = m.pack()
  assert.ok(index.length / 3 <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)
  function frame(side) {
    const a = spec.ring[side], b = spec.ring[side + 1], unit = TILE / 4096
    const w = Math.hypot(b[0] - a[0], b[1] - a[1])
    const u = (b[0] - a[0]) / w, v = (b[1] - a[1]) / w
    const local = position.slice()
    for (let i = 0; i < local.length; i += 3) {
      const x = position[i] - a[0] * unit, z = position[i + 2] - a[1] * unit
      local.set([u * x + v * z, position[i + 1] + 0.68, u * z - v * x], i)
    }
    function glass(x, y, z) {
      for (let i = 0; i < local.length; i += 3) {
        if (detail[i + 2] > 9.125 && Math.hypot(local[i] - x, local[i + 1] - y, local[i + 2] - z) < 0.003) return true
      }
      return false
    }
    return { at: indexSurface(local, index), glass }
  }
  const front = frame(0), side = frame(1)
  for (const x of [1.655, 3.69, 5.725]) {
    for (const y of [11.763, 15.865, 19.887]) assert.ok(front.glass(x, y, -0.215))
  }
  for (const x of [1.068, 10.907, 20.746, 27.478]) assert.ok(side.glass(x, 15.865, -0.215))
  for (const x of [1.77, 5.06]) assert.ok(front.glass(x, 23.69, -0.07))
  for (const x of [2.65, 7.59, 12.54, 17.49, 22.44, 27.39]) assert.ok(side.glass(x, 23.69, -0.07))
  close(front.at(2, -5), 25.38344)
  close(front.at(4, -17), 25.41837)
  close(front.at(0, -26), 26.88)
  close(side.at(14, 0.9), 21.911)
})
