import assert from 'node:assert/strict'
import test from 'node:test'
import { valentino } from '../src/valentino.js'

const { position, detail, tint, index } = valentino()

test('Valentino keeps the fruit stalls and wraparound signs in one bounded mesh', () => {
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  assert.equal(index.length % 3, 0)
  assert.ok(index.every((i) => i * 3 < position.length))
  // Includes the curved sign and price lettering.
  assert.ok(index.length / 3 <= 5350)
})

test('Fresh Pond stalls flank the doorway; only the canopy reaches over the walk', () => {
  // Tile 14-4828-6160: shared corner with Jantar Deli to Madison Street.
  const x0 = 8996.6792,
    z0 = 789.3253,
    dx = 8992.1533 - x0,
    dz = 777.5578 - z0
  const width = Math.hypot(dx, dz)
  let front = 0,
    side = 0,
    doors = 0
  const stands = new Set()
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - x0,
      z = position[i + 2] - z0,
      h = position[i + 1] + 0.68
    const a = (x * dx + z * dz) / width - width / 2,
      d = (z * dx - x * dz) / width
    assert.ok(a >= -width / 2 && a <= width / 2 + 1.04)
    assert.ok(h >= -0.001 && h < 4)
    assert.ok(d >= (a > 6.25 ? -3.01 : -0.38) && d < 1.46)
    if (h < 2.35) {
      assert.ok(d < 1.02 && a < width / 2 + 0.32)
      if (Math.abs(a) < 1.2) assert.ok(d < 0.34)
    }
    if (h < 0.01 && d > 0.9) stands.add(Math.sign(a))
    if (detail[i + 2] === 9.25 && Math.abs(a) < 1.2) doors++
    if (detail[i + 2] === 9 && h > 2.5) {
      if (d > 1.43 && Math.abs(a) < 2.4) front++
      if (a > width / 2 + 1.01) side++
    }
  }
  assert.equal(stands.size, 2)
  assert.ok(doors && front > 100 && side > 100)
})
