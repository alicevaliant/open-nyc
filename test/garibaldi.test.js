import test from 'node:test'
import assert from 'node:assert/strict'
import { rad } from '../src/geo.js'
import { garibaldi } from '../src/garibaldi.js'

const { position, index, tint, detail } = garibaldi()

test('Garibaldi is a bounded, static detail mesh', () => {
  assert.ok(index.length < 5500 * 3)
  assert.ok(index.every((i) => 3 * i < position.length))
  assert.equal(tint.length, position.length)
  assert.equal(detail.length, position.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every((v, i) => i % 3 !== 2 || v === 0))
})

test('Monument fits the Parks dimensions and raised name faces the stage', () => {
  const c = Math.cos(32.56 * rad),
    s = Math.sin(32.56 * rad)
  let bottom = Infinity,
    top = -Infinity,
    name = 0
  const corners = new Set()
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 596.52,
      h = position[i + 1] + 0.845,
      z = position[i + 2] + 1852.018
    const right = c * x + s * z,
      front = -s * x + c * z
    bottom = Math.min(bottom, h)
    top = Math.max(top, h)
    assert.ok(Math.max(Math.abs(right), Math.abs(front)) < 1.526)
    if (h < 0.001) corners.add(`${right.toFixed(3)},${front.toFixed(3)}`)
    if (h > 2.49 && h < 2.65 && front > 0.52 - 0.04 * (h - 1.52) + 0.01) name++
  }
  assert.deepEqual(corners, new Set(['-1.525,-1.525', '1.525,-1.525', '-1.525,1.525', '1.525,1.525']))
  assert.ok(Math.abs(bottom) < 0.001 && Math.abs(top - 6.3) < 0.001)
  assert.ok(name > 80)
})
