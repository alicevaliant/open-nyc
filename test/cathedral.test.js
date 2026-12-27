import assert from 'node:assert/strict'
import test from 'node:test'
import { cathedral } from '../src/cathedral.js'
import { indexSurface } from '../src/surfaces.js'

const { index, position, detail, tint } = cathedral()
const surface = indexSurface(position, index)

test('Cathedral is a single finite batch; light only the rose glass and entrance lamps', () => {
  assert.equal(index.length % 3, 0)
  assert.ok(index.length / 3 < 20000)
  assert.equal(position.length, detail.length)
  assert.equal(tint.length, position.length)
  assert.ok(index.every((i) => 3 * i < position.length))
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  let upper = 0,
    lower = 0,
    lamps = 0
  for (let i = 2; i < detail.length; i += 3) {
    if (detail[i] === 0) continue
    assert.equal(detail[i], 9)
    const y = position[i - 1]
    if (y > 25) upper++
    else if (y > 11) lower++
    else lamps++
  }
  assert.ok(upper > 0 && lower > 0 && lamps > 0)
})

test('W 112th Street approach climbs from Amsterdam pavement to the west portals', () => {
  // Sample every tread up the centerline from the street to the raised landing.
  const height = (v) => surface(3484.3 - v * 0.8742, -10040.35 - v * 0.48556)
  assert.equal(height(22), -Infinity)
  assert.ok(Math.abs(height(17) + 0.68) < 0.06)
  let y = height(17)
  for (let v = 16; v >= 3.5; v -= 0.1) {
    const next = height(v)
    assert.ok(next >= y && next - y < 0.19, `unexpected step at ${v}m (${y} to ${next})`)
    y = next
  }
  assert.ok(y > 2.5 && y < 2.6)
})

test('Mapped massing: taller south tower, pitched nave, crossing and an open north court', () => {
  const roof = (u, v) => surface(3484.3 - 0.48556 * u - 0.8742 * v, -10040.35 + 0.8742 * u - 0.48556 * v)
  assert.ok(roof(28, -2) > 68)
  assert.ok(roof(-28, -2) < 54 && roof(-28, -2) > 51)
  assert.ok(roof(-2, -54) > 53)
  assert.ok(roof(-2, -103) > 53)
  assert.ok(roof(-2, -170) > 16)
  assert.equal(roof(-31, -103), -Infinity)
})
