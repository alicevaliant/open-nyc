import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../../../src/tiles.js'
import { drawStudy } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { indexSurface } from '../../../src/surfaces.js'
import spec from '../../../surveys/1001964.json' with { type: 'json' }

test('175 West Broadway: segmental heads, raised entry, left escape and two rear levels', () => {
  const m = new Batch()
  drawStudy(m, spec)
  const { position, index, detail } = m.pack()
  assert.ok(index.length / 3 <= 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)
  function frame(side) {
    const a = spec.ring[side], b = spec.ring[(side + 1) % spec.ring.length], unit = TILE / 4096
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
  const front = frame(0)
  for (const x of [1.264, 3.341, 5.418]) {
    for (const y of [8.001, 11.524, 14.823]) assert.ok(front.glass(x, y, -0.23))
  }
  assert.ok(front.glass(5.805, 2.19, -0.099))
  assert.ok(front.glass(0.858, 0, -0.171))
  close(frame(3).at(6, 0.8), 12.72)
  close(front.at(3, -3), 17.92)
  close(front.at(5, -5.8), 20.13)
  close(front.at(5, -6.9), 19.7)
  close(front.at(2.302, 0.2), 18.303)
  close(front.at(1.55, 0.363), 1.084)
  for (let i = 0; i < 7; i++) close(front.at(5.25, 0.56 + 0.26 * i), 1.31 * (7 - i) / 7)
  assert.equal(front.at(5.25, 2.33, -2), -2)
})
