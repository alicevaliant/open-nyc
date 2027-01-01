import assert from 'node:assert/strict'
import test from 'node:test'
import { walkSurface } from '../src/blocks.js'
import { TILE } from '../src/geo.js'
import { times } from '../src/times.js'

const batch = times()
const unit = TILE / 4096
const grade = -0.672
const rise = 4.9 / 27

// Interpolate both skew edges of the ticket booth ring in tile coordinates.
function at(u, step) {
  const t = step / 27
  return [
    (3519 + 20 * u + t * (10 + 8 * u)) * unit,
    (1183 + 11 * u - t * (40 - 5 * u) - 12288) * unit,
  ]
}

test('the red glass returns down both sides to the sloped glazing under all 27 treads', () => {
  const { position, tint, detail } = batch
  for (const u of [0, 1]) {
    for (let i = 0; i < 27; i++) {
      const [x, z] = at(u, i)
      const edge = grade + i * rise - 0.05
      let glass = false,
        light = false
      for (let j = 0; j < position.length; j += 3) {
        if (Math.abs(position[j + 1] - edge) > 0.001) continue
        if (Math.hypot(position[j] - x, position[j + 2] - z) > 0.001) continue
        if (detail[j + 2] === 0) glass = true
        if (detail[j + 2] === 9 && tint[j] > tint[j + 1] * 2) light = true
      }
      assert.ok(glass && light, `side ${u}, step ${i}`)
    }
  }
})

test('the glowing nosings and boxed rails preserve the tread and guard profiles', () => {
  const floor = walkSurface('times', batch)
  for (let i = 0; i < 27; i++) {
    for (const u of [0.01, 0.24, 0.49, 0.51, 0.76, 0.99]) {
      for (const t of [0.03, 0.07, 0.58, 0.98]) {
        const y = floor(...at(u, i + t), -1.05)
        const height = i + t >= 26.61 ? 5.93 : (i + 1) * rise
        assert.ok(Math.abs(y - grade - height) < 0.001, `lane ${u}, step ${i + t}`)
      }
    }
    for (const u of [0, 0.5, 1]) {
      const y = floor(...at(u, i + 0.5), -1.05)
      assert.ok(Math.abs(y - grade - (i + 0.5) * rise - 1.03) < 0.003, `rail ${u}, step ${i}`)
    }
  }
})
