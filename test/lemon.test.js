import assert from 'node:assert/strict'
import test from 'node:test'
import { lemon } from '../src/lemon.js'

const { position, detail, tint, index } = lemon()

test('Mr. Lemon packs the complete corner into a bounded mesh', () => {
  assert.equal(detail.length, position.length)
  assert.equal(tint.length, position.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  assert.equal(index.length % 3, 0)
  assert.ok(index.every((i) => 3 * i < position.length))
  // Includes the curved sign and price lettering.
  assert.ok(index.length / 3 <= 5350)
})

test('The market turns onto Himrod without closing the sidewalk or the double doors', () => {
  const c = Math.cos(0.6327),
    s = Math.sin(0.6327)
  let letters = 0,
    neon = 0
  const grounded = [false, false],
    litCases = [false, false]
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 7071.67,
      z = position[i + 2] - 1589.93
    const right = -c * x - s * z,
      out = s * x - c * z,
      h = position[i + 1] + 0.68
    assert.ok(h >= -0.001 && h <= 4.001)
    assert.ok(right >= -4.646 && out >= -5.19)
    // At the corner either wall can be the backing. Allow the mounting
    // hardware to penetrate a few centimetres into the shell.
    const depth = Math.max(right - 3.772, out)
    assert.ok(depth >= -0.06 && depth <= (h < 2.3 ? 1.001 : 1.34))
    if (right > -2.4 && right < -0.34 && h < 2.2) assert.ok(out < 0.3, 'unobstructed entrance')
    const side = +(out < 0)
    if (h < 0.001 && depth > 0.95) grounded[side] = true
    if (detail[i + 2] === 0.25 && h < 1.23 && depth > 0.68) litCases[side] = true
    if (detail[i + 2] === 9 && h > 3.1 && Math.abs(right + 0.42) < 2.9) letters++
    if (detail[i + 2] === 9 && h < 2.08) neon++
  }
  assert.ok(grounded.every(Boolean) && litCases.every(Boolean))
  assert.ok(letters > 90 && neon > 80)
})
