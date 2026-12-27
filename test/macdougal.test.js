import assert from 'node:assert/strict'
import test from 'node:test'
import { macdougal } from '../src/macdougal.js'

const { position, detail, tint, index } = macdougal()

test('MacDougal exteriors share a finite, bounded detail mesh', () => {
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.equal(index.length % 3, 0)
  assert.ok(index.length / 3 < 5800)
})

test('Both lit storefronts face the sidewalk without covering Reggio or blocking the walking lane', () => {
  const lights = [
    [0, 0],
    [0, 0],
  ]
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 301.67,
      z = position[i + 2] + 1820.48
    const right = (2 * x - 3 * z) / Math.sqrt(13),
      out = (3 * x + 2 * z) / Math.sqrt(13),
      h = position[i + 1] + 0.68
    assert.ok(right >= -15.946 && right <= 13.43, 'within the mapped wall')
    assert.ok(h >= -0.001 && h < 26.68)
    if (h < 4.05) assert.ok(Math.abs(right) > 3.64, 'leave the coffeehouse clear')
    assert.ok(out > 0 && out < (h < 2.2 ? 0.75 : 1.25))
    if (detail[i + 2] === 9 && (right < -7 || right > 5.1)) lights[+(right < 0)][+(h > 2.6)]++
  }
  for (const [window, sign] of lights) assert.ok(window > 50 && sign > 50)
})
