import assert from 'node:assert/strict'
import test from 'node:test'
import { project } from '../src/geo.js'
import { jTrain } from '../src/j-train.js'

const { position, detail, index, tint } = jTrain()

test('J train fits in a single finite indexed detail batch', () => {
  assert.ok(index.length / 3 < 10000)
  assert.equal(index.length % 3, 0)
  assert.equal(position.length, tint.length)
  assert.equal(position.length, detail.length)
  assert.ok(position.every(Number.isFinite))
  assert.ok(detail.every(Number.isFinite))
  assert.ok(index.every((i) => i * 3 + 2 < position.length))
})

test('eight illuminated cars sit on the Jamaica-bound rails within Kosciuszko station', () => {
  const origin = project(-73.927507, 40.692604)
  const displays = new Set(),
    wheels = [new Set(), new Set()]
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - origin.x,
      y = position[i + 1],
      z = position[i + 2] - origin.z
    const s = x * 0.8 + z * 0.6,
      t = -x * 0.6 + z * 0.8
    assert.ok(s > -218 && s < -55 && y >= 9.25 && Math.abs(t - 4) < 1.52)
    if (y === 9.25) {
      assert.ok(Math.abs(Math.abs(t - 4) - 0.7175) < 0.07)
      wheels[Number(t > 4)].add(Math.round(s))
    }
    if (detail[i + 2] === 9 && t > 5.4) displays.add(Math.round((s + 136.5) / 18.3 + 3.5))
  }
  assert.equal(displays.size, 8)
  assert.equal(wheels[0].size, 32)
  assert.deepEqual(wheels[0], wheels[1])
})
