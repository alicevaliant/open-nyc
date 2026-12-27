import assert from 'node:assert/strict'
import test from 'node:test'
import { broadwayEl } from '../src/broadway-el.js'
import { project } from '../src/geo.js'

const batch = broadwayEl()

test('Broadway El is a single finite, indexed detail batch', () => {
  const { position, detail, index, tint, buildings } = batch
  assert.ok(index.length / 3 < 65000)
  assert.equal(index.length % 3, 0)
  assert.equal(buildings.length, 0)
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every((v, i) => (i % 3 === 2 ? v === 0 : Number.isFinite(v))))
  assert.ok(index.every((i) => i * 3 + 2 < position.length))
})

test('Jamaica line spans three tracks while street-level columns leave Broadway open', () => {
  const { position } = batch
  const origin = project(-73.927507, 40.692604)
  const rails = Array.from({ length: 6 }, () => new Set())
  const ends = new Set()
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - origin.x,
      y = position[i + 1],
      z = position[i + 2] - origin.z
    const s = x * 0.8 + z * 0.6,
      t = -x * 0.6 + z * 0.8
    if (y < 3.95) assert.ok(Math.abs(t) > 7)
    if (y === 9.25) {
      for (const [j, c] of [-3.6, 0.2, 4].entries()) {
        const offset = t - c
        if (Math.abs(Math.abs(offset) - 0.7175) < 0.08) rails[2 * j + Number(offset > 0)].add(Math.round(s))
      }
    }
    if (Math.abs(y - 10.45) < 0.001 && Math.abs(Math.abs(t - 0.2) - 1.71 - 7.54) < 0.01)
      ends.add(`${Math.round(s)}:${Math.sign(t)}`)
  }
  for (const rail of rails) assert.deepEqual(rail, new Set([-420, 420]))
  assert.deepEqual(ends, new Set(['-218:-1', '-218:1', '-55:-1', '-55:1']))
})
