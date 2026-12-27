import assert from 'node:assert/strict'
import test from 'node:test'
import { spiral, underBridge } from '../src/spiral.js'
import { indexSurface } from '../src/surfaces.js'

const { index, position, detail, tint } = spiral()
const surface = indexSurface(position, index)

test('Guggenheim fits one finite untextured batch with luminous glazing', () => {
  assert.ok(index.length < 20000 * 3)
  assert.equal(index.length % 3, 0)
  assert.ok(index.every((i) => i * 3 < position.length))
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every((v, i) => Number.isFinite(v) && (i % 3 !== 2 || v === 0 || v === 9)))
  assert.ok(detail.some((v, i) => i % 3 === 2 && v === 9))
})

test('three rooflines fit the mapped museum, not its neighbors or Fifth Avenue', () => {
  const skylight = surface(3792.33, -7679.25)
  const monitor = surface(3802.51, -7707.92)
  const annex = surface(3817.27, -7707.74)
  assert.ok(skylight > 28 && skylight < 30)
  assert.ok(monitor > 14 && monitor < 18)
  assert.ok(annex > 40 && annex < 44)
  assert.equal(surface(3817.77, -7688.02), -Infinity)
  assert.equal(surface(3806.82, -7662.08), -Infinity)
  assert.equal(surface(3772.01, -7706.53), -Infinity)
})

test('walkers cross the forecourt and pass under the bridge up to the doors only', () => {
  for (let i = 0; i <= 16; i++) {
    const x = 3779.88 + 0.45 * i,
      z = -7702.16 + 0.25 * i
    assert.ok(underBridge(x, z) || Math.abs(surface(x, z) + 0.65) < 0.001)
  }
  assert.ok(surface(3782.28, -7700.83) > 7)
  assert.ok(underBridge(3782.28, -7700.83))
  assert.ok(!underBridge(3787.84, -7697.75), 'stop at the glass wall')
  assert.ok(!underBridge(3779.01, -7692.35), 'no passage through the side of the rotunda')
})
